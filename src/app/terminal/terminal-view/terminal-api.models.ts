export interface TerminalSessionInfo {
  readonly available: boolean;
  readonly running: boolean;
  readonly cwd: string;
  readonly pid: number | null;
  readonly cols: number;
  readonly rows: number;
  readonly startedAt: string | null;
  readonly command: string;
  readonly exitCode: number | null;
  readonly error: string | null;
  readonly ptyError: string | null;
}

export interface TerminalFile {
  readonly path: string;
  readonly name: string;
}

export interface SystemMetricSample {
  readonly cpuPct: number | null;
  readonly ramPct: number | null;
  readonly collectedAt: string;
  readonly available: boolean;
}

export interface AidlcContext {
  readonly intent: string | null;
  readonly phase: string | null;
  readonly stage: string | null;
  readonly status: string | null;
  readonly contextState: 'ok' | 'no-intent' | 'unreadable';
}

export interface GatePending {
  readonly id: string;
  readonly stage: string;
  readonly artifactPath: string | null;
  readonly artifactExists: boolean;
}

export interface AgentState {
  readonly info: TerminalSessionInfo;
  readonly buffer: string;
  readonly files: TerminalFile[];
  readonly metrics: SystemMetricSample | null;
  readonly context: AidlcContext;
  readonly gates: GatePending[];
  readonly gateState: 'ok' | 'manual' | 'unreadable';
}

export type TerminalErrorType =
  'allowlist' | 'connection' | 'session-start' | 'unknown' | 'state-load' | 'metrics-load';

export interface TerminalProblem {
  readonly type: TerminalErrorType;
  readonly message: string;
  readonly status: number;
}

export type TerminalOperation = 'state' | 'files' | 'start' | 'input' | 'resize' | 'stop';

export interface StartSessionResult {
  readonly ok: boolean;
  readonly info: TerminalSessionInfo;
}

export interface ResizeResult {
  readonly info: TerminalSessionInfo;
}

export interface StopSessionResult {
  readonly ok: boolean;
  readonly info: TerminalSessionInfo;
}

export type TerminalStreamEvent =
  | { readonly kind: 'data'; readonly data: string }
  | { readonly kind: 'state'; readonly info: TerminalSessionInfo }
  | { readonly kind: 'files'; readonly files: TerminalFile[] }
  | { readonly kind: 'refresh' };

export type TerminalConnectionMessage =
  | { readonly kind: 'event'; readonly event: TerminalStreamEvent }
  | { readonly kind: 'refresh-start' }
  | { readonly kind: 'state'; readonly state: AgentState }
  | { readonly kind: 'refresh-error'; readonly problem: TerminalProblem };

export const TERMINAL_COPY = {
  startButton: 'Iniciar',
  startAriaLabel: 'Iniciar sesión de terminal',
  title: 'Terminal del agente',
  menuLabel: 'Menú de lanzadores',
  idleLine1: 'No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.',
  idleLine2: 'La sesión se abrirá en esta terminal.',
  loading: 'Cargando estado de la terminal...',
  errorUnavailable: 'Sesión no disponible',
  retry: 'Reintentar',
  chooseLauncher: 'Elegir lanzador',
  allowlist: 'No se puede iniciar la sesión: el lanzador seleccionado no está permitido.',
  connection: 'No se pudo conectar con el servidor local. Revisa que el visor siga funcionando y vuelve a intentarlo.',
  sessionStart: 'La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.',
  unknown: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
  slowConnection: 'La conexión está tardando más de lo esperado.',
  historyLoading: 'Cargando historial de comandos...',
  historyEmpty: 'Sin comandos recientes',
  historyHeading: 'Historial de comandos',
  historyLabel:
    'Historial de comandos recientes, más reciente primero; activa una entrada para insertarla en la terminal',
  lastSuffix: '(Último)',
  lastAriaPrefix: 'Último lanzador usado: ',
  launcherStartPrefix: 'Iniciar con ',
  launcherDisabledTooltip: 'Hay una sesión activa. Detenla para iniciar otro lanzador.',
  historyInsertPrefix: 'Insertar comando en la terminal: ',
} as const;

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function nullableText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function nullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function adaptTerminalSessionInfo(raw: unknown): TerminalSessionInfo {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    available: source['available'] === true,
    running: source['running'] === true,
    cwd: text(source['cwd']),
    pid: nullableNumber(source['pid']),
    cols: finiteNumber(source['cols'], 100),
    rows: finiteNumber(source['rows'], 30),
    startedAt: nullableText(source['startedAt']),
    command: text(source['command']),
    exitCode: nullableNumber(source['exitCode']),
    error: nullableText(source['error']),
    ptyError: nullableText(source['ptyError']),
  };
}

