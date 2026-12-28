'use strict';
export {};
// Observador genérico de archivos del proyecto: detecta cambios en disco de
// cualquier IA, CLI o editor y los publica en el monitor "IA en vivo" como pasos
// de escritura/edición con su contenido o diff. Es el respaldo universal para
// harnesses sin hooks; los eventos de agentes con hooks tienen prioridad y se
// deduplican en el servicio `live`.
import * as fs from 'node:fs';
import * as path from 'node:path';

const { config } = require('../infra/config');
const live = require('./live');

const DEBOUNCE_MS = 140;
const MAX_FILE = 200 * 1024;
const MAX_DIFF = 100 * 1000;
const MAX_SNAPSHOTS = 120;

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'out',
  'coverage',
  'backups',
  'data',
  'target',
  'vendor',
  '__pycache__',
]);
const ALLOWED_EXT = new Set([
  '.md',
  '.markdown',
  '.txt',
  '.json',
  '.jsonc',
  '.yml',
  '.yaml',
  '.tsv',
  '.csv',
  '.xml',
  '.html',
  '.htm',
  '.css',
  '.scss',
  '.less',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.vue',
  '.svelte',
  '.py',
  '.rb',
  '.go',
  '.rs',
  '.java',
  '.kt',
  '.cs',
  '.php',
  '.c',
  '.h',
  '.cpp',
  '.hpp',
  '.sh',
  '.bash',
  '.ps1',
  '.bat',
  '.cmd',
  '.sql',
  '.graphql',
  '.gql',
  '.toml',
  '.ini',
  '.cfg',
  '.conf',
]);
const ALLOWED_NAMES = new Set(['Dockerfile', 'Makefile', 'Procfile', 'Gemfile', 'Rakefile']);
const IGNORED_NAMES =
  /^(?:package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|Cargo\.lock|poetry\.lock|Thumbs\.db|desktop\.ini)$/i;
const IGNORED_SUFFIX = /(?:\.log|\.tmp|\.temp|\.swp|\.lock)$/i;

let active = false;
let watcher: fs.FSWatcher | null = null;
let watchedRoot = '';
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const previous = new Map<string, string>();

function limit(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) + '\n… [truncado]' : value;
}

function stripCr(line: string): string {
  return line.replace(/\r$/, '');
}

// Recorta el cambio a un bloque mínimo con contexto para mostrarlo como diff.
export function minimalChange(prev: string, next: string): { oldString: string; newString: string } {
  const a = prev.split('\n').map(stripCr);
  const b = next.split('\n').map(stripCr);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA--;
    endB--;
  }
  const pre = a.slice(Math.max(0, start - 2), start);
  const oldSuffix = a.slice(endA + 1, endA + 3);
  const newSuffix = b.slice(endB + 1, endB + 3);
  const oldString = [...pre, ...a.slice(start, endA + 1), ...oldSuffix].join('\n');
  const newString = [...pre, ...b.slice(start, endB + 1), ...newSuffix].join('\n');
  return { oldString: limit(oldString, MAX_DIFF), newString: limit(newString, MAX_DIFF) };
}

function isIgnored(relative: string): boolean {
  const parts = relative.split('/');
  for (const part of parts.slice(0, -1)) {
    if (part.startsWith('.') || IGNORED_DIRS.has(part)) return true;
  }
  const name = parts[parts.length - 1];
  if (!name || name.startsWith('.') || IGNORED_NAMES.test(name) || IGNORED_SUFFIX.test(name)) return true;
  return !ALLOWED_EXT.has(path.extname(name).toLowerCase()) && !ALLOWED_NAMES.has(name);
}

function relativeName(root: string, filename: unknown): string {
  let name = String(filename || '').replace(/\\/g, '/');
  if (!name) return '';
  if (path.isAbsolute(name) || /^[A-Za-z]:\//.test(name)) {
    try {
      name = path.relative(root, name).split(path.sep).join('/');
    } catch {
      return '';
    }
  }
  name = name.replace(/^\.\//, '').replace(/^\/+/, '');
  if (!name || name.split('/').includes('..')) return '';
  return name;
}

function inspectFile(root: string, relative: string): void {
  if (root !== watchedRoot || !active) return;
  const full = path.join(root, ...relative.split('/'));
  let stat: fs.Stats;
  try {
    stat = fs.statSync(full);
  } catch {
    previous.delete(relative);
    return;
  }
  if (!stat.isFile()) return;
  if (stat.size > MAX_FILE) {
    previous.delete(relative);
    return;
  }
  let buffer: Buffer;
  try {
    buffer = fs.readFileSync(full);
  } catch {
    return;
  }
  if (buffer.includes(0)) {
    previous.delete(relative);
    return;
  }
  const content = buffer.toString('utf8');
  const before = previous.get(relative);
  if (before === content) return;

  if (before === undefined) {
    remember(relative, content);
    live.ingest({ type: 'file.change', path: relative, operation: 'write', content: limit(content, MAX_FILE), root });
    return;
  }
  const change = minimalChange(before, content);
  if (!change.oldString && !change.newString) {
    remember(relative, content);
    return;
  }
  remember(relative, content);
  live.ingest({
    type: 'file.change',
    path: relative,
    operation: 'edit',
    oldString: change.oldString,
    newString: change.newString,
    root,
  });
}

function remember(relative: string, content: string): void {
  previous.delete(relative);
  previous.set(relative, content);
  while (previous.size > MAX_SNAPSHOTS) {
    const oldest = previous.keys().next().value;
    if (oldest === undefined) break;
    previous.delete(oldest);
  }
}

function scheduleFile(root: string, filename: unknown): void {
  const relative = relativeName(root, filename);
  if (!relative || isIgnored(relative)) return;
  const timer = timers.get(relative);
  if (timer) clearTimeout(timer);
  timers.set(
    relative,
    setTimeout(() => {
      timers.delete(relative);
      try {
        inspectFile(root, relative);
      } catch {
        /* un archivo ilegible no debe detener la vigilancia */
      }
    }, DEBOUNCE_MS),
  );
}

function closeInternal(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  if (watcher) {
    try {
      watcher.close();
    } catch {
      /* ignore */
    }
  }
  watcher = null;
  watchedRoot = '';
  previous.clear();
}

export function start(): void {
  closeInternal();
  active = false;
  if (!config.watchEnabled || process.env.AIDLC_NO_LIVE_FS === '1') return;
  const root = path.resolve(config.projectRoot || '');
  if (!root) return;
  try {
    if (!fs.statSync(root).isDirectory()) return;
  } catch {
    return;
  }
  try {
    const current = fs.watch(root, { recursive: true, persistent: false }, (_event, filename) => {
      if (filename) scheduleFile(root, filename);
    });
    current.on('error', () => {
      if (watcher === current) closeInternal();
      active = false;
    });
    watcher = current;
    watchedRoot = root;
    active = true;
  } catch {
    console.warn('No se pudo vigilar el proyecto para cambios en disco.');
  }
}

export function stop(): void {
  active = false;
  closeInternal();
}

export function ensureStarted(): void {
  const root = path.resolve(config.projectRoot || '');
  if (!active || watchedRoot !== root) start();
}

export function restartIfActive(): void {
  if (active) start();
}
