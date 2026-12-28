'use strict';
export {};
// Monitor en vivo de la actividad de la IA: recibe eventos de un agente
// (pasos, archivos, texto y plan) y los difunde por SSE a la vista "IA en vivo".
// Estado en memoria con tope de pasos; sin dependencias de disco.
import type { ServerResponse } from 'node:http';

const path = require('node:path');
const { config } = require('../infra/config');

const MAX_STEPS = 300;
const MAX_ASSISTANT = 8;
const MAX_CONTENT = 320_000;
const MAX_SNIPPET = 120_000;
const MAX_PATCH = 200_000;
const MAX_COMMAND = 8_000;
const MAX_OUTPUT = 24_000;
const MAX_ASSISTANT_TEXT = 200_000;
const MAX_USER_TEXT = 8_000;

export type LiveOperation = 'write' | 'edit' | 'patch' | 'read' | 'command' | 'other';
export type LiveStepStatus = 'running' | 'done' | 'error' | 'info';
export type LiveTodoStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface LiveStep {
  id: string;
  callId: string;
  sessionId: string;
  agent: string;
  kind: 'tool' | 'user' | 'system';
  tool: string;
  label: string;
  status: LiveStepStatus;
  startedAt: string;
  finishedAt?: string;
  durationMs?: number;
  order: number;
  path?: string;
  operation?: LiveOperation;
  content?: string;
  oldString?: string;
  newString?: string;
  patch?: string;
  command?: string;
  title?: string;
  summary?: string;
  output?: string;
  error?: string;
  text?: string;
}

export interface LiveSession {
  id: string;
  agent: string;
  active: boolean;
  status: 'idle' | 'busy' | 'error';
  startedAt: string;
  lastActivityAt: string;
  error?: string;
}

export interface LiveTodo {
  content: string;
  status: LiveTodoStatus;
  priority: string;
}

export interface LiveAssistant {
  id: string;
  sessionId: string;
  messageId: string;
  partId: string;
  text: string;
  streaming: boolean;
  updatedAt: string;
}

export interface LiveFile {
  path: string;
  operation: LiveOperation;
  status: LiveStepStatus;
  stepId: string;
  updatedAt: string;
  count: number;
  lines: number;
  bytes: number;
}

const TOOL_LABELS: Record<string, string> = {
  read: 'Leer archivo',
  write: 'Escribir archivo',
  edit: 'Editar archivo',
  apply_patch: 'Aplicar parche',
  patch: 'Aplicar parche',
  multiedit: 'Editar varios archivos',
  bash: 'Ejecutar comando',
  shell: 'Ejecutar comando',
  grep: 'Buscar en archivos',
  glob: 'Buscar archivos',
  list: 'Listar carpeta',
  ls: 'Listar carpeta',
  task: 'Delegar a subagente',
  subagent: 'Delegar a subagente',
  webfetch: 'Consultar la web',
  websearch: 'Buscar en la web',
  todowrite: 'Actualizar plan',
  todo: 'Actualizar plan',
  question: 'Preguntar al usuario',
  fs: 'Cambio en disco',
};

let session: LiveSession = emptySession();
let todos: LiveTodo[] = [];
let steps: LiveStep[] = [];
let assistant: LiveAssistant[] = [];
let order = 0;
let sessionError = '';
let eventRoot = '';
let sessionStatus = new Map<string, 'busy' | 'idle'>();
let activeKey = '';
const subscribers = new Map<string, Set<ServerResponse>>();
const demoTimers = new Map<string, ReturnType<typeof setTimeout>[]>();

interface ProjectSnapshot {
  session: LiveSession;
  todos: LiveTodo[];
  steps: LiveStep[];
  assistant: LiveAssistant[];
  order: number;
  sessionError: string;
  sessionStatus: Map<string, 'busy' | 'idle'>;
}

const projects = new Map<string, ProjectSnapshot>();

function emptySession(): LiveSession {
  return { id: '', agent: '', active: false, status: 'idle', startedAt: '', lastActivityAt: '' };
}

function projectKey(root?: unknown): string {
  const raw = typeof root === 'string' && root.trim() ? root.trim() : config.projectRoot;
  try {
    return path.resolve(raw);
  } catch {
    return String(raw || '');
  }
}

function resetGlobals(): void {
  session = emptySession();
  todos = [];
  steps = [];
  assistant = [];
  order = 0;
  sessionError = '';
  sessionStatus = new Map();
  eventRoot = '';
}