export function adaptTerminalFile(raw: unknown): TerminalFile | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  const path = text(source['path']);
  if (!path) return null;
  const name = text(source['name']) || path.split('/').pop() || path;
  return { path, name };
}

export function adaptFiles(raw: unknown): TerminalFile[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(adaptTerminalFile).filter((file): file is TerminalFile => file !== null);
}

function adaptMetrics(raw: unknown): SystemMetricSample | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  return {
    cpuPct: nullableNumber(source['cpuPct']),
    ramPct: nullableNumber(source['ramPct']),
    collectedAt: text(source['collectedAt']),
    available: source['available'] === true,
  };
}

function adaptContext(raw: unknown): AidlcContext {
  if (!raw || typeof raw !== 'object') {
    return { intent: '', phase: null, stage: null, status: null, contextState: 'unreadable' };
  }
  const source = raw as Record<string, unknown>;
  const state = source['contextState'];
  const contextState = state === 'ok' || state === 'no-intent' || state === 'unreadable' ? state : 'unreadable';
  const intent = source['intent'];
  return {
    intent: typeof intent === 'string' || intent === null ? intent : '',
    phase: nullableText(source['phase']),
    stage: nullableText(source['stage']),
    status: nullableText(source['status']),
    contextState,
  };
}

function adaptGates(raw: unknown): GatePending[] {
  if (!Array.isArray(raw)) return [];
  const gates: GatePending[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const source = item as Record<string, unknown>;
    const id = text(source['id']);
    if (!id) continue;
    gates.push({
      id,
      stage: text(source['stage']) || id,
      artifactPath: nullableText(source['artifactPath']),
      artifactExists: source['artifactExists'] === true,
    });
  }
  return gates;
}

export function adaptAgentState(raw: unknown): AgentState {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const gateState = source['gateState'];
  return {
    info: adaptTerminalSessionInfo(source['info']),
    buffer: text(source['buffer']),
    files: adaptFiles(source['files']),
    metrics: adaptMetrics(source['metrics']),
    context: adaptContext(source['context']),
    gates: adaptGates(source['gates']),
    gateState: gateState === 'ok' || gateState === 'manual' || gateState === 'unreadable' ? gateState : 'manual',
  };
}

function safeMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const source = body as Record<string, unknown>;
  for (const key of ['detail', 'error', 'title']) {
    const value = source[key];
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 400) continue;
    if (/[{}<>]/.test(trimmed)) continue;
    if (/\n\s*at\s|[A-Za-z]+Error:\s/.test(trimmed)) continue;
    return trimmed;
  }
  return null;
}

const LAUNCHER_NOT_ALLOWED_TYPE = '/problems/launcher-not-allowed';

function safeProblemType(body: unknown): string | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const type = (body as Record<string, unknown>)['type'];
  return typeof type === 'string' ? type.trim() : null;
}

export function classifyTerminalError(failure: unknown, operation: TerminalOperation): TerminalProblem {
  const record = failure && typeof failure === 'object' ? (failure as Record<string, unknown>) : null;
  const status = record && typeof record['status'] === 'number' ? record['status'] : 0;
  if (!record || status === 0) {
    return { type: 'connection', message: TERMINAL_COPY.connection, status: 0 };
  }
  const detail = safeMessage(record['error']);
  if (operation === 'start' && status === 400) {
    // Solo el rechazo de la allowlist (problem+json con type propio) muestra
    // "Elegir lanzador"; el resto de 400 de start (JSON inválido, límite, cwd)
    // es un error desconocido sin acción de allowlist (BR6.1).
    if (safeProblemType(record['error']) === LAUNCHER_NOT_ALLOWED_TYPE) {
      return { type: 'allowlist', message: detail ?? TERMINAL_COPY.allowlist, status };
    }
    return { type: 'unknown', message: detail ?? TERMINAL_COPY.unknown, status };
  }
  if (operation === 'start' && (status === 501 || status >= 500)) {
    return { type: 'session-start', message: detail ?? TERMINAL_COPY.sessionStart, status };
  }
  return { type: 'unknown', message: detail ?? TERMINAL_COPY.unknown, status };
}
