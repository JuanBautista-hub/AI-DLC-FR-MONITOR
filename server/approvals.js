'use strict';
// Aprobaciones/preguntas abiertas del motor AI-DLC (multi-harness).
// Fuentes: leadgers de preguntas abiertas y `ask-*.json` de plan approval bajo
// <aidlc>/.aidlc-sessions/plan-approval, cruzados con el audit del intent.
const crypto = require('crypto');
const { config } = require('./config');
const { path, listDir, readText, isDir } = require('./lib/fs-utils');
const { spaceDir, parseAudit, parseState, activeIntentName, stageFiles } = require('./aidlc');
const store = require('./store');

const SOURCE = 'aidlc';

function planDir() {
  return path.join(config.root, '.aidlc-sessions', 'plan-approval');
}

function readJson(p) {
  try { return JSON.parse(readText(p) || 'null'); } catch { return null; }
}

function listIntentNames() {
  const { dir } = spaceDir();
  return listDir(path.join(dir, 'intents'))
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name);
}

function phaseOf(state, stage) {
  for (const [ph, arr] of Object.entries((state && state.stages) || {})) {
    if ((arr || []).some((s) => s.name === stage)) return ph;
  }
  return '';
}

const DOC_LABELS = [
  [/plan/i, 'Plan'], [/summary/i, 'Resumen'], [/questions/i, 'Preguntas'],
  [/spec|design|requirements/i, 'Diseño'], [/review/i, 'Revisión'],
  [/traceability/i, 'Trazabilidad'], [/instructions/i, 'Instrucciones'],
];
function docLabel(name) {
  for (const [re, label] of DOC_LABELS) if (re.test(name)) return label;
  return String(name || '').replace(/\.[^.]+$/, '');
}

// Documentos/artefactos de la etapa para revisar antes de aprobar.
function documentsFor(intent, phase, stage, unit) {
  if (!intent || !phase || !stage) return [];
  let files = [];
  try { files = stageFiles(intent, phase, stage) || []; } catch { files = []; }
  if (unit) {
    const scoped = files.filter((f) => f.unit === unit || !f.unit);
    if (scoped.length) files = scoped;
  }
  const seenLabel = new Set();
  const seenPath = new Set();
  const out = [];
  for (const f of files) {
    const name = String(f.name || '').split('/').pop();
    if (!/\.(md|json|txt)$/i.test(name)) continue;
    if (seenPath.has(f.path)) continue;
    const label = docLabel(name);
    if (seenLabel.has(label)) continue;
    seenLabel.add(label); seenPath.add(f.path);
    out.push({ name, label, path: f.path, unit: f.unit || '' });
    if (out.length >= 5) break;
  }
  return out;
}

function intentFromShard(shard) {
  const m = String(shard || '').match(/[\\/]intents[\\/]([^\\/]+)[\\/]/);
  return m ? m[1] : '';
}

// Mismo hash que usa el motor para nombrar open-questions-<hash>.json:
// sha256(relative(projectRoot, <intent>/audit))[0:16].
function auditRelHash(intentName) {
  const { dir } = spaceDir();
  const auditPath = path.join(dir, 'intents', intentName, 'audit');
  const rel = path.relative(config.projectRoot, auditPath).split(path.sep).join('/');
  return crypto.createHash('sha256').update(rel, 'utf8').digest('hex').slice(0, 16);
}

// Convierte "aidlc/spaces/..." o "<project-dir>/aidlc/spaces/..." a una ruta relativa a la raíz.
function toRootRel(p) {
  if (!p) return '';
  let s = String(p).replace(/\\/g, '/');
  if (s.startsWith('<project-dir>/')) s = s.slice('<project-dir>/'.length);
  const base = path.basename(config.root) + '/';
  const idx = s.indexOf(base);
  if (idx >= 0) s = s.slice(idx + base.length);
  return s.replace(/^\/+/, '');
}

function firstChat(shownIn) {
  if (!shownIn || typeof shownIn !== 'object') return '';
  return Object.keys(shownIn).find((k) => k !== 'file') || '';
}

function lastTime(shownIn, fallback) {
  const times = shownIn && typeof shownIn === 'object' ? Object.values(shownIn) : [];
  const all = [...times, fallback].filter(Boolean).sort();
  return all[all.length - 1] || fallback || '';
}

function collectPlanApprovals(only) {
  const dir = planDir();
  const out = [];
  for (const e of listDir(dir)) {
    if (!e.isFile() || !/^ask-.*\.json$/.test(e.name)) continue;
    const j = readJson(path.join(dir, e.name));
    if (!j) continue;
    if (Array.isArray(j.results) && j.results.length) continue; // ya respondida
    if (j.bound === true) continue;
    const intent = intentFromShard(j.repliesFrom && j.repliesFrom.shard)
      || intentFromShard(j.shownFrom && j.shownFrom.shard);
    if (only && intent && intent !== only) continue;
    const target = (Array.isArray(j.targets) && j.targets[0]) || {};
    const stage = target.targetId ? String(target.targetId).replace(/^stage:/, '') : '';
    const unit = target.unit || '';
    const choices = Array.isArray(j.choices) ? j.choices.map(String) : [];
    const { dir: spacePath } = spaceDir();
    const state = parseState(readText(path.join(spacePath, 'intents', intent, 'aidlc-state.md')));
    const phase = phaseOf(state, stage);
    out.push({
      id: 'aidlc-plan-' + (j.askId || j.questionId || e.name),
      kind: 'plan-approval',
      title: j.question || 'Aprobación de plan',
      detail: choices.map((c, i) => `${i + 1}. ${c}`).join('\n'),
      choices, stage, unit, intent, phase, chat: firstChat(j.shownIn),
      documents: documentsFor(intent, phase, stage, unit),
      createdAt: j.issuedAt || lastTime(j.shownIn),
      readOnly: true,
    });
  }
  return out;
}