// Aísla la actividad en vivo por proyecto: cada raíz de proyecto tiene su
// propio estado y sus propios suscriptores SSE.
function withProject<T>(key: string, action: () => T): T {
  const saved = projects.get(key);
  if (saved) {
    session = saved.session;
    todos = saved.todos;
    steps = saved.steps;
    assistant = saved.assistant;
    order = saved.order;
    sessionError = saved.sessionError;
    sessionStatus = saved.sessionStatus;
  } else {
    resetGlobals();
  }
  activeKey = key;
  try {
    return action();
  } finally {
    projects.set(key, { session, todos, steps, assistant, order, sessionError, sessionStatus });
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function toolLabel(tool: string): string {
  return TOOL_LABELS[tool] || `Herramienta: ${tool || 'desconocida'}`;
}

function limit(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) + '\n… [truncado]' : value;
}

function textOf(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string') return value;
  }
  return undefined;
}

function cap(value: string | undefined, max: number): string | undefined {
  return typeof value === 'string' ? limit(value, max) : undefined;
}

function normalizePath(value: string): string {
  const raw = String(value || '')
    .replace(/\\/g, '/')
    .trim();
  if (!raw) return '';
  // Primero el proyecto activo del visor; si la ruta pertenece a otro proyecto
  // (p. ej. el agente trabaja en otra carpeta), se usa la raíz que informa el evento.
  for (const candidate of [config.projectRoot, eventRoot]) {
    if (!candidate) continue;
    try {
      const root = path.resolve(candidate);
      const abs = path.resolve(root, raw);
      const rel = path.relative(root, abs);
      if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
    } catch {
      /* raíz no resoluble: se prueba la siguiente */
    }
  }
  return raw;
}

function patchTargets(patch: string): Array<{ kind: string; path: string }> {
  const targets: Array<{ kind: string; path: string }> = [];
  for (const match of patch.matchAll(/^\*\*\* (Add|Update|Delete) File: (.+)$/gm)) {
    targets.push({ kind: match[1], path: match[2].trim() });
  }
  return targets;
}

function fileOperation(
  tool: string,
  args: Record<string, unknown>,
): {
  path: string;
  operation: LiveOperation;
  content?: string;
  oldString?: string;
  newString?: string;
  patch?: string;
} | null {
  if (tool === 'write') {
    const target = normalizePath(textOf(args.filePath, args.file_path, args.path, args.file) || '');
    const content = cap(textOf(args.content, args.file_content, args.text), MAX_CONTENT);
    return { path: target, operation: 'write', ...(content !== undefined ? { content } : {}) };
  }
  if (tool === 'edit') {
    const target = normalizePath(textOf(args.filePath, args.file_path, args.path, args.file) || '');
    const oldString = cap(textOf(args.oldString, args.old_string), MAX_SNIPPET);
    const newString = cap(textOf(args.newString, args.new_string), MAX_SNIPPET);
    return {
      path: target,
      operation: 'edit',
      ...(oldString !== undefined ? { oldString } : {}),
      ...(newString !== undefined ? { newString } : {}),
    };
  }
  if (tool === 'apply_patch' || tool === 'patch') {
    const patch = cap(textOf(args.patchText, args.patch, args.input, args.command, args.text), MAX_PATCH);
    const targets = patch ? patchTargets(patch) : [];
    const explicit = textOf(args.filePath, args.file_path, args.path);
    const target =
      targets.length > 1
        ? targets.map((entry) => normalizePath(entry.path)).join(', ')
        : normalizePath(explicit || targets[0]?.path || '');
    return { path: target, operation: 'patch', ...(patch !== undefined ? { patch } : {}) };
  }
  return null;
}

