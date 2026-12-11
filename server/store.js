'use strict';
// Estado compartido entre MCP y la UI: aprobaciones, notificaciones y suscriptores SSE.
const crypto = require('crypto');
const { isDeepStrictEqual } = require('node:util');

const approvals = new Map();
const notifications = [];
const subscribers = new Set();

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'));
const now = () => new Date().toISOString();

function publicApproval(a) {
  const { _waiters, ...rest } = a;
  return rest;
}

function broadcast(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const sub of subscribers) {
    try {
      sub.write(payload);
    } catch {
      subscribers.delete(sub);
    }
  }
}

function recentNotifications(limit = 20) {
  return notifications.slice(-limit);
}

// Publica un evento arbitrario a los suscriptores SSE (p. ej. cambios en disco).
function publish(event) {
  broadcast(event);
}

// Reemplaza las aprobaciones de una fuente externa (p. ej. AI-DLC) y avisa a la UI.
// Las entradas externas son de solo lectura: se responden en el harness que las generó.
function syncExternal(source, items) {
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
    if (!previous || !isDeepStrictEqual(publicApproval(previous), publicApproval(a))) changed = true;
    approvals.set(a.id, a);
    list.push(publicApproval(a));
  }
  if (changed) broadcast({ type: 'sync', source, approvals: list });
  return list;
}

function addNotification({ message, level = 'info', intent = '', source = 'mcp' }) {
  const n = { id: uid(), message: String(message), level, intent: String(intent || ''), source, time: now() };
  notifications.push(n);
  if (notifications.length > 200) notifications.shift();
  broadcast({ type: 'notify', notification: n });
  return n;
}

function requestApproval({ id, title, detail = '', intent = '', stage = '', source = 'mcp', options = [] }) {
  const aid = id && /^[\w:.-]+$/.test(String(id)) ? String(id) : uid();
  if (approvals.has(aid)) return approvals.get(aid);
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
  broadcast({ type: 'approval', approval: publicApproval(a) });
  return a;
}

function listApprovals(status) {
  const arr = [...approvals.values()].map(publicApproval);
  return status ? arr.filter((a) => a.status === status) : arr;
}

// El historial de decisiones NO vive en este store: `syncExternal` borra del
// `Map` las aprobaciones que ya no están pendientes, así que el store no puede
// conservar lo ya decidido. El historial durable se deriva del audit del motor
// en `server/approval-history.js`.

function getApproval(id) {
  const a = approvals.get(id);
  return a ? publicApproval(a) : null;
}

function resolveApproval(id, decision, comment = '', by = 'human') {
  const a = approvals.get(id);
  if (!a) return null;
  if (a.status === 'pending') {
    a.status = decision === 'approved' ? 'approved' : 'rejected';
    a.comment = String(comment || '');
    a.decidedBy = by;
    a.decidedAt = now();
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

// Espera (long-poll) hasta que se resuelva la aprobación o expire el tiempo.
function waitForDecision(id, timeoutMs) {
  const a = approvals.get(id);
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

function subscribe(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
  });
  res.write('retry: 3000\n\n');
  res.write(
    `data: ${JSON.stringify({ type: 'snapshot', approvals: listApprovals('pending'), notifications: recentNotifications(15) })}\n\n`,
  );
  subscribers.add(res);
  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      /* ignore */
    }
  }, 25000);
  res.on('close', () => {
    clearInterval(heartbeat);
    subscribers.delete(res);
  });
}

module.exports = {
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
