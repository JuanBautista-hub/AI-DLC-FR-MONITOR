'use strict';
// Terminal PTY para ejecutar/observar agentes (opencode, kiro, shell) desde la web.
// La salida se guarda en un buffer y se reenvía a la UI por SSE (type: 'agent').
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { config } = require('./config');
const store = require('./store');

let pty = null;
let ptyError = '';
try { pty = require('node-pty'); }
catch (e) { pty = null; ptyError = e.message; }

const MAX_BUFFER = 400 * 1024;
const FLUSH_MS = 25;
const DEFAULT_FILE = process.platform === 'win32' ? (process.env.ComSpec || 'cmd.exe') : (process.env.SHELL || '/bin/bash');
const DEFAULT_ARGS = process.platform === 'win32' ? [] : ['-l'];

// Detección de archivos mencionados en la salida del agente (para abrirlos/revisarlos en la web).
const TEXT_EXTS = new Set([
  '.md', '.markdown', '.txt', '.json', '.yml', '.yaml', '.tsv', '.csv', '.xml',
  '.html', '.htm', '.css', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.sh', '.bash', '.ps1', '.py',
]);
const FILE_RE = /(?:[A-Za-z]:[\\/]|\.{1,2}[\\/])?[\w.@+\-\\/]+\.(?:md|markdown|json|txt|ya?ml|tsv|csv|xml|html?|css|tsx?|jsx?|mjs|cjs|sh|bash|ps1|py|png|jpe?g|gif|webp|bmp|ico|svg|pdf)\b/gi;
const SCAN_WINDOW = 24000;

let term = null;
let buffer = '';
let pending = '';
let flushTimer = null;
let sessionId = 0;
let lastFiles = [];
let lastFilesKey = '';
let scanTimer = null;
let state = {
  available: !!pty, running: false, cwd: config.projectRoot, pid: null,
  cols: 100, rows: 30, startedAt: null, command: '', exitCode: null, error: '',
};

function info() {
  return { ...state, available: !!pty, ptyError: pty ? '' : ptyError };
}

function emit(event) {
  try { store.publish({ type: 'agent', ...event }); } catch { /* ignore */ }
}

function append(chunk) {
  const text = String(chunk || '');
  if (!text) return;
  buffer += text;
  if (buffer.length > MAX_BUFFER) buffer = buffer.slice(buffer.length - MAX_BUFFER);
  pending += text;
  if (!flushTimer) flushTimer = setTimeout(flush, FLUSH_MS);
}

function flush() {
  flushTimer = null;
  if (!pending) return;
  const data = pending;
  pending = '';
  emit({ event: 'data', data });
  scheduleScan();
}

// ---------- Detección de archivos en la salida del agente ----------
function stripAnsi(text) {
  return String(text || '')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, ' ')
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, ' ')
    .replace(/\x1b[@-_]/g, ' ')
    .replace(/\r/g, '\n');
}

function relativeToRoot(absPath) {
  let abs;
  try { abs = path.resolve(absPath); } catch { return null; }
  const base = config.root;
  if (abs !== base && !abs.startsWith(base + path.sep)) return null;
  const rel = path.relative(base, abs).split(path.sep).join('/');
  if (!rel || rel.split('/').some((s) => s.startsWith('.'))) return null;
  return rel;
}

function isOpenable(rel) {
  const abs = path.join(config.root, rel);
  let st;
  try { st = fs.statSync(abs); } catch { return false; }
  if (!st.isFile()) return false;
  const ext = path.extname(abs).toLowerCase();
  if (TEXT_EXTS.has(ext)) return st.size <= config.maxFile;
  if (config.rawTypes[ext]) return st.size <= config.maxRaw;
  return false;
}