function summarizeArgs(tool: string, args: Record<string, unknown>): string | undefined {
  if (tool === 'grep') {
    const pattern = textOf(args.pattern);
    const where = textOf(args.path, args.include);
    const parts: string[] = [];
    if (pattern) parts.push(`patrón "${limit(pattern, 80)}"`);
    if (where) parts.push(`en ${limit(where, 120)}`);
    return parts.join(' ') || undefined;
  }
  if (tool === 'glob') return cap(textOf(args.pattern), 160);
  if (tool === 'task' || tool === 'subagent') {
    const who = textOf(args.subagent_type, args.agent);
    const what = textOf(args.description);
    return (
      [who, what]
        .filter(Boolean)
        .map((part) => limit(String(part), 120))
        .join(' · ') || undefined
    );
  }
  if (tool === 'webfetch') return cap(textOf(args.url), 200);
  if (tool === 'websearch') return cap(textOf(args.query), 200);
  if (tool === 'todowrite' || tool === 'todo') {
    return Array.isArray(args.todos) ? `${args.todos.length} tareas en el plan` : undefined;
  }
  if (tool === 'question') return cap(textOf(args.question, args.prompt), 200);
  const preview: Record<string, unknown> = {};
  for (const key of Object.keys(args).slice(0, 4)) {
    const value = args[key];
    if (typeof value === 'string') preview[key] = limit(value, 80);
    else if (typeof value === 'number' || typeof value === 'boolean') preview[key] = value;
  }
  const json = JSON.stringify(preview);
  return json === '{}' ? undefined : limit(json, 200);
}

function applyArgs(step: LiveStep, tool: string, rawArgs: unknown): void {
  const args = rawArgs && typeof rawArgs === 'object' ? (rawArgs as Record<string, unknown>) : {};
  const file = fileOperation(tool, args);
  if (file) {
    if (file.path) step.path = file.path;
    step.operation = file.operation;
    if (file.content !== undefined) step.content = file.content;
    if (file.oldString !== undefined) step.oldString = file.oldString;
    if (file.newString !== undefined) step.newString = file.newString;
    if (file.patch !== undefined) step.patch = file.patch;
    return;
  }
  if (tool === 'read' || tool === 'list' || tool === 'ls') {
    const target = textOf(args.filePath, args.file_path, args.path, args.file);
    if (target) {
      step.path = normalizePath(target);
      step.operation = 'read';
    }
    return;
  }
  if (tool === 'bash' || tool === 'shell') {
    const command = textOf(args.command);
    if (command !== undefined) {
      step.command = limit(command, MAX_COMMAND);
      step.operation = 'command';
    }
    return;
  }
  const summary = summarizeArgs(tool, args);
  if (summary) step.summary = summary;
}

