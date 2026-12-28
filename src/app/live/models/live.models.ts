export type LiveOperation = 'write' | 'edit' | 'patch' | 'read' | 'command' | 'other';
export type LiveStepStatus = 'running' | 'done' | 'error' | 'info';
export type LiveTodoStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface LiveStep {
  readonly id: string;
  readonly callId: string;
  readonly sessionId: string;
  readonly agent: string;
  readonly kind: 'tool' | 'user' | 'system';
  readonly tool: string;
  readonly label: string;
  readonly status: LiveStepStatus;
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly durationMs?: number;
  readonly order: number;
  readonly path?: string;
  readonly operation?: LiveOperation;
  readonly content?: string;
  readonly oldString?: string;
  readonly newString?: string;
  readonly patch?: string;
  readonly command?: string;
  readonly title?: string;
  readonly summary?: string;
  readonly output?: string;
  readonly error?: string;
  readonly text?: string;
}

export interface LiveSession {
  readonly id: string;
  readonly agent: string;
  readonly active: boolean;
  readonly status: 'idle' | 'busy' | 'error';
  readonly startedAt: string;
  readonly lastActivityAt: string;
  readonly error?: string;
}

export interface LiveTodo {
  readonly content: string;
  readonly status: LiveTodoStatus;
  readonly priority?: string;
}

export interface LiveAssistant {
  readonly id: string;
  readonly sessionId: string;
  readonly messageId: string;
  readonly partId: string;
  readonly text: string;
  readonly streaming: boolean;
  readonly updatedAt: string;
}

export interface LiveFile {
  readonly path: string;
  readonly operation: LiveOperation;
  readonly status: LiveStepStatus;
  readonly stepId: string;
  readonly updatedAt: string;
  readonly count: number;
  readonly lines: number;
  readonly bytes: number;
}

export interface LiveState {
  readonly session: LiveSession;
  readonly todos: readonly LiveTodo[];
  readonly steps: readonly LiveStep[];
  readonly assistant: readonly LiveAssistant[];
  readonly files: readonly LiveFile[];
}

export type LiveStreamEvent =
  | { readonly type: 'snapshot'; readonly state: LiveState }
  | { readonly type: 'step'; readonly step: LiveStep }
  | { readonly type: 'assistant'; readonly assistant: LiveAssistant }
  | { readonly type: 'todos'; readonly todos: readonly LiveTodo[] }
  | { readonly type: 'session'; readonly session: LiveSession }
  | { readonly type: 'clear' }
  | { readonly type: 'connection'; readonly connected: boolean };

export const EMPTY_LIVE_STATE: LiveState = {
  session: { id: '', agent: '', active: false, status: 'idle', startedAt: '', lastActivityAt: '' },
  todos: [],
  steps: [],
  assistant: [],
  files: [],
};

export function applyLiveEvent(state: LiveState, event: LiveStreamEvent): LiveState {
  switch (event.type) {
    case 'snapshot':
      return event.state;
    case 'step': {
      const index = state.steps.findIndex((step) => step.id === event.step.id);
      if (index >= 0) {
        const steps = state.steps.slice();
        steps[index] = event.step;
        return { ...state, steps };
      }
      return { ...state, steps: [...state.steps, event.step] };
    }
    case 'assistant': {
      const index = state.assistant.findIndex((item) => item.id === event.assistant.id);
      if (index < 0) return { ...state, assistant: [...state.assistant, event.assistant].slice(-8) };
      const assistant = state.assistant.slice();
      assistant[index] = event.assistant;
      return { ...state, assistant };
    }
    case 'todos':
      return { ...state, todos: event.todos };
    case 'session':
      return { ...state, session: event.session };
    case 'clear':
      return EMPTY_LIVE_STATE;
    default:
      return state;
  }
}

export function isFileWrite(step: LiveStep): boolean {
  return !!step.path && (step.operation === 'write' || step.operation === 'edit' || step.operation === 'patch');
}

function sourceOf(step: LiveStep): string {
  if (step.operation === 'write') return step.content || '';
  if (step.operation === 'edit') return step.newString || '';
  if (step.operation === 'patch') return step.patch || '';
  return '';
}

function countLines(source: string): number {
  return source ? source.split('\n').length : 0;
}

