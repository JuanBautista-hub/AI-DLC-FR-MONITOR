import { isSafeDocumentPath } from '../../intents/models/intent-view.models';
import type { AidlcContext, GatePending, SystemMetricSample, TerminalProblem } from './terminal-api.models';
import { QUICK_COMMANDS, type QuickCommand } from './quick-commands';

export type TerminalGateState = 'ok' | 'manual' | 'unreadable';
export type TerminalContextState = 'ok' | 'no-intent' | 'unreadable';
export type TerminalWidthClass = 'compact' | 'wide';
export type TerminalNoticeMode = 'normal' | 'manual';
export type TerminalChipStatus = 'loading' | 'default' | 'partial' | 'error';
export type ReviewArtifactReason = 'unreadable' | 'no-artifact' | 'no-gate';

export const ARTIFACT_NAVIGATION_PATH = '/workspace';
export const ARTIFACT_RETURN_TO = '/terminal';
export const WIDE_MIN_WIDTH_PX = 1024;

/**
 * Copy exacto de U2 para el header enriquecido, el aviso y los comandos
 * rápidos (tokens preservados literalmente).
 */
export const TERMINAL_HEADER_COPY = {
  chipLoading: 'Conectando...',
  chipLoadingAria: 'Conectando con el servidor local',
  chipError: 'CPU/RAM: No disponible',
  chipErrorAria: 'Estado del sistema no disponible',
  chipErrorTooltip: 'No se pudieron leer las métricas de CPU y RAM.',
  chipAriaPrefix: 'Estado del sistema: ',
  chipUnavailableValue: 'no disponible',
  chipNotAvailableValue: 'n/d',
  contextLoading: 'Contexto AI-DLC: cargando...',
  contextIntentPrefix: 'Contexto AI-DLC: intent ',
  contextNoIntent: 'Sin intent activo',
  contextUnavailable: 'Contexto no disponible',
  contextAria: 'Contexto AI-DLC del intent activo',
  contextNotAvailable: 'n/d',
  gateLoading: 'Gate: ...',
  gateNone: 'Gate: sin gates',
  gateNoneAria: 'Sin Gates pendientes',
  gateManual: 'Gate no detectado',
  gateManualAria: 'No se pudo detectar un Gate claro; modo manual',
  gateError: 'Gate: error',
  gateErrorAria: 'No se pudo leer el estado de Gates (aidlc-state.md).',
  gateChipPrefix: 'Gate: ',
  gateChipTooltipPrefix: 'Gate pendiente: ',
  reviewLabel: 'Revisar artefacto',
  reviewAriaPrefix: 'Revisar artefacto de ',
  reviewDisabledNoGate: 'Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.',
  reviewDisabledNoArtifact: 'Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.',
  reviewDisabledUnreadable: 'Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).',
  noticeOneGate: 'El agente espera tu respuesta: Approve / Request Changes',
  noticeManyGatesPrefix: 'El agente espera tu respuesta: ',
  noticeManyGatesSuffix: ' Gates pendientes',
  noticeManual: 'Modo manual: responde con los comandos rápidos',
  noticeUnreadable: 'No se pudo leer el estado de Gates (aidlc-state.md).',
  quickDisabledNoSession: 'Inicia una sesión para usar este control.',
  quickDisabledNoGate: 'Disponible cuando haya un Gate pendiente.',
  requestChangesPrefix: 'Request Changes: ',
  quickBarLabel: 'Comandos rápidos',
  responseSentPrefix: 'Respuesta enviada: ',
  responseSentRequestChanges: 'Respuesta enviada: Request Changes',
  sendFailure:
    'No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.',
  stateLoad: 'No se pudo cargar el estado de la terminal.',
  artifactPathInvalid: 'Solo se pueden abrir rutas del proyecto.',
  artifactNavigationFailed: 'No se pudo abrir la ruta indicada.',
} as const;

export interface SystemStatusChipView {
  readonly status: TerminalChipStatus;
  readonly text: string;
  readonly ariaLabel: string;
  readonly tooltip: string | null;
  readonly live: boolean;
}

export interface ContextView {
  readonly primary: string;
  readonly secondary: string | null;
}

export interface GateGroupState {
  readonly kind: 'none' | 'manual' | 'error' | 'chips';
  readonly label: string;
  readonly ariaLabel: string;
}

export interface ReviewArtifactState {
  readonly enabled: boolean;
  readonly reason: ReviewArtifactReason | null;
  readonly ariaLabel: string;
  readonly tooltip: string;
}

export interface QuickCommandsState {
  readonly enabled: boolean;
  readonly tooltip: string | null;
}

const QUICK_COMMAND_BAR_IDS = ['approve', 'request-changes', 'looks-correct', 'continue'] as const;

const QUICK_COMMAND_ARIA_LABELS: Record<string, string> = {
  approve: 'Responder: Approve',
  'request-changes': 'Insertar prefijo Request Changes en la terminal',
  'looks-correct': 'Responder: Looks correct',
  continue: 'Responder: Continue',
};