function unescapeFragment(fragment: string): string {
  try {
    return JSON.parse(`"${fragment}"`);
  } catch {
    return fragment
      .replace(/\\u([0-9a-fA-F]{4})/g, (_match, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
}

// Extrae los argumentos visibles de un `state.raw` todavía incompleto (streaming).
function parsePartialArgs(raw: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const pathMatch = raw.match(/"(?:filePath|file_path|path)"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (pathMatch) result.filePath = unescapeFragment(pathMatch[1]);
  const contentMatch = raw.match(/"content"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if (contentMatch) result.content = unescapeFragment(contentMatch[1]);
  const oldMatch = raw.match(/"old_?[Ss]tring"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if (oldMatch) result.oldString = unescapeFragment(oldMatch[1]);
  const newMatch = raw.match(/"new_?[Ss]tring"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if (newMatch) result.newString = unescapeFragment(newMatch[1]);
  const patchMatch = raw.match(/"(?:patchText|patch)"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if (patchMatch) result.patchText = unescapeFragment(patchMatch[1]);
  return result;
}

function mergeArgs(partial: Record<string, unknown>, input: unknown): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...partial };
  if (input && typeof input === 'object') {
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value === '' && typeof merged[key] === 'string' && merged[key] !== '') continue;
      merged[key] = value;
    }
  }
  return merged;
}

function pushStep(step: LiveStep): void {
  steps.push(step);
  if (steps.length > MAX_STEPS) steps.splice(0, steps.length - MAX_STEPS);
}

function findStep(id: string): LiveStep | undefined {
  return steps.find((step) => step.id === id);
}

function ensureToolStep(ev: Record<string, unknown>): LiveStep {
  const callId = String(ev.callId || '');
  const id = callId || `tool-${order + 1}`;
  let step = findStep(id);
  if (!step) {
    const sequence = ++order;
    step = {
      id,
      callId,
      sessionId: String(ev.sessionId || ''),
      agent: String(ev.agent || ''),
      kind: 'tool',
      tool: String(ev.tool || ''),
      label: toolLabel(String(ev.tool || '')),
      status: 'running',
      startedAt: nowIso(),
      order: sequence,
    };
    pushStep(step);
  }
  if (ev.sessionId) step.sessionId = String(ev.sessionId);
  if (ev.agent) step.agent = String(ev.agent);
  if (ev.tool) {
    step.tool = String(ev.tool);
    step.label = toolLabel(step.tool);
  }
  return step;
}

function refreshSession(): void {
  const active = [...sessionStatus.values()].some((status) => status === 'busy');
  if (active) {
    if (!session.active) session.startedAt = nowIso();
    session.status = 'busy';
    delete session.error;
  } else if (sessionError) {
    session.status = 'error';
    session.error = sessionError;
  } else {
    session.status = 'idle';
    delete session.error;
  }
  session.active = active;
}

function broadcastSession(): void {
  broadcast({ type: 'session', session: { ...session } });
}

function touchBusy(sessionId: string, agent?: string): void {
  const id = String(sessionId || '');
  if (id) {
    sessionStatus.set(id, 'busy');
    session.id = id;
  }
  if (agent) session.agent = String(agent);
  session.lastActivityAt = nowIso();
  refreshSession();
  broadcastSession();
}

function onUser(ev: Record<string, unknown>): void {
  const text = cap(textOf(ev.text)?.trim(), MAX_USER_TEXT) || '';
  if (!text) return;
  const sessionId = String(ev.sessionId || '');
  const agent = String(ev.agent || '');
  if (sessionId) {
    sessionStatus.set(sessionId, 'busy');
    session.id = sessionId;
  }
  if (agent) session.agent = agent;
  session.lastActivityAt = nowIso();
  const sequence = ++order;
  const step: LiveStep = {
    id: `user-${sequence}`,
    callId: '',
    sessionId,
    agent,
    kind: 'user',
    tool: 'user',
    label: 'Instrucción del usuario',
    status: 'info',
    startedAt: nowIso(),
    order: sequence,
    text,
  };
  pushStep(step);
  broadcast({ type: 'step', step });
  refreshSession();
  broadcastSession();
}

function onToolBefore(ev: Record<string, unknown>): void {
  const step = ensureToolStep(ev);
  applyArgs(step, step.tool, ev.args);
  step.status = 'running';
  step.finishedAt = undefined;
  step.durationMs = undefined;
  step.error = undefined;
  touchBusy(step.sessionId, textOf(ev.agent));
  broadcast({ type: 'step', step });
}

function finishStep(
  step: LiveStep,
  info: { status: LiveStepStatus; output?: string; title?: string; error?: string },
): void {
  const finishedAt = nowIso();
  step.status = info.status;
  step.finishedAt = finishedAt;
  const start = Date.parse(step.startedAt);
  const end = Date.parse(finishedAt);
  if (Number.isFinite(start) && Number.isFinite(end)) step.durationMs = Math.max(0, end - start);
  if (info.output !== undefined) step.output = limit(info.output, MAX_OUTPUT);
  if (info.title) step.title = cap(info.title, 300);
  if (info.error !== undefined) step.error = cap(info.error, 2000);
  session.lastActivityAt = finishedAt;
  broadcast({ type: 'step', step });
}

function onToolPart(ev: Record<string, unknown>): void {
  const state = ev.state && typeof ev.state === 'object' ? (ev.state as Record<string, unknown>) : {};
  const raw = typeof state.raw === 'string' ? state.raw : '';
  const args = mergeArgs(raw ? parsePartialArgs(raw) : {}, state.input);
  const step = ensureToolStep(ev);
  applyArgs(step, step.tool, args);
  const status = String(state.status || '');
  if (status === 'completed') {
    finishStep(step, { status: 'done', output: textOf(state.output), title: textOf(state.title) });
    return;
  }
  if (status === 'error') {
    finishStep(step, {
      status: 'error',
      error: textOf(state.error) || 'La herramienta terminó con error',
      output: textOf(state.output),
    });
    return;
  }
  step.status = 'running';
  touchBusy(step.sessionId, textOf(ev.agent));
  broadcast({ type: 'step', step });
}

function onToolAfter(ev: Record<string, unknown>): void {
  const step = ensureToolStep(ev);
  if (ev.args) applyArgs(step, step.tool, ev.args);
  const failed = ev.status === 'error' || !!ev.error;
  finishStep(step, {
    status: failed ? 'error' : 'done',
    output: textOf(ev.output),
    title: textOf(ev.title),
    error: textOf(ev.error),
  });
}

function onAssistant(ev: Record<string, unknown>): void {
  const messageId = String(ev.messageId || '');
  const partId = String(ev.partId || '');
  const id = messageId || partId ? `${messageId}:${partId}` : `assistant-${order + 1}`;
  const incomingText = typeof ev.text === 'string' ? ev.text : undefined;
  const incomingDelta = typeof ev.delta === 'string' ? ev.delta : undefined;
  let item = assistant.find((entry) => entry.id === id);
  if (!item) {
    if (!incomingText && !incomingDelta) return;
    item = {
      id,
      sessionId: String(ev.sessionId || ''),
      messageId,
      partId,
      text: '',
      streaming: ev.done !== true,
      updatedAt: nowIso(),
    };
    assistant.push(item);
    if (assistant.length > MAX_ASSISTANT) assistant.splice(0, assistant.length - MAX_ASSISTANT);
  }
  if (incomingText !== undefined && (incomingText.length > 0 || incomingDelta === undefined)) {
    item.text = limit(incomingText, MAX_ASSISTANT_TEXT);
  } else if (incomingDelta !== undefined) {
    item.text = limit(item.text + incomingDelta, MAX_ASSISTANT_TEXT);
  }
  if (ev.sessionId && !item.sessionId) item.sessionId = String(ev.sessionId);
  item.streaming = ev.done === true ? false : true;
  item.updatedAt = nowIso();
  touchBusy(item.sessionId, '');
  broadcast({ type: 'assistant', assistant: item });
}

function normalizeTodoStatus(value: unknown): LiveTodoStatus {
  return value === 'completed' || value === 'in_progress' || value === 'cancelled' ? value : 'pending';
}

function onTodo(ev: Record<string, unknown>): void {
  const list = Array.isArray(ev.todos) ? ev.todos : [];
  todos = list.slice(0, 60).map((raw) => {
    const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    return {
      content: limit(String(item.content == null ? '' : item.content), 400),
      status: normalizeTodoStatus(item.status),
      priority: item.priority ? String(item.priority) : '',
    };
  });
  session.lastActivityAt = nowIso();
  broadcast({ type: 'todos', todos });
}

function onSession(ev: Record<string, unknown>): void {
  const id = String(ev.sessionId || '');
  const status = String(ev.status || '');
  if (id) session.id = id;
  if (status === 'error') {
    sessionError = cap(textOf(ev.error), 400) || 'Error de la sesión';
    if (id) sessionStatus.set(id, 'idle');
  } else if (status === 'idle') {
    sessionError = '';
    if (id) sessionStatus.set(id, 'idle');
    const anyBusy = [...sessionStatus.values()].some((value) => value === 'busy');
    for (const step of steps) {
      if (step.status !== 'running') continue;
      if (anyBusy && step.sessionId !== id) continue;
      step.status = 'done';
      step.finishedAt = nowIso();
      const start = Date.parse(step.startedAt);
      const end = Date.parse(step.finishedAt);
      if (Number.isFinite(start) && Number.isFinite(end)) step.durationMs = Math.max(0, end - start);
      broadcast({ type: 'step', step });
    }
    for (const item of assistant) {
      if (!item.streaming) continue;
      if (anyBusy && id && item.sessionId && item.sessionId !== id) continue;
      item.streaming = false;
      item.updatedAt = nowIso();
      broadcast({ type: 'assistant', assistant: item });
    }
  } else {
    sessionError = '';
    if (id) sessionStatus.set(id, 'busy');
  }
  session.lastActivityAt = nowIso();
  refreshSession();
  broadcastSession();
}

// ¿Un paso de escritura del agente (no de disco) muy reciente sobre esta ruta?
// Evita duplicar en la línea de tiempo el mismo cambio que además detecta el
// observador del sistema de archivos.
function recentAgentWrite(target: string): boolean {
  const now = Date.now();
  for (let index = steps.length - 1; index >= 0 && index >= steps.length - 40; index--) {
    const step = steps[index];
    if (step.path !== target || step.kind !== 'tool') continue;
    if (step.operation !== 'write' && step.operation !== 'edit' && step.operation !== 'patch') continue;
    if (step.agent === 'fs') continue;
    const at = Date.parse(step.finishedAt || step.startedAt);
    if (Number.isFinite(at) && now - at < 5000) return true;
  }
  return false;
}

// Cambio detectado por el observador genérico de disco (cualquier IA/CLI/editor).
function onFileChange(ev: Record<string, unknown>): void {
  const target = normalizePath(textOf(ev.path, ev.filePath, ev.file) || '');
  if (!target) return;
  if (recentAgentWrite(target)) return;
  const operation = ev.operation === 'write' ? 'write' : 'edit';
  const content = cap(textOf(ev.content), MAX_CONTENT);
  const oldString = cap(textOf(ev.oldString, ev.old_string), MAX_SNIPPET);
  const newString = cap(textOf(ev.newString, ev.new_string, ev.content), MAX_SNIPPET);
  if (operation === 'write' && content === undefined) return;
  if (operation === 'edit' && oldString === undefined && newString === undefined) return;
  const at = nowIso();
  const sequence = ++order;
  const step: LiveStep = {
    id: `fs-${sequence}`,
    callId: '',
    sessionId: session.id,
    agent: 'fs',
    kind: 'tool',
    tool: 'fs',
    label: operation === 'write' ? 'Archivo escrito en disco' : 'Archivo editado en disco',
    status: 'done',
    startedAt: at,
    finishedAt: at,
    durationMs: 0,
    order: sequence,
    path: target,
    operation,
    ...(operation === 'write' ? { content } : { oldString, newString }),
  };
  pushStep(step);
  session.lastActivityAt = at;
  broadcast({ type: 'step', step });
}

function dispatch(ev: Record<string, unknown>): void {
  switch (String(ev.type || '')) {
    case 'user':
      return onUser(ev);
    case 'assistant':
      return onAssistant(ev);
    case 'tool.before':
      return onToolBefore(ev);
    case 'tool.part':
      return onToolPart(ev);
    case 'tool.after':
      return onToolAfter(ev);
    case 'todo':
      return onTodo(ev);
    case 'session':
      return onSession(ev);
    case 'file.change':
      return onFileChange(ev);
    case 'clear':
      resetState(true);
      return;
    default:
      return;
  }
}

export function ingest(input: unknown): number {
  const list = Array.isArray(input) ? input : input && typeof input === 'object' ? [input] : [];
  let accepted = 0;
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const event = raw as Record<string, unknown>;
    const key = projectKey(event.root);
    try {
      withProject(key, () => {
        eventRoot = typeof event.root === 'string' ? event.root : '';
        dispatch(event);
      });
      accepted++;
    } catch (failure) {
      console.warn('[live] evento ignorado:', String((failure && failure.message) || failure));
    }
  }
  return accepted;
}

function sourceOf(step: LiveStep): string {
  if (step.operation === 'write') return step.content || '';
  if (step.operation === 'edit') return step.newString || '';
  if (step.operation === 'patch') return step.patch || '';
  return '';
}

function countLines(text: string): number {
  return text ? text.split('\n').length : 0;
}

function filesSummary(): LiveFile[] {
  const map = new Map<string, LiveFile>();
  for (let index = steps.length - 1; index >= 0; index--) {
    const step = steps[index];
    if (!step.path || (step.operation !== 'write' && step.operation !== 'edit' && step.operation !== 'patch')) continue;
    const existing = map.get(step.path);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const source = sourceOf(step);
    map.set(step.path, {
      path: step.path,
      operation: step.operation,
      status: step.status,
      stepId: step.id,
      updatedAt: step.finishedAt || step.startedAt,
      count: 1,
      lines: countLines(source),
      bytes: Buffer.byteLength(source, 'utf8'),
    });
  }
  return [...map.values()];
}

export function snapshot(project?: string) {
  return withProject(projectKey(project), () => ({
    session: { ...session },
    todos: todos.map((todo) => ({ ...todo })),
    steps: steps.map((step) => ({ ...step })),
    assistant: assistant.map((item) => ({ ...item })),
    files: filesSummary(),
  }));
}

function broadcast(payload: object): void {
  const set = subscribers.get(activeKey);
  if (!set || !set.size) return;
  let data: string;
  try {
    data = `data: ${JSON.stringify(payload)}\n\n`;
  } catch {
    return;
  }
  for (const res of set) {
    try {
      res.write(data);
    } catch {
      set.delete(res);
    }
  }
}

export function subscribe(res: ServerResponse, project?: string): void {
  const key = projectKey(project);
  const initial = snapshot(key);
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 3000\n\n');
  res.write(`data: ${JSON.stringify({ type: 'snapshot', state: initial })}\n\n`);
  let set = subscribers.get(key);
  if (!set) {
    set = new Set();
    subscribers.set(key, set);
  }
  set.add(res);
  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      /* cliente desconectado */
    }
  }, 25000);
  const cleanup = () => {
    clearInterval(heartbeat);
    const current = subscribers.get(key);
    if (!current) return;
    current.delete(res);
    if (!current.size) subscribers.delete(key);
  };
  res.on('close', cleanup);
  res.on('error', cleanup);
}