export function filesFromSteps(steps: readonly LiveStep[]): LiveFile[] {
  const files = new Map<string, LiveFile>();
  for (let index = steps.length - 1; index >= 0; index--) {
    const step = steps[index];
    if (!isFileWrite(step) || !step.path) continue;
    const existing = files.get(step.path);
    if (existing) {
      files.set(step.path, { ...existing, count: existing.count + 1 });
      continue;
    }
    const source = sourceOf(step);
    files.set(step.path, {
      path: step.path,
      operation: step.operation!,
      status: step.status,
      stepId: step.id,
      updatedAt: step.finishedAt || step.startedAt,
      count: 1,
      lines: countLines(source),
      bytes: bytesOfText(source),
    });
  }
  return [...files.values()];
}

export function completedTodos(todos: readonly LiveTodo[]): number {
  return todos.filter((todo) => todo.status === 'completed').length;
}

export function basename(path: string): string {
  const parts = String(path || '').split('/');
  return parts[parts.length - 1] || path;
}

export function stepIcon(step: LiveStep): string {
  if (step.kind === 'user') return 'fa-solid fa-user';
  switch (step.tool) {
    case 'read':
      return 'fa-solid fa-book-open';
    case 'write':
      return 'fa-solid fa-file-pen';
    case 'edit':
      return 'fa-solid fa-pen';
    case 'apply_patch':
    case 'patch':
      return 'fa-solid fa-code';
    case 'bash':
    case 'shell':
      return 'fa-solid fa-terminal';
    case 'grep':
      return 'fa-solid fa-magnifying-glass';
    case 'glob':
    case 'list':
    case 'ls':
      return 'fa-solid fa-folder-tree';
    case 'task':
    case 'subagent':
      return 'fa-solid fa-diagram-project';
    case 'todowrite':
    case 'todo':
      return 'fa-solid fa-list-check';
    case 'webfetch':
    case 'websearch':
      return 'fa-solid fa-globe';
    case 'fs':
      return 'fa-solid fa-hard-drive';
    default:
      return 'fa-solid fa-screwdriver-wrench';
  }
}

function short(value: string, max: number): string {
  const text = String(value || '').trim();
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export function actionText(step: LiveStep): string {
  const file = step.path ? basename(step.path) || step.path : '';
  if (step.operation === 'write') return file ? `Escribiendo ${file}` : 'Escribiendo archivo';
  if (step.operation === 'edit') return file ? `Editando ${file}` : 'Editando archivo';
  if (step.operation === 'patch') return file ? `Aplicando parche en ${file}` : 'Aplicando parche';
  if (step.operation === 'command')
    return step.command ? `Ejecutando ${short(step.command, 60)}` : 'Ejecutando comando';
  if (step.operation === 'read') return file ? `Leyendo ${file}` : 'Leyendo archivo';
  if (step.kind === 'user') return 'Instrucción recibida';
  return step.summary ? `${step.label} · ${short(step.summary, 60)}` : step.label;
}

export interface CodeLine {
  readonly n: number;
  readonly text: string;
}

export interface CodeBlock {
  readonly lines: readonly CodeLine[];
  readonly truncated: boolean;
  readonly total: number;
}

export function numberedLines(source: string, limit = 600): CodeBlock {
  const all = (source || '').split('\n').map((line) => line.replace(/\r$/, ''));
  const lines = all.slice(0, limit).map((text, index) => ({ n: index + 1, text }));
  return { lines, truncated: all.length > limit, total: all.length };
}

export interface DiffLine {
  readonly kind: 'add' | 'del' | 'same';
  readonly text: string;
  readonly oldN?: number;
  readonly newN?: number;
}

export function editDiffLines(oldString = '', newString = ''): DiffLine[] {
  const left = (oldString || '').split('\n').map((line) => line.replace(/\r$/, ''));
  const right = (newString || '').split('\n').map((line) => line.replace(/\r$/, ''));
  const a = oldString ? left.slice(0, 400) : [];
  const b = newString ? right.slice(0, 400) : [];
  const out: DiffLine[] = [];
  if (a.length * b.length > 250000) {
    a.forEach((text, index) => out.push({ kind: 'del', text, oldN: index + 1 }));
    b.forEach((text, index) => out.push({ kind: 'add', text, newN: index + 1 }));
    return out;
  }
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  let oldN = 1;
  let newN = 1;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i], oldN: oldN++, newN: newN++ });
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      out.push({ kind: 'del', text: a[i], oldN: oldN++ });
      i++;
    } else {
      out.push({ kind: 'add', text: b[j], newN: newN++ });
      j++;
    }
  }
  while (i < a.length) {
    out.push({ kind: 'del', text: a[i], oldN: oldN++ });
    i++;
  }
  while (j < b.length) {
    out.push({ kind: 'add', text: b[j], newN: newN++ });
    j++;
  }
  return out;
}