function resolveToOpenable(raw) {
  const norm = raw.replace(/\\/g, '/');
  const tries = [];
  if (/^[A-Za-z]:\//.test(norm)) tries.push(norm);
  else if (norm.startsWith('/')) tries.push(norm);
  else {
    tries.push(path.resolve(config.projectRoot, norm));
    tries.push(path.resolve(config.root, norm));
    tries.push(path.resolve(config.root, norm.replace(/^aidlc\//i, '')));
  }
  for (const t of tries) {
    const rel = relativeToRoot(t);
    if (rel && isOpenable(rel)) return rel;
  }
  return null;
}

function scanForFiles() {
  const clean = stripAnsi(buffer.slice(-SCAN_WINDOW));
  const found = new Map();
  FILE_RE.lastIndex = 0;
  let m;
  while ((m = FILE_RE.exec(clean))) {
    const index = m.index;
    let raw = m[0].replace(/^[`'"(\[{<>]+/, '').replace(/[`'")\]}>.,;:]+$/, '');
    if (!raw) continue;
    if (!/[\\/]/.test(raw) && !/^[A-Za-z]:/.test(raw)) continue;
    const rel = resolveToOpenable(raw);
    if (!rel) continue;
    const prev = found.get(rel);
    if (!prev || index >= prev.index) {
      found.set(rel, { path: rel, name: rel.split('/').pop(), index });
    }
  }
  const files = [...found.values()]
    .sort((a, b) => a.index - b.index)
    .slice(-10)
    .reverse()
    .map(({ index, ...rest }) => rest);
  const key = files.map((f) => f.path).join('|');
  if (key !== lastFilesKey) {
    lastFilesKey = key;
    lastFiles = files;
    emit({ event: 'files', files });
  }
  return files;
}

function scheduleScan() {
  if (scanTimer) return;
  scanTimer = setTimeout(() => {
    scanTimer = null;
    try { scanForFiles(); } catch { /* ignore */ }
  }, 600);
}

function getFiles() {
  return lastFiles;
}

function clampInt(value, min, max, fallback) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function start(opts = {}) {
  if (!pty) {
    const e = new Error('node-pty no está disponible: ' + (ptyError || 'módulo no instalado'));
    e.status = 501;
    throw e;
  }
  if (term) stop();

  const cwd = typeof opts.cwd === 'string' && opts.cwd.trim() ? path.resolve(opts.cwd) : config.projectRoot;
  const cols = clampInt(opts.cols, 2, 500, 100);
  const rows = clampInt(opts.rows, 1, 300, 30);
  const command = typeof opts.command === 'string' ? opts.command.trim() : '';

  const env = {
    ...process.env,
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    LANG: process.env.LANG || 'en_US.UTF-8',
  };

  const session = pty.spawn(DEFAULT_FILE, DEFAULT_ARGS, {
    name: 'xterm-256color',
    cols,
    rows,
    cwd,
    env,
    useConpty: process.platform === 'win32',
  });

  sessionId += 1;
  const id = sessionId;
  term = session;
  buffer = '';
  pending = '';
  lastFiles = [];
  lastFilesKey = '';
  state = {
    available: true, running: true, cwd, pid: session.pid, cols, rows,
    startedAt: new Date().toISOString(), command, exitCode: null, error: '',
  };

  session.onData((data) => { if (id === sessionId) append(data); });
  session.onExit(({ exitCode }) => {
    if (id !== sessionId) return;
    append('\r\n[proceso finalizado' + (exitCode != null ? ' (código ' + exitCode + ')' : '') + ']\r\n');
    flush();
    state.running = false;
    state.exitCode = exitCode == null ? null : exitCode;
    term = null;
    emit({ event: 'state', info: info() });
  });

  emit({ event: 'state', info: info() });
  emit({ event: 'files', files: [] });
  // Si se indicó un comando, se inyecta en el shell ya abierto y se mantiene la sesión.
  if (command) {
    setTimeout(() => {
      try { if (id === sessionId && term) term.write(command + '\r'); } catch { /* ignore */ }
    }, 400);
  }
  return info();
}

function write(data) {
  if (!term) {
    const e = new Error('no hay una sesión de terminal activa');
    e.status = 409;
    throw e;
  }
  term.write(String(data == null ? '' : data));
  return true;
}

function resize(cols, rows) {
  if (!term) return info();
  const c = clampInt(cols, 2, 500, state.cols);
  const r = clampInt(rows, 1, 300, state.rows);
  try { term.resize(c, r); } catch { /* ignore */ }
  state.cols = c;
  state.rows = r;
  return info();
}

function killTree(pid) {
  if (process.platform !== 'win32' || !pid) return false;
  try {
    execFile('taskkill', ['/pid', String(pid), '/T', '/F'], () => { /* ignore */ });
    return true;
  } catch { return false; }
}

function stop() {
  const current = term;
  if (!current) {
    state.running = false;
    return info();
  }
  sessionId += 1; // invalida callbacks pendientes
  term = null;
  pending = '';
  state.running = false;
  const killed = killTree(current.pid);
  if (!killed) { try { current.kill(); } catch { /* ignore */ } }
  emit({ event: 'state', info: info() });
  return info();
}

function getBuffer() {
  return buffer;
}

function shutdown() {
  try { stop(); } catch { /* ignore */ }
}

module.exports = { info, start, write, resize, stop, getBuffer, getFiles, shutdown };