function clearDemoTimers(key: string): void {
  const timers = demoTimers.get(key);
  if (!timers) return;
  for (const timer of timers) clearTimeout(timer);
  demoTimers.delete(key);
}

function resetState(notify: boolean): void {
  clearDemoTimers(activeKey);
  resetGlobals();
  if (notify) broadcast({ type: 'clear' });
}

export function clear(project?: string): void {
  withProject(projectKey(project), () => resetState(true));
}

export function reset(): void {
  for (const key of [...demoTimers.keys()]) clearDemoTimers(key);
  projects.clear();
  resetGlobals();
  activeKey = '';
}

function scheduleDemoAt(key: string, delay: number, action: () => void): void {
  const timer = setTimeout(() => {
    try {
      action();
    } catch {
      /* la demo no debe tumbar el servidor */
    }
  }, delay);
  const timers = demoTimers.get(key) ?? [];
  timers.push(timer);
  demoTimers.set(key, timers);
}

// Secuencia guionizada para presentar el prototipo sin un agente activo.
// Usa rutas neutras de ejemplo (`demo/...`) dentro del proyecto activo: nunca
// muestra archivos de otro workspace.
export function startDemo(): boolean {
  const key = projectKey(undefined);
  withProject(key, () => resetState(true));
  function scheduleDemo(delay: number, action: () => void): void {
    scheduleDemoAt(key, delay, action);
  }
  const sessionId = 'demo-session';
  const agent = 'demo';
  const demoTarget = 'demo/ejemplo.ts';
  const demoFile = [
    '// Archivo de ejemplo de la demostración de IA en vivo.',
    'export function saludar(nombre: string): string {',
    '  return `Hola, ${nombre}`;',
    '}',
    '',
    'export const version = 1;',
  ].join('\n');
  const editTarget = 'demo/config.ts';
  const oldSnippet = ['export const tema = "claro";', 'export const idioma = "es";'].join('\n');
  const newSnippet = [
    'export const tema = "oscuro";',
    'export const idioma = "es";',
    'export const depuracion = false;',
  ].join('\n');
  const todo = (done: number, active: number) => [
    {
      content: 'Revisar la configuración del proyecto',
      status: done > 0 ? 'completed' : 'in_progress',
      priority: 'high',
    },
    {
      content: 'Crear el archivo de ejemplo',
      status: done > 1 ? 'completed' : active === 1 ? 'in_progress' : 'pending',
      priority: 'high',
    },
    {
      content: 'Ajustar la configuración y verificar',
      status: done > 2 ? 'completed' : active === 2 ? 'in_progress' : 'pending',
      priority: 'medium',
    },
  ];

  const start = Date.now();
  scheduleDemo(80, () =>
    ingest({
      type: 'user',
      sessionId,
      agent,
      text: 'Crea un archivo de ejemplo y ajusta la configuración del proyecto.',
    }),
  );
  scheduleDemo(180, () => ingest({ type: 'session', sessionId, agent, status: 'busy' }));

  const intro = 'Voy a revisar la configuración del proyecto, crear un archivo de ejemplo y verificar el resultado.';
  scheduleDemo(280, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-intro', partId: 'p-intro', text: intro.slice(0, 24) }),
  );
  scheduleDemo(400, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-intro', partId: 'p-intro', text: intro.slice(0, 52) }),
  );
  scheduleDemo(540, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-intro', partId: 'p-intro', text: intro.slice(0, 78) }),
  );
  scheduleDemo(680, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-intro', partId: 'p-intro', text: intro, done: true }),
  );

  scheduleDemo(760, () => ingest({ type: 'todo', sessionId, todos: todo(0, 0) }));

  scheduleDemo(920, () =>
    ingest({
      type: 'tool.before',
      sessionId,
      callId: 'demo-read',
      tool: 'read',
      agent,
      args: { filePath: editTarget },
    }),
  );
  scheduleDemo(1220, () =>
    ingest({
      type: 'tool.after',
      sessionId,
      callId: 'demo-read',
      tool: 'read',
      args: { filePath: editTarget },
      title: editTarget,
      output: 'export const tema = "claro";\nexport const idioma = "es";',
    }),
  );

  scheduleDemo(1320, () =>
    ingest({
      type: 'tool.before',
      sessionId,
      callId: 'demo-grep',
      tool: 'grep',
      agent,
      args: { pattern: 'tema', path: 'demo' },
    }),
  );
  scheduleDemo(1580, () =>
    ingest({
      type: 'tool.after',
      sessionId,
      callId: 'demo-grep',
      tool: 'grep',
      args: {},
      output: 'demo/config.ts:1: export const tema = "claro";',
    }),
  );
  scheduleDemo(1660, () => ingest({ type: 'todo', sessionId, todos: todo(1, 1) }));

  const chunks = 26;
  for (let index = 1; index <= chunks; index++) {
    const partial = demoFile.slice(0, Math.round((demoFile.length * index) / chunks));
    const delay = 1780 + index * 78;
    scheduleDemo(delay, () =>
      ingest({
        type: 'tool.part',
        sessionId,
        callId: 'demo-write',
        tool: 'write',
        agent,
        state: { status: 'pending', input: {}, raw: JSON.stringify({ filePath: demoTarget, content: partial }) },
      }),
    );
  }
  const writeAt = 1780 + (chunks + 1) * 78;
  scheduleDemo(writeAt, () =>
    ingest({
      type: 'tool.before',
      sessionId,
      callId: 'demo-write',
      tool: 'write',
      agent,
      args: { filePath: demoTarget, content: demoFile },
    }),
  );
  scheduleDemo(writeAt + 260, () =>
    ingest({
      type: 'tool.after',
      sessionId,
      callId: 'demo-write',
      tool: 'write',
      args: { filePath: demoTarget, content: demoFile },
      title: demoTarget,
      output: 'Archivo escrito correctamente.',
    }),
  );
  scheduleDemo(writeAt + 340, () => ingest({ type: 'todo', sessionId, todos: todo(2, 2) }));

  const editAt = writeAt + 480;
  const newChunks = 5;
  for (let index = 1; index <= newChunks; index++) {
    const partial = newSnippet.slice(0, Math.round((newSnippet.length * index) / newChunks));
    scheduleDemo(editAt + index * 80, () =>
      ingest({
        type: 'tool.part',
        sessionId,
        callId: 'demo-edit',
        tool: 'edit',
        agent,
        state: {
          status: 'pending',
          input: {},
          raw: JSON.stringify({ filePath: editTarget, oldString: oldSnippet, newString: partial }),
        },
      }),
    );
  }
  const editBefore = editAt + (newChunks + 2) * 80;
  scheduleDemo(editBefore, () =>
    ingest({
      type: 'tool.before',
      sessionId,
      callId: 'demo-edit',
      tool: 'edit',
      agent,
      args: { filePath: editTarget, oldString: oldSnippet, newString: newSnippet },
    }),
  );
  scheduleDemo(editBefore + 240, () =>
    ingest({ type: 'tool.after', sessionId, callId: 'demo-edit', tool: 'edit', args: {}, output: 'Edición aplicada.' }),
  );

  const bashAt = editBefore + 420;
  scheduleDemo(bashAt, () =>
    ingest({
      type: 'tool.before',
      sessionId,
      callId: 'demo-bash',
      tool: 'bash',
      agent,
      args: { command: 'npm run build' },
    }),
  );
  scheduleDemo(bashAt + 760, () =>
    ingest({
      type: 'tool.after',
      sessionId,
      callId: 'demo-bash',
      tool: 'bash',
      args: {},
      output: 'Compilación sin errores.\n',
    }),
  );
  scheduleDemo(bashAt + 900, () => ingest({ type: 'todo', sessionId, todos: todo(3, 0) }));

  const finalText = 'Listo. Creé el archivo de ejemplo y actualicé la configuración del proyecto.';
  const finalStart = bashAt + 1020;
  scheduleDemo(finalStart, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-final', partId: 'p-final', text: finalText.slice(0, 36) }),
  );
  scheduleDemo(finalStart + 180, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-final', partId: 'p-final', text: finalText.slice(0, 72) }),
  );
  scheduleDemo(finalStart + 380, () =>
    ingest({ type: 'assistant', sessionId, messageId: 'm-final', partId: 'p-final', text: finalText, done: true }),
  );
  scheduleDemo(finalStart + 620, () => ingest({ type: 'session', sessionId, status: 'idle' }));
  console.log(`[live] demo iniciada a las ${new Date(start).toLocaleTimeString()}`);
  return true;
}