function findQuickCommand(id: string): QuickCommand {
  const command = QUICK_COMMANDS.find((candidate) => candidate.id === id);
  if (!command) throw new Error(`Comando rápido no encontrado: ${id}`);
  return command;
}

/** Catálogo fijo de la barra de comandos rápidos, reutilizando `quick-commands.ts`. */
export const QUICK_COMMAND_BAR_COMMANDS: readonly QuickCommand[] = QUICK_COMMAND_BAR_IDS.map(findQuickCommand);

export function quickCommandAriaLabel(command: Pick<QuickCommand, 'id' | 'label'>): string {
  return QUICK_COMMAND_ARIA_LABELS[command.id] ?? `Responder: ${command.label}`;
}

/** Ancho de ventana: 640–1023 px es compacto; 1024 px o más es amplio. */
export function classifyWidthClass(widthPx: number): TerminalWidthClass {
  if (typeof widthPx === 'number' && Number.isFinite(widthPx) && widthPx >= WIDE_MIN_WIDTH_PX) return 'wide';
  return 'compact';
}

function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function metricPercent(value: number | null): string {
  return value === null ? TERMINAL_HEADER_COPY.chipNotAvailableValue : `${value}%`;
}

export function metricsChipState(
  loading: boolean,
  metrics: SystemMetricSample | null,
  widthClass: TerminalWidthClass = 'wide',
): SystemStatusChipView {
  if (loading) {
    return {
      status: 'loading',
      text: TERMINAL_HEADER_COPY.chipLoading,
      ariaLabel: TERMINAL_HEADER_COPY.chipLoadingAria,
      tooltip: null,
      live: true,
    };
  }
  if (!metrics || metrics.available !== true) {
    return {
      status: 'error',
      text: TERMINAL_HEADER_COPY.chipError,
      ariaLabel: TERMINAL_HEADER_COPY.chipErrorAria,
      tooltip: TERMINAL_HEADER_COPY.chipErrorTooltip,
      live: false,
    };
  }
  const cpu = finiteOrNull(metrics.cpuPct);
  const ram = finiteOrNull(metrics.ramPct);
  const cpuText = metricPercent(cpu);
  const ramText = metricPercent(ram);
  const partial = cpu === null || ram === null;
  const ariaLabel =
    TERMINAL_HEADER_COPY.chipAriaPrefix +
    `CPU ${cpu === null ? TERMINAL_HEADER_COPY.chipUnavailableValue : cpuText}, ` +
    `RAM ${ram === null ? TERMINAL_HEADER_COPY.chipUnavailableValue : ramText}`;
  return {
    status: partial ? 'partial' : 'default',
    text: widthClass === 'compact' ? `CPU ${cpuText}` : `CPU ${cpuText}  RAM ${ramText}`,
    ariaLabel,
    tooltip: `CPU ${cpuText} · RAM ${ramText}`,
    live: false,
  };
}

export function contextLines(loading: boolean, context: AidlcContext | null): ContextView {
  if (loading) return { primary: TERMINAL_HEADER_COPY.contextLoading, secondary: null };
  if (!context) return { primary: TERMINAL_HEADER_COPY.contextUnavailable, secondary: null };
  if (context.contextState === 'no-intent') {
    return { primary: TERMINAL_HEADER_COPY.contextNoIntent, secondary: null };
  }
  if (context.contextState === 'unreadable') {
    return { primary: TERMINAL_HEADER_COPY.contextUnavailable, secondary: null };
  }
  const intent =
    context.intent && context.intent.trim() !== '' ? context.intent : TERMINAL_HEADER_COPY.contextNotAvailable;
  const phase = context.phase && context.phase.trim() !== '' ? context.phase : TERMINAL_HEADER_COPY.contextNotAvailable;
  const stage = context.stage && context.stage.trim() !== '' ? context.stage : TERMINAL_HEADER_COPY.contextNotAvailable;
  return {
    primary: TERMINAL_HEADER_COPY.contextIntentPrefix + intent,
    secondary: `Fase: ${phase}  Etapa: ${stage}`,
  };
}

export function gateGroupState(
  gates: readonly GatePending[],
  sessionActive: boolean,
  gateState: TerminalGateState,
  manualMode: boolean,
): GateGroupState {
  if (!sessionActive) {
    return { kind: 'none', label: TERMINAL_HEADER_COPY.gateNone, ariaLabel: TERMINAL_HEADER_COPY.gateNoneAria };
  }
  if (gateState === 'unreadable') {
    return { kind: 'error', label: TERMINAL_HEADER_COPY.gateError, ariaLabel: TERMINAL_HEADER_COPY.gateErrorAria };
  }
  if (gateState === 'manual' || manualMode) {
    return { kind: 'manual', label: TERMINAL_HEADER_COPY.gateManual, ariaLabel: TERMINAL_HEADER_COPY.gateManualAria };
  }
  if (gates.length === 0) {
    return { kind: 'none', label: TERMINAL_HEADER_COPY.gateNone, ariaLabel: TERMINAL_HEADER_COPY.gateNoneAria };
  }
  return { kind: 'chips', label: '', ariaLabel: '' };
}

