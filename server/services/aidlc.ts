'use strict';
export {};
// Dominio AI-DLC: lectura de spaces, intents, estado, unidades, auditoría y archivos de etapa.
const { config } = require('../infra/config');
const { readText, isDir, listDir, countFiles, collectFiles, statSafe, path } = require('../lib/fs-utils');
const { resolveSpace, DEFAULT_SPACE } = require('./spaces');

// Título corto y legible a partir del slug/dirName (quita el prefijo de fecha y guiones).
function prettyName(s) {
  const t = String(s || '')
    .replace(/^\d{6}-/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

function spaceDir(space?: unknown) {
  try {
    return resolveSpace(space ?? DEFAULT_SPACE);
  } catch {
    // Los helpers internos de lectura toleran un space ausente; las rutas
    // validan explícitamente con resolveSpace antes de invocar el dominio.
    const fallback = typeof space === 'string' && space.trim() ? space.trim() : DEFAULT_SPACE;
    return { space: fallback, dir: path.join(config.root, 'spaces', fallback) };
  }
}

type Stage = { name: string; status: string; action: string; live?: boolean; liveUnit?: string };
type WorkflowState = {
  info: Record<string, string>;
  phaseProgress: Record<string, string>;
  stages: Record<string, Stage[]>;
  current: string | null;
};

function parseState(text): WorkflowState {
  const out: WorkflowState = { info: {}, phaseProgress: {}, stages: {}, current: null };
  if (!text) return out;
  let section = '',
    phase = null;
  for (const line of text.split(/\r?\n/)) {
    const h2 = line.match(/^## (.+)/);
    if (h2) {
      section = h2[1].trim();
      phase = null;
      continue;
    }
    const h3 = line.match(/^### (\w+) PHASE/);
    if (h3) {
      phase = h3[1].toLowerCase();
      out.stages[phase] = out.stages[phase] || [];
      continue;
    }
    const kv = line.match(/^- \*\*(.+?)\*\*:\s*(.*)$/);
    if (kv) {
      if (section === 'Phase Progress') out.phaseProgress[kv[1].toLowerCase()] = kv[2].trim();
      else out.info[kv[1]] = kv[2].trim();
      continue;
    }
    const st = line.match(/^- \[(.)\] (\S+)(?: — (\w+))?/);
    if (st && phase) {
      const mark = st[1],
        action = st[3] || 'EXECUTE';
      let status = 'pending';
      if (action === 'SKIP' || mark === 'S') status = 'skipped';
      else if (mark === 'x') status = 'completed';
      else if (mark === '-') status = 'running';
      else if (mark === '?') status = 'awaiting';
      else if (mark === 'R') status = 'revising';
      out.stages[phase].push({ name: st[2], status, action });
      if (status === 'running' || status === 'awaiting' || status === 'revising') out.current = st[2];
    }
  }
  return out;
}

function progressOf(state: WorkflowState) {
  const all = Object.values(state.stages)
    .flat()
    .filter((s) => s.status !== 'skipped');
  const done = all.filter((s) => s.status === 'completed').length;
  return { done, total: all.length, percent: all.length ? Math.round((done / all.length) * 100) : 0 };
}

function intentDirs(space?: unknown) {
  return path.join(spaceDir(space).dir, 'intents');
}

function safeIntent(name, space?: unknown) {
  if (!/^[\w.-]+$/.test(name || '')) return null;
  const p = path.join(intentDirs(space), name);
  return isDir(p) ? p : null;
}

// Nombre del intent activo (dirName en `active-intent`, tolerando que sea el slug).
function activeIntentName(space?: unknown) {
  const dir = intentDirs(space);
  const raw = (readText(path.join(dir, 'active-intent')) || '').trim();
  if (!raw) return '';
  const names = listDir(dir)
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name);
  if (names.includes(raw)) return raw;
  return names.find((n) => n.endsWith('-' + raw)) || '';
}

function listIntents(space?: unknown) {
  const base = intentDirs(space);
  let meta = [];
  try {
    meta = JSON.parse(readText(path.join(base, 'intents.json')) || '[]');
  } catch {
    meta = [];
  }
  const active = (readText(path.join(base, 'active-intent')) || '').trim();
  const known = new Set(meta.map((m) => m.dirName));
  for (const e of listDir(base)) {
    if (e.isDirectory() && !e.name.startsWith('.') && !known.has(e.name))
      meta.push({ dirName: e.name, slug: e.name, status: 'unknown' });
  }
  return meta
    .map((m) => {
      const intentPath = path.join(base, m.dirName);
      const state = parseState(readText(path.join(intentPath, 'aidlc-state.md')));
      const isActive = m.dirName === active || m.slug === active;
      let current = state.current;
      let currentPhase = '';
      let currentUnit = '';
      if (isActive) {
        try {
          const live = deriveLive(state, parseAudit(intentPath, 120));
          if (live.stage) current = live.stage;
          currentPhase = live.phase || '';
          currentUnit = live.unit || '';
        } catch {
          /* ignore */
        }
      }
      if (!currentPhase && current) {
        for (const [phase, stages] of Object.entries(state.stages || {})) {
          if ((stages || []).some((stage) => stage.name === current)) {
            currentPhase = phase;
            break;
          }
        }
      }
      return {
        dirName: m.dirName,
        slug: m.slug,
        scope: m.scope || state.info['Scope'] || '',
        status: m.status,
        active: isActive,
        title: prettyName(m.slug || m.dirName),
        current,
        currentPhase,
        currentUnit,
        progress: progressOf(state),
      };
    })
    .sort((a, b) => b.dirName.localeCompare(a.dirName));
}

function parseUnitTable(text) {
  const rows = [];
  if (!text) return rows;
  for (const line of text.split(/\r?\n/)) {
    const c = line.split('|').map((s) => s.trim());
    if (c.length >= 7 && /^U\d+/i.test(c[1])) {
      rows.push({
        id: c[1],
        dir: c[2].replace(/`/g, ''),
        name: c[3],
        kind: c[4],
        responsibilities: c[5],
        deploy: c[6],
        complexity: c[7] || '',
      });
    }
  }
  return rows;
}

function boltByUnit(intentPath) {
  const raw = readText(path.join(intentPath, 'runtime-graph.json'));
  if (!raw) return new Map();
  try {
    const graph = JSON.parse(raw);
    const batches = graph && graph.bolt_dag && graph.bolt_dag.batches;
    if (!Array.isArray(batches)) return new Map();
    const map = new Map();
    batches.forEach((batch, index) => {
      if (!Array.isArray(batch)) return;
      for (const unit of batch) {
        if (typeof unit === 'string' && unit) map.set(unit, `Bolt ${index + 1}`);
      }
    });
    return map;
  } catch {
    return new Map();
  }
}

function modulesOf(intentPath, state) {
  const cons = path.join(intentPath, 'construction');
  const table = parseUnitTable(readText(path.join(intentPath, 'inception', 'units-generation', 'unit-of-work.md')));
  const byDir = new Map(table.map((r) => [r.dir, r]));
  const bolts = boltByUnit(intentPath);
  const unitDirs = listDir(cons)
    .filter((e) => e.isDirectory() && /^u\d+-/i.test(e.name))
    .map((e) => e.name);
  for (const r of table) if (!unitDirs.includes(r.dir)) unitDirs.push(r.dir);
  unitDirs.sort();
  const constructionActive = state.phaseProgress.construction === 'Active';
  let runningAssigned = false;
  const units = unitDirs.map((d) => {
    const info = byDir.get(d) || {};
    const stages = config.unitStages.map((s) => {
      const files = countFiles(path.join(cons, d, s));
      return { name: s, files, done: files > 0 };
    });
    const doneCount = stages.filter((s) => s.done).length;
    let status = 'pending';
    if (stages[stages.length - 1].done) status = 'completed';
    else if (doneCount > 0 || (constructionActive && !runningAssigned)) {
      if (constructionActive && !runningAssigned) {
        status = 'running';
        runningAssigned = true;
      } else status = 'running';
    }
    return {
      id: info.id || d.split('-')[0].toUpperCase(),
      dir: d,
      name: info.name || d,
      kind: info.kind || '',
      responsibilities: info.responsibilities || '',
      deploy: info.deploy || '',
      complexity: info.complexity || '',
      bolt: bolts.get(d) || '',
      stages,
      status,
      percent: Math.round((doneCount / config.unitStages.length) * 100),
    };
  });
  const artifacts = listDir(cons)
    .filter((e) => e.isDirectory() && !/^u\d+-/i.test(e.name) && !e.name.startsWith('.'))
    .map((e) => ({ name: e.name, files: countFiles(path.join(cons, e.name)) }));
  return { units, artifacts };
}

const DETAIL_KEYS = [
  'Phase',
  'Stage',
  'Unit',
  'Agent',
  'Agent Type',
  'Tool',
  'File',
  'Guard',
  'Reason',
  'Result',
  'Status',
  'Reviewer',
];
const PIPELINE_TIMING_EVENTS = new Set(['WORKFLOW_STARTED', 'WORKFLOW_COMPLETED', 'STAGE_STARTED', 'STAGE_COMPLETED']);

function parseAudit(intentPath, limit) {
  const dir = path.join(intentPath, 'audit');
  const entries = [];
  for (const e of listDir(dir)) {
    if (!e.isFile() || !e.name.endsWith('.md')) continue;
    const text = (readText(path.join(dir, e.name)) || '').replace(/\r\n/g, '\n');
    for (const block of text.split(/\n---\n/)) {
      const ts = block.match(/\*\*Timestamp\*\*:\s*(\S+)/);
      const ev = block.match(/\*\*Event\*\*:\s*(\S+)/);
      if (!ts || !ev) continue;
      const title = (block.match(/^##\s+(.+)$/m) || [])[1] || '';
      const fields: Record<string, string> = {};
      for (const m of block.matchAll(/^\*\*([^*]+)\*\*:\s*(.+)$/gm)) fields[m[1].trim()] = m[2].trim();
      const detail = DETAIL_KEYS.filter((k) => fields[k])
        .map((k) => `${k.toLowerCase().replace(/\s+/g, '_')}=${fields[k]}`)
        .join(' ');
      const actorRaw = (fields.Actor || '').toLowerCase();
      let actor = 'unknown';
      if (
        actorRaw === 'subagent' ||
        /SUBAGENT/i.test(ev[1]) ||
        fields['Agent Type'] ||
        /reviewer/i.test(fields.Reviewer || '') ||
        /reviewer/i.test(fields.Agent || '')
      )
        actor = 'subagent';
      else if (actorRaw === 'agent' || fields.Agent) actor = 'agent';
      entries.push({ time: ts[1], event: ev[1], title, fields, detail, actor });
    }
  }
  entries.sort((a, b) => a.time.localeCompare(b.time));
  return limit === Infinity ? entries : entries.slice(-limit);
}

// Deduce la actividad real (etapa/unidad/agente/herramienta) a partir del audit reciente.
function deriveLive(state: WorkflowState, logs) {
  const pick = (key) => {
    for (let i = logs.length - 1; i >= 0; i--) {
      const v = logs[i].fields && logs[i].fields[key];
      if (v) return v;
    }
    return '';
  };
  const last = logs.length ? logs[logs.length - 1] : null;
  const stage = pick('Stage') || state.current || '';
  const unit = pick('Unit');
  const agent = pick('Agent') || pick('Agent Type') || pick('Reviewer') || state.info['Active Agent'] || '';
  let phase = '';
  for (const [ph, arr] of Object.entries(state.stages || {})) {
    if ((arr || []).some((s) => s.name === stage)) {
      phase = ph;
      break;
    }
  }
  const mainAgent = state.info['Active Agent'] || '';
  let actor = '';
  for (let i = logs.length - 1; i >= 0; i--) {
    if (logs[i].actor && logs[i].actor !== 'unknown') {
      actor = logs[i].actor;
      break;
    }
  }
  if (!actor) actor = agent && mainAgent && agent !== mainAgent ? 'subagent' : 'agent';
  return {
    stage,
    unit,
    agent,
    actor,
    phase,
    stateCurrent: state.current || '',
    mismatch: !!(stage && state.current && stage !== state.current),
    event: last ? last.event : '',
    title: last ? last.title : '',
    time: last ? last.time : '',
    tool: pick('Tool'),
    file: pick('File'),
  };
}

// Reconcilia el estado con el audit: la etapa real pasa a "running/live" y la que solo
// decía el aidlc-state.md queda como "declared" para que no parezcan dos en ejecución.
function reconcileLive(state: WorkflowState, live) {
  if (!live || !live.stage) return false;
  const all = Object.values(state.stages || {}).flat();
  const stage = all.find((s) => s.name === live.stage);
  if (!stage || stage.status === 'completed' || stage.status === 'skipped') return false;
  for (const s of all) {
    if (s === stage) {
      s.status = 'running';
      s.live = true;
      if (live.unit) s.liveUnit = live.unit;
    } else if (s.status === 'running') {
      s.status = 'declared';
    }
  }
  return true;
}

function fileRank(name) {
  if (/plan/i.test(name)) return 0;
  if (/questions/i.test(name)) return 1;
  if (/summary|spec|design|requirements|rules|entities/i.test(name)) return 2;
  if (/review/i.test(name)) return 3;
  if (/^memory\.md$/i.test(name)) return 9;
  return 5;
}

// Archivos de una etapa; en construction incluye también los de cada unidad (uN-*/<etapa>).
function stageFiles(intentName, phase, stage, space?: unknown) {
  const ip = safeIntent(intentName, space);
  if (!ip || !config.phases.has(phase) || !/^[\w.-]+$/.test(stage || '')) return null;
  const targets = [{ unit: '', dir: path.join(ip, phase, stage) }];
  if (phase === 'construction') {
    for (const e of listDir(path.join(ip, phase))) {
      if (e.isDirectory() && /^u\d+-/i.test(e.name))
        targets.push({ unit: e.name, dir: path.join(ip, phase, e.name, stage) });
    }
  }
  const files = [];
  for (const t of targets) {
    const found = [];
    collectFiles(t.dir, found);
    for (const f of found) {
      const st = statSafe(f);
      if (!st) continue;
      files.push({
        unit: t.unit,
        name: path.relative(t.dir, f).split(path.sep).join('/'),
        path: path.relative(config.root, f).split(path.sep).join('/'),
        size: st.size,
        mtimeMs: st.mtimeMs,
        rank: fileRank(path.basename(f)),
      });
    }
  }
  files.sort((a, b) => a.unit.localeCompare(b.unit) || a.rank - b.rank || a.name.localeCompare(b.name));
  return files;
}

function intentDetail(name, space?: unknown) {
  const p = safeIntent(name, space);
  if (!p) return null;
  const state = parseState(readText(path.join(p, 'aidlc-state.md')));
  const allLogs = parseAudit(p, Infinity);
  const logs = allLogs.slice(-400);
  const pipelineEvents = allLogs
    .filter((entry) => PIPELINE_TIMING_EVENTS.has(entry.event) || entry.fields.File)
    .map((entry) => ({
      time: entry.time,
      event: entry.event,
      fields: Object.fromEntries(
        Object.entries(entry.fields).filter(([key]) => ['Phase', 'Stage', 'Unit', 'File'].includes(key)),
      ),
    }));
  const live = deriveLive(state, logs);
  reconcileLive(state, live);
  const mods = modulesOf(p, state);
  return {
    dirName: name,
    slug: name.replace(/^\d{6}-/, ''),
    title: prettyName(name),
    info: state.info,
    phaseProgress: state.phaseProgress,
    stages: state.stages,
    current: live.stage || state.current,
    progress: progressOf(state),
    units: mods.units,
    artifacts: mods.artifacts,
    live,
    logs,
    pipelineEvents,
    workflowOpen: ['in progress', 'running'].includes(
      String(state.info?.Status || '')
        .trim()
        .toLowerCase(),
    ),
    updatedAt: new Date().toISOString(),
  };
}

export {
  spaceDir,
  parseState,
  progressOf,
  intentDirs,
  safeIntent,
  activeIntentName,
  listIntents,
  parseUnitTable,
  modulesOf,
  parseAudit,
  stageFiles,
  intentDetail,
  fileRank,
};
module.exports = {
  spaceDir,
  parseState,
  progressOf,
  intentDirs,
  safeIntent,
  activeIntentName,
  listIntents,
  parseUnitTable,
  modulesOf,
  parseAudit,
  stageFiles,
  intentDetail,
  fileRank,
};