const GATE_CHOICES = ['Approve', 'Request Changes'];

function collectOpenQuestions(only) {
  const dir = planDir();
  const out = [];
  for (const intent of listIntentNames()) {
    if (only && intent !== only) continue;
    const hash = auditRelHash(intent);
    const ledger = readJson(path.join(dir, `open-questions-${hash}.json`));
    const qs = ledger && Array.isArray(ledger.questions) ? ledger.questions : [];
    if (!qs.length) continue;
    const { dir: spacePath } = spaceDir();
    const intentPath = path.join(spacePath, 'intents', intent);
    const state = parseState(readText(path.join(intentPath, 'aidlc-state.md')));
    const logs = parseAudit(intentPath, 250);
    const stageQ = readJson(path.join(dir, `stage-questions-${hash}.json`));
    const stageFile = stageQ && stageQ.file ? toRootRel(stageQ.file) : '';
    const decisionById = new Map();
    const gateById = new Map();
    const lastAnswerByStage = {};
    for (const l of logs) {
      const f = l.fields || {};
      const qid = f['Question Id'];
      if (qid) {
        if (l.event === 'STAGE_AWAITING_APPROVAL') gateById.set(qid, l);
        else if (l.event === 'DECISION_RECORDED' || l.event === 'QUESTION_ASKED') decisionById.set(qid, l);
      }
      if (l.event === 'QUESTION_ANSWERED' && f.Stage) lastAnswerByStage[f.Stage] = l.time;
    }
    for (const q of qs) {
      if (!q || !q.id) continue;
      const asked = lastTime(q.shownIn, q.askedAt);
      if (lastAnswerByStage[q.stage] && asked && lastAnswerByStage[q.stage] > asked) continue; // obsoleta
      const gate = gateById.get(q.id);
      const dec = decisionById.get(q.id) || {};
      const df = dec.fields || {};
      const gf = (gate && gate.fields) || {};
      const stage = q.stage || gf.Stage || '';
      const chat = firstChat(q.shownIn) || gf['Question Chat'] || df['Question Chat'] || '';
      let title = df.Decision || '';
      let detail = '';
      let choices = [];
      let file = (df['Questions File'] && toRootRel(df['Questions File'])) || stageFile;
      if (gate) {
        if (!title) title = `Aprobación de etapa: ${stage}`;
        if (gf['Next Stage']) detail = `Siguiente etapa: ${gf['Next Stage']}`;
        choices = GATE_CHOICES;
        file = ''; // el archivo de stage suele ser el plan ya respondido; no confundir
      } else if (!title) {
        title = `${q.type || 'Pregunta'}${stage ? ' · ' + stage : ''}`;
      }
      const phase = phaseOf(state, stage);
      let documents = documentsFor(intent, phase, stage, q.unit || '');
      if (file && !documents.some((d) => d.path === file)) {
        const name = file.split('/').pop();
        documents = [{ name, label: docLabel(name), path: file, unit: '' }, ...documents];
      }
      out.push({
        id: 'aidlc-q-' + q.id,
        kind: q.type || 'question',
        title, detail, choices, stage, phase,
        unit: q.unit || '', intent, chat,
        documents,
        questionsFile: file,
        createdAt: q.askedAt || asked,
        readOnly: true,
      });
    }
  }
  return out;
}

function collectStateAwaiting(covered, only) {
  const { dir } = spaceDir();
  const out = [];
  for (const intent of listIntentNames()) {
    if (only && intent !== only) continue;
    const state = parseState(readText(path.join(dir, 'intents', intent, 'aidlc-state.md')));
    for (const [phase, arr] of Object.entries(state.stages || {})) {
      for (const s of arr || []) {
        if (s.status !== 'awaiting' && s.status !== 'revising') continue;
        if (covered.has(intent + '|' + s.name)) continue;
        out.push({
          id: `aidlc-state-${intent}-${s.name}`,
          kind: 'stage-approval',
          title: `Aprobación de etapa: ${s.name}`,
          detail: `Fase: ${phase}`,
          stage: s.name, phase, unit: '', intent, chat: '', questionsFile: '',
          documents: documentsFor(intent, phase, s.name, ''),
          createdAt: '',
          readOnly: true,
        });
      }
    }
  }
  return out;
}

function collectPending() {
  if (!isDir(config.root)) return [];
  const only = activeIntentName();
  const items = [...collectPlanApprovals(only), ...collectOpenQuestions(only)];
  const covered = new Set(items.filter((i) => i.stage).map((i) => i.intent + '|' + i.stage));
  items.push(...collectStateAwaiting(covered, only));
  const byId = new Map();
  for (const i of items) byId.set(i.id, i);
  return [...byId.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

// Recalcula y publica a la UI (SSE) las aprobaciones abiertas del motor.
function sync() {
  const items = collectPending();
  store.syncExternal(SOURCE, items);
  return items;
}

function listPending() {
  return collectPending();
}

module.exports = { sync, listPending, planDir };
