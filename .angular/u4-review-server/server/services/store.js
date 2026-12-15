'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncExternal = exports.publish = exports.recentNotifications = exports.subscribe = exports.waitForDecision = exports.resolveApproval = exports.getApproval = exports.listApprovals = exports.requestApproval = exports.addNotification = void 0;
exports.createStore = createStore;
// Estado compartido entre MCP y la UI: aprobaciones, notificaciones y suscriptores SSE.
const crypto = require('crypto');
const { isDeepStrictEqual } = require('node:util');
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'));
const now = () => new Date().toISOString();
function publicApproval(a) {
    const { _waiters, ...rest } = a;
    return rest;
}
// Puerto de persistencia: las transiciones locales se escriben antes de
// publicarse, de modo que un fallo de escritura nunca se anuncia como éxito.
function createStore(persistence) {
    const approvals = new Map();
    const notifications = [];
    const subscribers = new Set();
    let hydrated = false;
    function hydrate() {
        if (hydrated)
            return;
        hydrated = true;
        try {
            const saved = persistence.load();
            if (saved && typeof saved === 'object') {
                for (const [id, value] of Object.entries(saved)) {
                    if (value && typeof value === 'object')
                        approvals.set(id, { ...value, _waiters: [] });
                }
            }
        }
        catch {
            /* almacén no legible: se continúa con estado vacío */
        }
    }
    function persist() {
        const all = {};
        for (const [id, a] of approvals)
            all[id] = publicApproval(a);
        persistence.save(all);
    }
    function broadcast(event) {
        const payload = `data: ${JSON.stringify(event)}\n\n`;
        for (const sub of subscribers) {
            try {
                sub.write(payload);
            }
            catch {
                subscribers.delete(sub);
            }
        }
    }
    function recentNotifications(limit = 20) {
        return notifications.slice(-limit);
    }
    function publish(event) {
        broadcast(event);
    }
    function syncExternal(source, items) {
        hydrate();
        const ids = new Set(items.map((i) => i.id));
        let changed = false;
        for (const [id, a] of [...approvals]) {
            if (a.source === source && !ids.has(id)) {
                approvals.delete(id);
                changed = true;
            }
        }
        const list = [];
        for (const item of items) {
            const previous = approvals.get(item.id);
            const a = {
                ...item,
                source,
                status: 'pending',
                readOnly: true,
                createdAt: item.createdAt || (previous && previous.source === source && previous.createdAt) || now(),
                decidedAt: null,
                decidedBy: null,
                comment: '',
                options: Array.isArray(item.options) ? item.options : Array.isArray(item.choices) ? item.choices : [],
                _waiters: [],
            };
            if (!previous || !isDeepStrictEqual(publicApproval(previous), publicApproval(a)))
                changed = true;
            approvals.set(a.id, a);
            list.push(publicApproval(a));
        }
        if (changed)
            broadcast({ type: 'sync', source, approvals: list });
        return list;
    }
    function addNotification({ message, level = 'info', intent = '', source = 'mcp' }) {
        const n = { id: uid(), message: String(message), level, intent: String(intent || ''), source, time: now() };
        notifications.push(n);
        if (notifications.length > 200)
            notifications.shift();
        broadcast({ type: 'notify', notification: n });
        return n;
    }
    function requestApproval({ id, title, detail = '', intent = '', stage = '', source = 'mcp', options = [] }) {
        hydrate();
        const aid = id && /^[\w:.-]+$/.test(String(id)) ? String(id) : uid();
        if (approvals.has(aid))
            return approvals.get(aid);
        const a = {
            id: aid,
            title: String(title),
            detail: String(detail || ''),
            intent: String(intent || ''),
            stage: String(stage || ''),
            source: String(source || 'mcp'),
            options: Array.isArray(options) ? options : [],
            status: 'pending',
            createdAt: now(),
            decidedAt: null,
            decidedBy: null,
            comment: '',
            _waiters: [],
        };
        approvals.set(a.id, a);
        try {
            persist();
        }
        catch (failure) {
            approvals.delete(a.id);
            throw failure;
        }
        broadcast({ type: 'approval', approval: publicApproval(a) });
        return a;
    }
    function listApprovals(status) {
        hydrate();
        const arr = [...approvals.values()].map(publicApproval);
        return status ? arr.filter((a) => a.status === status) : arr;
    }
    function getApproval(id) {
        hydrate();
        const a = approvals.get(id);
        return a ? publicApproval(a) : null;
    }
    function resolveApproval(id, decision, comment = '', by = 'human') {
        hydrate();
        const a = approvals.get(id);
        if (!a)
            return null;
        if (a.status === 'pending') {
            const previous = { status: a.status, comment: a.comment, decidedBy: a.decidedBy, decidedAt: a.decidedAt };
            a.status = decision === 'approved' ? 'approved' : 'rejected';
            a.comment = String(comment || '');
            a.decidedBy = by;
            a.decidedAt = now();
            try {
                persist();
            }
            catch (failure) {
                Object.assign(a, previous);
                throw failure;
            }
            broadcast({ type: 'decision', approval: publicApproval(a) });
            for (const waiter of a._waiters) {
                try {
                    waiter(publicApproval(a));
                }
                catch {
                    /* ignore */
                }
            }
            a._waiters = [];
        }
        return publicApproval(a);
    }
    function waitForDecision(id, timeoutMs) {
        hydrate();
        const a = approvals.get(id);
        if (!a)
            return Promise.reject(Object.assign(new Error('aprobación no encontrada'), { status: 404 }));
        if (a.status !== 'pending')
            return Promise.resolve(publicApproval(a));
        return new Promise((resolve) => {
            let timer;
            const done = (value) => {
                clearTimeout(timer);
                a._waiters = a._waiters.filter((w) => w !== done);
                resolve(value);
            };
            timer = setTimeout(() => done(publicApproval(a)), timeoutMs);
            a._waiters.push(done);
        });
    }
    function subscribe(res) {
        hydrate();
        res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-store',
            Connection: 'keep-alive',
        });
        res.write('retry: 3000\n\n');
        res.write(`data: ${JSON.stringify({ type: 'snapshot', approvals: listApprovals('pending'), notifications: recentNotifications(15) })}\n\n`);
        subscribers.add(res);
        const heartbeat = setInterval(() => {
            try {
                res.write(': ping\n\n');
            }
            catch {
                /* ignore */
            }
        }, 25000);
        res.on('close', () => {
            clearInterval(heartbeat);
            subscribers.delete(res);
        });
    }
    return {
        addNotification,
        requestApproval,
        listApprovals,
        getApproval,
        resolveApproval,
        waitForDecision,
        subscribe,
        recentNotifications,
        publish,
        syncExternal,
    };
}
const db = require('../infra/db');
const storeService = createStore({
    load: () => db.getJSON('approvals.local', null),
    save: (all) => db.setJSON('approvals.local', all),
});
module.exports = Object.assign({ createStore }, storeService);
exports.addNotification = storeService.addNotification, exports.requestApproval = storeService.requestApproval, exports.listApprovals = storeService.listApprovals, exports.getApproval = storeService.getApproval, exports.resolveApproval = storeService.resolveApproval, exports.waitForDecision = storeService.waitForDecision, exports.subscribe = storeService.subscribe, exports.recentNotifications = storeService.recentNotifications, exports.publish = storeService.publish, exports.syncExternal = storeService.syncExternal;
