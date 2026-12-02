'use strict';
// Emite toasts (notify SSE) cuando llegan eventos relevantes del audit del motor AI-DLC.
const { config } = require('./config');
const { path, isDir } = require('./lib/fs-utils');
const { spaceDir, parseAudit, activeIntentName } = require('./aidlc');
const store = require('./store');

const NOTABLE = new Set([
  'STAGE_AWAITING_APPROVAL', 'QUESTION_ASKED', 'DECISION_RECORDED', 'QUESTION_UNANSWERED',
  'PLAN_APPROVAL_RECORDED', 'PLAN_APPROVAL_SKIPPED', 'PLAN_APPROVAL_BLOCKED', 'PLAN_APPROVAL_OVERRIDDEN',
  'REVIEW_REQUESTED', 'SUBAGENT_DISPATCHED',
  'STAGE_COMPLETED', 'PHASE_COMPLETED', 'WORKFLOW_COMPLETED',
  'STAGE_FAILED', 'STAGE_REJECTED',
]);

const seen = new Set();
let lastTime = '';
let lastIntent = '';
let initialized = false;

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

function sync() {
  try {
    if (!config.root || !isDir(config.root)) return;
    const intent = activeIntentName();
    if (!intent) { initialized = true; return; }
    const { dir } = spaceDir();
    const logs = parseAudit(path.join(dir, 'intents', intent), 100);
    const latest = logs.length ? logs[logs.length - 1].time : '';
    if (!initialized || intent !== lastIntent) {
      // Primera lectura (o cambio de intent): sincroniza sin lanzar toasts de eventos viejos.
      lastIntent = intent; lastTime = latest; initialized = true; return;
    }
    const news = logs.filter((l) => l.time > lastTime);
    if (!news.length) return;
    if (latest) lastTime = latest;
    let emitted = 0;
    for (const l of news) {
      if (!NOTABLE.has(l.event)) continue;
      if (emitted >= 3) break;
      const f = l.fields || {};
      const key = l.time + '|' + l.event + '|' + (f['Question Id'] || '') + '|' + (f.Stage || '') + '|' + (f.Unit || '');
      if (seen.has(key)) continue;
      seen.add(key);
      store.addNotification({ message: messageFor(l), level: levelFor(l.event), intent, source: 'aidlc' });
      emitted++;
    }
    if (seen.size > 600) seen.clear();
  } catch { /* ignore */ }
}

module.exports = { sync };
