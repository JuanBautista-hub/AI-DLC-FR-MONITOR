'use strict';
export {};
// Feed de actividad del audit (contrato C1) y toasts (notify SSE) cuando llegan
// eventos relevantes del motor AI-DLC.
const { config } = require('../infra/config');
const { path, isDir } = require('../lib/fs-utils');
const { spaceDir, parseAudit, activeIntentName } = require('./aidlc');
const store = require('./store');

const NOTABLE = new Set([
  'STAGE_AWAITING_APPROVAL',
  'QUESTION_ASKED',
  'DECISION_RECORDED',
  'QUESTION_UNANSWERED',
  'PLAN_APPROVAL_RECORDED',
  'PLAN_APPROVAL_SKIPPED',
  'PLAN_APPROVAL_BLOCKED',
  'PLAN_APPROVAL_OVERRIDDEN',
  'REVIEW_REQUESTED',
  'SUBAGENT_DISPATCHED',
  'STAGE_COMPLETED',
  'PHASE_COMPLETED',
  'WORKFLOW_COMPLETED',
  'STAGE_FAILED',
  'STAGE_REJECTED',
]);

// Tope de eventos del feed: los más recientes del audit del intent activo.
const ACTIVITY_LIMIT = 200;

interface ActivitySpaceState {
  seen: Set<string>;
  lastTime: string;
  lastIntent: string;
  initialized: boolean;
}

const spaceStates = new Map<string, ActivitySpaceState>();

function stateFor(space: string): ActivitySpaceState {
  let state = spaceStates.get(space);
  if (!state) {
    state = { seen: new Set(), lastTime: '', lastIntent: '', initialized: false };
    spaceStates.set(space, state);
  }
  return state;
}

function levelFor(ev) {
  if (/FAIL|ERROR|REJECT|BLOCKED|UNANSWERED/.test(ev)) return 'error';
  if (/AWAITING|QUESTION|DECISION|PLAN_APPROVAL|REVIEW/.test(ev)) return 'warning';
  return 'info';
}

function messageFor(l) {
  const f = l.fields || {};
  const stage = f.Stage || '';
  const unit = f.Unit ? ' · ' + f.Unit : '';
  switch (l.event) {
    case 'STAGE_AWAITING_APPROVAL':
      return `Aprobación pendiente: ${stage}${f['Next Stage'] ? ' → ' + f['Next Stage'] : ''}`;
    case 'QUESTION_ASKED':
      return `Pregunta${f['Question Type'] ? ': ' + f['Question Type'] : ''}${stage ? ' · ' + stage : ''}`;
    case 'DECISION_RECORDED':
      return `Decisión: ${f.Decision || stage}`;
    case 'QUESTION_UNANSWERED':
      return `Pregunta sin responder${stage ? ' · ' + stage : ''}`;
    case 'PLAN_APPROVAL_RECORDED':
      return `Plan aprobado${stage ? ' · ' + stage : ''}${unit}`;
    case 'PLAN_APPROVAL_BLOCKED':
      return `Plan bloqueado${stage ? ' · ' + stage : ''}`;
    case 'REVIEW_REQUESTED':
      return `Revisión solicitada${stage ? ' · ' + stage : ''}${unit}`;
    case 'SUBAGENT_DISPATCHED':
      return `Subagente: ${f['Agent Type'] || 'despachado'}`;
    case 'STAGE_COMPLETED':
      return `Etapa completada: ${stage}`;
    case 'PHASE_COMPLETED':
      return `Fase completada${stage ? ': ' + stage : ''}`;
    case 'WORKFLOW_COMPLETED':
      return 'Workflow completado';
    default:
      return `${l.title || l.event}${stage ? ' · ' + stage : ''}${unit}`;
  }
}

function sync(space?: unknown) {
  try {
    if (!config.root || !isDir(config.root)) return;
    const { space: key, dir } = spaceDir(space);
    const state = stateFor(key);
    const intent = activeIntentName(key);
    if (!intent) {
      state.initialized = true;
      return;
    }
    const logs = parseAudit(path.join(dir, 'intents', intent), 100);
    const latest = logs.length ? logs[logs.length - 1].time : '';
    if (!state.initialized || intent !== state.lastIntent) {
      // Primera lectura (o cambio de intent): sincroniza sin lanzar toasts de eventos viejos.
      state.lastIntent = intent;
      state.lastTime = latest;
      state.initialized = true;
      return;
    }
    const news = logs.filter((l) => l.time > state.lastTime);
    if (!news.length) return;
    if (latest) state.lastTime = latest;
    let emitted = 0;
    for (const l of news) {
      if (!NOTABLE.has(l.event)) continue;
      if (emitted >= 3) break;
      const f = l.fields || {};
      const eventKey =
        l.time + '|' + l.event + '|' + (f['Question Id'] || '') + '|' + (f.Stage || '') + '|' + (f.Unit || '');
      if (state.seen.has(eventKey)) continue;
      state.seen.add(eventKey);
      store.addNotification({ message: messageFor(l), level: levelFor(l.event), intent, source: 'aidlc', space: key });
      emitted++;
    }
    if (state.seen.size > 600) state.seen.clear();
  } catch {
    /* ignore */
  }
}

// Actor del evento: la identidad más específica que registra el audit.
function actorOf(entry) {
  const fields = entry.fields || {};
  const candidates = [fields['Agent Type'], fields.Agent, fields.Reviewer, fields.Actor, entry.actor];
  for (const candidate of candidates) {
    const text = String(candidate || '').trim();
    if (text && text !== 'unknown') return text;
  }
  return 'sistema';
}

// Evento de actividad a partir de una entrada del audit (contrato C3).
// Una entrada ilegible (sin hora o sin evento) no se puede representar y se omite.
function toActivityEvent(entry, index = 0) {
  if (!entry) return null;
  const timestamp = String(entry.time || '').trim();
  const event = String(entry.event || '').trim();
  if (!timestamp || Number.isNaN(Date.parse(timestamp)) || !event) return null;
  const fields = entry.fields || {};
  return {
    id: `${timestamp}~${event}~${index}`,
    timestamp,
    event,
    stage: String(fields.Stage || '').trim(),
    actor: actorOf(entry),
  };
}

// Feed de actividad del audit, del más reciente al más antiguo. Función pura:
// no lee el disco, solo traduce las entradas del audit. El audit llega ya
// ordenado, pero se reordena aquí para que el feed sea siempre descendente.
function toActivityEvents(entries) {
  if (!Array.isArray(entries)) return [];
  const sorted = [...entries].sort((a, b) => String((b && b.time) || '').localeCompare(String((a && a.time) || '')));
  const events = [];
  for (const entry of sorted) {
    const event = toActivityEvent(entry, events.length);
    if (event) events.push(event);
  }
  return events;
}

// Feed de actividad del intent activo (contrato C1): lee su audit y lo traduce.
// Si el audit no se puede leer, falla de forma explícita (no devuelve un feed vacío).
function listActivity(limit = ACTIVITY_LIMIT, space?: unknown) {
  const { space: key, dir } = spaceDir(space);
  const intent = activeIntentName(key);
  if (!intent) return [];
  const logs = parseAudit(path.join(dir, 'intents', intent), limit);
  return toActivityEvents(logs);
}

export { sync, toActivityEvent, toActivityEvents, listActivity };
module.exports = { sync, toActivityEvent, toActivityEvents, listActivity };