export function effectiveGateId(
  gates: readonly GatePending[],
  sessionActive: boolean,
  gateState: TerminalGateState,
  selectedGateId: string | null,
): string | null {
  if (!sessionActive || gateState !== 'ok' || gates.length === 0) return null;
  if (typeof selectedGateId === 'string' && gates.some((gate) => gate.id === selectedGateId)) {
    return selectedGateId;
  }
  return gates[0].id;
}

export function buildGateChipLabel(stage: string): string {
  return TERMINAL_HEADER_COPY.gateChipPrefix + stage;
}

export function gateTooltip(stage: string): string {
  return TERMINAL_HEADER_COPY.gateChipTooltipPrefix + stage;
}

export function reviewArtifactState(
  gate: GatePending | null,
  sessionActive: boolean,
  gateState: TerminalGateState,
): ReviewArtifactState {
  if (gateState === 'unreadable') {
    const message = TERMINAL_HEADER_COPY.reviewDisabledUnreadable;
    return { enabled: false, reason: 'unreadable', ariaLabel: message, tooltip: message };
  }
  const hasArtifact = gate !== null && typeof gate.artifactPath === 'string' && gate.artifactPath.trim() !== '';
  if (sessionActive && gateState === 'ok' && gate !== null && hasArtifact && gate.artifactExists === true) {
    return {
      enabled: true,
      reason: null,
      ariaLabel: TERMINAL_HEADER_COPY.reviewAriaPrefix + gate.stage,
      tooltip: '',
    };
  }
  if (gateState === 'ok' && gate !== null && (!hasArtifact || gate.artifactExists !== true)) {
    const message = TERMINAL_HEADER_COPY.reviewDisabledNoArtifact;
    return { enabled: false, reason: 'no-artifact', ariaLabel: message, tooltip: message };
  }
  const message = TERMINAL_HEADER_COPY.reviewDisabledNoGate;
  return { enabled: false, reason: 'no-gate', ariaLabel: message, tooltip: message };
}

export function normalizeArtifactPath(path: unknown): string {
  if (typeof path !== 'string') return '';
  return path.trim().replace(/\\/g, '/');
}

export function isArtifactPathAllowed(path: unknown): boolean {
  const normalized = normalizeArtifactPath(path);
  if (!normalized) return false;
  return isSafeDocumentPath(normalized);
}

export function artifactQueryParams(
  path: string,
  context: AidlcContext | null,
  gate: GatePending | null,
): Record<string, string> {
  const params: Record<string, string> = {
    path: normalizeArtifactPath(path),
    returnTo: ARTIFACT_RETURN_TO,
  };
  const intent = context?.intent?.trim();
  if (intent) params['intent'] = intent;
  const phase = context?.phase?.trim();
  if (phase) params['phase'] = phase;
  const stage = gate?.stage?.trim();
  if (stage) params['stage'] = stage;
  return params;
}

export function noticeVisible(sessionActive: boolean, gateState: TerminalGateState, gateCount: number): boolean {
  if (!sessionActive) return false;
  if (gateState === 'manual' || gateState === 'unreadable') return true;
  return gateState === 'ok' && gateCount > 0;
}

export function buildNoticeText(sessionActive: boolean, gateState: TerminalGateState, gateCount: number): string {
  if (!sessionActive) return '';
  if (gateState === 'unreadable') return TERMINAL_HEADER_COPY.noticeUnreadable;
  if (gateState === 'manual') return TERMINAL_HEADER_COPY.noticeManual;
  if (gateState === 'ok' && gateCount >= 2) {
    return `${TERMINAL_HEADER_COPY.noticeManyGatesPrefix}${gateCount}${TERMINAL_HEADER_COPY.noticeManyGatesSuffix}`;
  }
  if (gateState === 'ok' && gateCount === 1) return TERMINAL_HEADER_COPY.noticeOneGate;
  return '';
}

export function quickCommandsState(
  sessionActive: boolean,
  gatePending: boolean,
  gateState: TerminalGateState,
  manualMode: boolean,
): QuickCommandsState {
  if (!sessionActive) return { enabled: false, tooltip: TERMINAL_HEADER_COPY.quickDisabledNoSession };
  if (gatePending || manualMode || gateState === 'unreadable') return { enabled: true, tooltip: null };
  return { enabled: false, tooltip: TERMINAL_HEADER_COPY.quickDisabledNoGate };
}

export function isRequestChangesSubmitted(line: string): boolean {
  const prefix = TERMINAL_HEADER_COPY.requestChangesPrefix;
  if (typeof line !== 'string' || !line.startsWith(prefix)) return false;
  return line.slice(prefix.length).trim() !== '';
}

export function stateLoadProblem(status: number): TerminalProblem {
  const safeStatus = typeof status === 'number' && Number.isFinite(status) ? status : 0;
  return { type: 'state-load', message: TERMINAL_HEADER_COPY.stateLoad, status: safeStatus };
}
