'use strict';
export {};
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
export function createStore(persistence: {
  load(): Record<string, unknown> | null;
  save(all: Record<string, unknown>): void;
}) {
  const approvals = new Map<string, any>();
  const notifications: any[] = [];
  const subscribers = new Set<{ res: import('node:http').ServerResponse; space?: string }>();
  let hydrated = false;

  function entryKey(space: string | undefined, id: string): string {
    return `${space || ''}::${id}`;
  }

  function findEntry(id: string, space?: string): any | null {
    if (space !== undefined) {
      const direct = approvals.get(entryKey(space, id));
      if (direct) return direct;
    }
    const legacy = approvals.get(id);
    if (legacy) return legacy;
    for (const item of approvals.values()) {
      if (item && item.id === id && (space === undefined || (item.space ?? '') === space)) return item;
    }
    return null;
  }

  function hydrate() {
    if (hydrated) return;
    hydrated = true;
    try {
      const saved = persistence.load();
      if (saved && typeof saved === 'object') {
        for (const [key, value] of Object.entries(saved)) {
          if (!value || typeof value !== 'object') continue;
          const item = { ...(value as object), _waiters: [] } as any;
          const mapKey =
            typeof item.space === 'string' && item.space && item.id && !key.startsWith(`${item.space}::`)
              ? entryKey(item.space, item.id)
              : key;
          approvals.set(mapKey, item);
        }
      }
    } catch {
      /* almacén no legible: se continúa con estado vacío */
    }
  }

  function persist() {
    const all: Record<string, unknown> = {};
    for (const [key, a] of approvals) {
      const publicItem = publicApproval(a) as any;
      const saveKey =
        typeof publicItem.space === 'string' && publicItem.space
          ? entryKey(publicItem.space, publicItem.id)
          : publicItem.id || key;
      all[saveKey] = publicItem;
    }
    persistence.save(all);
  }

  function broadcast(event) {
    const payload = `data: ${JSON.stringify(event)}\n\n`;
    for (const sub of subscribers) {
      if (sub.space && event && typeof event === 'object' && 'space' in event && event.space !== sub.space) {
        continue;
      }
      try {
        sub.res.write(payload);
      } catch {
        subscribers.delete(sub);
      }
    }
  }

  function recentNotifications(limit = 20, space?: string) {
    const filtered =
      space === undefined ? notifications : notifications.filter((item) => !item.space || item.space === space);
    return filtered.slice(-limit);
  }

  function publish(event) {
    broadcast(event);
  }

  function syncExternal(source, items, space?: string) {
    hydrate();
    const scopedSpace = space === undefined ? undefined : space || 'default';
    const ids = new Set(items.map((i) => i.id));
    let changed = false;
    for (const [key, a] of [...approvals]) {
      if (a.source !== source) continue;
      if (scopedSpace !== undefined) {
        if ((a.space ?? '') !== scopedSpace) continue;
      } else if (a.space) {
        continue;
      }
      if (!ids.has(a.id)) {
        approvals.delete(key);
        changed = true;
      }
    }
    const list = [];
    for (const item of items) {
      const itemSpace = scopedSpace ?? (typeof item.space === 'string' ? item.space : undefined);
      const key = entryKey(itemSpace, item.id);
      const previous = approvals.get(key);
      const a = {
        ...item,
        ...(itemSpace !== undefined ? { space: itemSpace } : {}),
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
      if (!previous || !isDeepStrictEqual(publicApproval(previous), publicApproval(a))) changed = true;
      approvals.set(key, a);
      list.push(publicApproval(a));
    }
    if (changed) {
      broadcast({
        type: 'sync',
        source,
        ...(scopedSpace !== undefined ? { space: scopedSpace } : {}),
        approvals: list,
      });
    }
    return list;
  }

  function addNotification({ message, level = 'info', intent = '', source = 'mcp', space = undefined }: any) {
    const n = {
      id: uid(),
      message: String(message),
      level,
      intent: String(intent || ''),
      source,
      ...(space ? { space: String(space) } : {}),
      time: now(),
    };
    notifications.push(n);
    if (notifications.length > 200) notifications.shift();
    broadcast({ type: 'notify', ...(space ? { space: String(space) } : {}), notification: n });
    return n;
  }

  function requestApproval({
    id,
    title,
    detail = '',
    intent = '',
    stage = '',
    source = 'mcp',
    options = [],
    space = undefined,
  }: any) {
    hydrate();
    const scopedSpace = typeof space === 'string' && space ? space : undefined;
    const aid = id && /^[\w:.-]+$/.test(String(id)) ? String(id) : uid();
    const key = entryKey(scopedSpace, aid);
    if (approvals.has(key)) return approvals.get(key);
    if (scopedSpace === undefined && approvals.has(aid)) return approvals.get(aid);
    const a = {
      id: aid,
      title: String(title),
      detail: String(detail || ''),
      intent: String(intent || ''),
      stage: String(stage || ''),
      source: String(source || 'mcp'),
      ...(scopedSpace ? { space: scopedSpace } : {}),
      options: Array.isArray(options) ? options : [],
      status: 'pending',
      createdAt: now(),
      decidedAt: null,
      decidedBy: null,
      comment: '',
      _waiters: [],
    };
    approvals.set(key, a);
    try {
      persist();
    } catch (failure) {
      approvals.delete(key);
      throw failure;
    }
    broadcast({
      type: 'approval',
      ...(scopedSpace ? { space: scopedSpace } : {}),
      approval: publicApproval(a),
    });
    return a;
  }

  function listApprovals(status?: string, space?: string) {
    hydrate();
    const arr = [...approvals.values()]
      .filter((a) => space === undefined || (a.space ?? '') === space)
      .map(publicApproval);
    return status ? arr.filter((a) => a.status === status) : arr;
  }

  function getApproval(id, space?: string) {
    hydrate();
    const a = findEntry(id, space);
    return a ? publicApproval(a) : null;
  }

  function resolveApproval(id, decision, comment = '', by = 'human') {
    hydrate();
    const a = findEntry(id);
    if (!a) return null;
    if (a.status === 'pending') {
      const previous = { status: a.status, comment: a.comment, decidedBy: a.decidedBy, decidedAt: a.decidedAt };
      a.status = decision === 'approved' ? 'approved' : 'rejected';
      a.comment = String(comment || '');
      a.decidedBy = by;
      a.decidedAt = now();
      try {
        persist();
      } catch (failure) {
        Object.assign(a, previous);
        throw failure;
      }
      broadcast({ type: 'decision', approval: publicApproval(a) });
      for (const waiter of a._waiters) {
        try {
          waiter(publicApproval(a));
        } catch {
          /* ignore */
        }
      }
      a._waiters = [];
    }
    return publicApproval(a);
  }

  function waitForDecision(id, timeoutMs) {
    hydrate();
    const a = findEntry(id);
    if (!a) return Promise.reject(Object.assign(new Error('aprobación no encontrada'), { status: 404 }));
    if (a.status !== 'pending') return Promise.resolve(publicApproval(a));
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

  function subscribe(res, space?: string) {
    hydrate();
    const subscriber = { res, ...(space ? { space } : {}) };
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
    });
    res.write('retry: 3000\n\n');
    res.write(
      `data: ${JSON.stringify({
        type: 'snapshot',
        ...(space ? { space } : {}),
        approvals: listApprovals('pending', space),
        notifications: recentNotifications(15, space),
      })}\n\n`,
    );
    subscribers.add(subscriber);
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        /* ignore */
      }
    }, 25000);
    res.on('close', () => {
      clearInterval(heartbeat);
      subscribers.delete(subscriber);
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
export const {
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
} = storeService;