export interface PatchLine {
  readonly kind: 'add' | 'del' | 'header' | 'context';
  readonly text: string;
}

export function patchLines(patch = ''): PatchLine[] {
  return (patch || '')
    .split('\n')
    .slice(0, 800)
    .map((raw) => {
      const line = raw.replace(/\r$/, '');
      if (
        line.startsWith('*** ') ||
        line.startsWith('@@') ||
        line.startsWith('diff ') ||
        line.startsWith('--- ') ||
        line.startsWith('+++ ')
      ) {
        return { kind: 'header', text: line };
      }
      if (line.startsWith('+')) return { kind: 'add', text: line };
      if (line.startsWith('-')) return { kind: 'del', text: line };
      return { kind: 'context', text: line };
    });
}

export type LiveDetailMode = 'write' | 'edit' | 'patch' | 'command' | 'text' | 'summary';

export interface LiveDetail {
  readonly step: LiveStep;
  readonly mode: LiveDetailMode;
  readonly badge: string;
  readonly lines?: CodeBlock;
  readonly before?: CodeBlock;
  readonly after?: CodeBlock;
  readonly patch?: readonly PatchLine[];
  readonly command?: string;
  readonly output?: string;
  readonly text?: string;
  readonly summary: readonly string[];
}

function badgeFor(step: LiveStep): string {
  const running = step.status === 'running';
  const failed = step.status === 'error';
  if (step.operation === 'write')
    return failed ? 'ARCHIVO CON ERROR' : running ? 'ESCRIBIENDO ARCHIVO' : 'ARCHIVO ESCRITO';
  if (step.operation === 'edit')
    return failed ? 'EDICIÓN CON ERROR' : running ? 'EDITANDO ARCHIVO' : 'EDICIÓN APLICADA';
  if (step.operation === 'patch') return failed ? 'PARCHE CON ERROR' : running ? 'APLICANDO PARCHE' : 'PARCHE APLICADO';
  if (step.operation === 'command') return failed ? 'COMANDO CON ERROR' : running ? 'EJECUTANDO' : 'COMANDO';
  if (step.kind === 'user') return 'INSTRUCCIÓN';
  return failed ? 'ERROR' : running ? 'EN CURSO' : 'PASO';
}

export function detailFor(step: LiveStep | null): LiveDetail | null {
  if (!step) return null;
  const badge = badgeFor(step);
  if (step.kind === 'user') {
    return { step, mode: 'text', badge, text: step.text || '', summary: [] };
  }
  if (step.operation === 'write') {
    return { step, mode: 'write', badge, lines: numberedLines(step.content || ''), summary: [] };
  }
  if (step.operation === 'edit') {
    const hasSnippets = step.oldString !== undefined || step.newString !== undefined;
    if (!hasSnippets)
      return { step, mode: 'summary', badge, summary: [step.label, ...(step.summary ? [step.summary] : [])] };
    return {
      step,
      mode: 'edit',
      badge,
      before: numberedLines(step.oldString || ''),
      after: numberedLines(step.newString || ''),
      summary: [],
    };
  }
  if (step.operation === 'patch') {
    return { step, mode: 'patch', badge, patch: patchLines(step.patch || ''), summary: [] };
  }
  if (step.operation === 'command') {
    return { step, mode: 'command', badge, command: step.command || '', output: step.output || '', summary: [] };
  }
  const summary: string[] = [];
  if (step.path) summary.push(step.path);
  if (step.summary) summary.push(step.summary);
  if (step.title && step.title !== step.path) summary.push(step.title);
  return { step, mode: 'summary', badge, summary, output: step.output };
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`;
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)} min ${total % 60} s`;
}

export function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function bytesOfText(value: string): number {
  if (!value) return 0;
  try {
    return new TextEncoder().encode(value).length;
  } catch {
    return value.length;
  }
}

export function stepStats(step: LiveStep): { lines: number; bytes: number } {
  const source = sourceOf(step);
  return { lines: countLines(source), bytes: bytesOfText(source) };
}
