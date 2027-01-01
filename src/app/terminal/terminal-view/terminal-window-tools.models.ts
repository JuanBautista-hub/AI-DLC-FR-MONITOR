import type { GatePending, TerminalFile } from './terminal-api.models';
import type { TerminalGateState } from './terminal-header.models';
import { QUICK_COMMANDS } from './quick-commands';

/**
 * Modelos y helpers puros de las herramientas de ventana de U3: copy exacto,
 * indicador compacto de Gate, normalización/confinamiento de rutas, menús,
 * comandos de Más comandos, búsqueda y estados de controles/PiP. Sin Angular,
 * DOM, red ni almacenamiento; lo consumen los componentes y los escenarios BDD.
 */

export const PROJECT_NAVIGATION_PATH = '/workspace';
export const PROJECT_RETURN_TO = '/terminal';
export const SEARCH_ERROR_MESSAGE = 'No se pudo inicializar la búsqueda en la terminal.';
export const STOP_ERROR_MESSAGE = 'No se pudo detener la sesión. La sesión sigue activa.';

export const TERMINAL_WINDOW_TOOLS_COPY = {
  minimizeLabel: 'Minimizar ventana',
  restoreWindowLabel: 'Restaurar ventana',
  maximizeLabel: 'Maximizar ventana',
  restoreSizeLabel: 'Restaurar tamaño',
  pipOpenLabel: 'Abrir en Picture-in-Picture',
  pipCloseLabel: 'Cerrar Picture-in-Picture',
  pipUnavailableTooltip: 'Picture-in-Picture no está disponible en este navegador.',
  closeWindowLabel: 'Cerrar ventana',
  windowMenuLabel: 'Menú de ventana',
  minimizedWindowLabel: 'Terminal del agente minimizada',
  moreCommandsLabel: 'Más comandos',
  disabledNoSessionTooltip: 'Inicia una sesión para usar este control.',
  disabledSearchNoSessionTooltip: 'Inicia una sesión para buscar en la salida.',
  windowMenuExport: 'Exportar buffer',
  windowMenuCopy: 'Copiar selección',
  windowMenuClear: 'Limpiar terminal',
  windowMenuSearch: 'Buscar en la terminal',
  windowMenuStop: 'Detener sesión',
  searchShortcut: 'Ctrl+F',
  searchLabel: 'Buscar',
  searchAriaLabel: 'Buscar en la salida de la terminal',
  searchPlaceholder: 'Buscar en la salida...',
  searchPreviousLabel: 'Anterior',
  searchNextLabel: 'Siguiente',
  searchPreviousAria: 'Coincidencia anterior',
  searchNextAria: 'Coincidencia siguiente',
  searchCloseLabel: 'Cerrar búsqueda',
  searchNoResults: '0 resultados',
  searchError: SEARCH_ERROR_MESSAGE,
  moreCommandAriaPrefix: 'Enviar comando a la terminal: ',
  stopTitle: 'Detener sesión',
  stopMessage: '¿Detener la sesión activa? Se cerrará el proceso de terminal.',
  stopConfirmLabel: 'Detener sesión',
  closeTitle: 'Cerrar ventana',
  closeMessage: 'Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?',
  closeConfirmLabel: 'Cerrar y detener',
  cancelLabel: 'Cancelar',
  stopError: STOP_ERROR_MESSAGE,
  copyNoSelection: 'No hay texto seleccionado para copiar.',
  copySuccess: 'Selección copiada al portapapeles.',
  copyError: 'No se pudo copiar la selección. Revisa los permisos del portapapeles.',
  exportSuccess: 'Buffer exportado como archivo .txt.',
  exportError: 'No se pudo exportar el buffer. La sesión continúa activa.',
  clearSuccess: 'Terminal limpia. La sesión sigue activa.',
  pathOutside: 'Solo se pueden abrir rutas del proyecto.',
  pathMissing: 'No se pudo abrir la ruta indicada.',
  unknownError: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
  gateNoSession: 'Gate: sin gates',
  gatePrefix: 'Gate: ',
  gateManySuffix: ' pendientes',
  gateManual: 'Gate no detectado',
  gateError: 'Gate: error',
} as const;

// ---------- Indicador compacto de Gate ----------

export function compactGateLabel(
  gates: readonly GatePending[],
  sessionActive: boolean,
  gateState: TerminalGateState,
): string {
  if (!sessionActive) return TERMINAL_WINDOW_TOOLS_COPY.gateNoSession;
  if (gateState === 'unreadable') return TERMINAL_WINDOW_TOOLS_COPY.gateError;
  if (gateState === 'manual') return TERMINAL_WINDOW_TOOLS_COPY.gateManual;
  if (gates.length === 0) return TERMINAL_WINDOW_TOOLS_COPY.gateNoSession;
  if (gates.length === 1) return `${TERMINAL_WINDOW_TOOLS_COPY.gatePrefix}${gates[0].stage}`;
  return `${TERMINAL_WINDOW_TOOLS_COPY.gatePrefix}${gates.length}${TERMINAL_WINDOW_TOOLS_COPY.gateManySuffix}`;
}

// ---------- Rutas de proyecto ----------

const WINDOWS_DRIVE = /^[A-Za-z]:\//;
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const CONTROL_CHARS = /[\u0000-\u001f]/;

function decodePathRepeated(raw: string): string {
  let value = raw;
  for (let pass = 0; pass < 4; pass += 1) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(value);
    } catch {
      break;
    }
    if (decoded === value) break;
    value = decoded;
  }
  return value;
}

function isAbsoluteNormalized(path: string): boolean {
  return WINDOWS_DRIVE.test(path) || path.startsWith('/');
}

/**
 * Normaliza una ruta candidata: decodifica percent-encoding, unifica `\`→`/`,
 * recorta, resuelve `.`/`..` y rechaza vacíos, controles, esquemas/URLs,
 * UNC (`//servidor`) y escapes de raíz (`..`).
 */
export function normalizeProjectPath(path: unknown): string {
  if (typeof path !== 'string') return '';
  const decoded = decodePathRepeated(path.trim());
  if (!decoded || CONTROL_CHARS.test(decoded)) return '';
  const slashes = decoded.replace(/\\/g, '/').trim();
  if (!slashes) return '';
  if (slashes.startsWith('//')) return '';
  if (SCHEME.test(slashes) && !WINDOWS_DRIVE.test(slashes)) return '';
  const drive = WINDOWS_DRIVE.test(slashes);
  const absolute = drive || slashes.startsWith('/');
  const body = drive ? slashes.slice(2) : slashes;
  const segments: string[] = [];
  for (const part of body.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (segments.length === 0) return '';
      segments.pop();
      continue;
    }
    segments.push(part);
  }
  if (segments.length === 0) return '';
  const joined = segments.join('/');
  if (drive) return `${slashes.slice(0, 2)}/${joined}`;
  if (absolute) return `/${joined}`;
  return joined;
}

function normalizedRoot(projectRoot: string | null | undefined): string {
  const root = normalizeProjectPath(projectRoot ?? '');
  if (!root || !isAbsoluteNormalized(root)) return '';
  return root.endsWith('/') ? root.slice(0, -1) : root;
}

export function isProjectPathConfined(path: unknown, projectRoot: string | null | undefined): boolean {
  const normalized = normalizeProjectPath(path);
  if (!normalized) return false;
  if (!isAbsoluteNormalized(normalized)) return true;
  const root = normalizedRoot(projectRoot);
  if (!root) return false;
  const candidate = normalized.toLowerCase();
  const base = root.toLowerCase();
  return candidate.length > base.length + 1 && candidate.startsWith(`${base}/`);
}

export function resolveProjectLink(path: unknown, projectRoot: string | null | undefined): string | null {
  const normalized = normalizeProjectPath(path);
  if (!normalized) return null;
  if (!isAbsoluteNormalized(normalized)) return normalized;
  const root = normalizedRoot(projectRoot);
  if (!root) return null;
  const candidate = normalized.toLowerCase();
  const base = root.toLowerCase();
  if (!candidate.startsWith(`${base}/`)) return null;
  const relative = normalized.slice(root.length + 1);
  if (!relative) return null;
  return normalizeProjectPath(relative) || null;
}

export function projectPathFromFiles(files: readonly TerminalFile[], path: unknown): string | null {
  const normalized = normalizeProjectPath(path);
  if (!normalized || !Array.isArray(files)) return null;
  for (const file of files) {
    if (!file || typeof file.path !== 'string') continue;
    if (normalizeProjectPath(file.path) === normalized) return normalized;
  }
  return null;
}

export function projectNavigationParams(path: unknown): { readonly path: string; readonly returnTo: string } {
  return { path: normalizeProjectPath(path), returnTo: PROJECT_RETURN_TO };
}

// ---------- Menú de ventana y menús exclusivos ----------

export type WindowMenuAction = 'export' | 'copy' | 'clear' | 'search' | 'stop';

export interface WindowMenuItemView {
  readonly action: WindowMenuAction;
  readonly label: string;
  readonly icon: string;
  readonly shortcut: string | null;
  readonly enabled: boolean;
  readonly tooltip: string | null;
}

const WINDOW_MENU_DEFINITIONS: readonly {
  readonly action: WindowMenuAction;
  readonly label: string;
  readonly icon: string;
  readonly shortcut?: string;
}[] = [
  { action: 'export', label: TERMINAL_WINDOW_TOOLS_COPY.windowMenuExport, icon: 'fa-file-arrow-down' },
  { action: 'copy', label: TERMINAL_WINDOW_TOOLS_COPY.windowMenuCopy, icon: 'fa-copy' },
  { action: 'clear', label: TERMINAL_WINDOW_TOOLS_COPY.windowMenuClear, icon: 'fa-eraser' },
  {
    action: 'search',
    label: TERMINAL_WINDOW_TOOLS_COPY.windowMenuSearch,
    icon: 'fa-magnifying-glass',
    shortcut: TERMINAL_WINDOW_TOOLS_COPY.searchShortcut,
  },
  { action: 'stop', label: TERMINAL_WINDOW_TOOLS_COPY.windowMenuStop, icon: 'fa-circle-stop' },
];

export function windowMenuItems(
  sessionActive: boolean,
  disabledReason: string | null = null,
): readonly WindowMenuItemView[] {
  const reason =
    typeof disabledReason === 'string' && disabledReason.trim() !== ''
      ? disabledReason
      : TERMINAL_WINDOW_TOOLS_COPY.disabledNoSessionTooltip;
  return WINDOW_MENU_DEFINITIONS.map((definition) => ({
    action: definition.action,
    label: definition.label,
    icon: definition.icon,
    shortcut: definition.shortcut ?? null,
    enabled: sessionActive === true,
    tooltip: sessionActive
      ? null
      : definition.action === 'search'
        ? TERMINAL_WINDOW_TOOLS_COPY.disabledSearchNoSessionTooltip
        : reason,
  }));
}

export type TerminalMenuKey = 'launcher' | 'window' | 'more';

export interface MenuOpenState {
  readonly launcher: boolean;
  readonly window: boolean;
  readonly more: boolean;
}

export function closedMenuState(): MenuOpenState {
  return { launcher: false, window: false, more: false };
}

export function toggleMenuState(current: MenuOpenState, menu: TerminalMenuKey): MenuOpenState {
  const nextOpen = !(current[menu] === true);
  return {
    launcher: menu === 'launcher' ? nextOpen : false,
    window: menu === 'window' ? nextOpen : false,
    more: menu === 'more' ? nextOpen : false,
  };
}

export function closeMenuState(current: MenuOpenState, menu: TerminalMenuKey): MenuOpenState {
  return {
    launcher: menu === 'launcher' ? false : current.launcher,
    window: menu === 'window' ? false : current.window,
    more: menu === 'more' ? false : current.more,
  };
}

// ---------- Más comandos ----------

export const MORE_COMMANDS: readonly string[] = [
  'Done',
  'Go',
  'aidlc --doctor',
  '/aidlc --status',
  '/aidlc --version',
  'Park',
];

export const MORE_COMMAND_TEXTS: readonly string[] = MORE_COMMANDS.map((label) => {
  const command = QUICK_COMMANDS.find((candidate) => candidate.label === label);
  return command ? command.text : label;
});

export function resolveMoreCommand(label: string): string {
  if (typeof label !== 'string') return '';
  const command = QUICK_COMMANDS.find((candidate) => candidate.label === label);
  return command ? command.text : label;
}

export function isMoreCommandAllowed(text: string): boolean {
  return typeof text === 'string' && MORE_COMMAND_TEXTS.includes(text);
}

export function moreCommandAriaLabel(label: string): string {
  return `${TERMINAL_WINDOW_TOOLS_COPY.moreCommandAriaPrefix}${label}`;
}

// ---------- Diálogo y acciones ----------

export type ConfirmationOrigin = 'menu' | 'close';

export interface ConfirmationDialogCopy {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
}

export function dialogCopyFor(origin: ConfirmationOrigin): ConfirmationDialogCopy {
  if (origin === 'close') {
    return {
      title: TERMINAL_WINDOW_TOOLS_COPY.closeTitle,
      message: TERMINAL_WINDOW_TOOLS_COPY.closeMessage,
      confirmLabel: TERMINAL_WINDOW_TOOLS_COPY.closeConfirmLabel,
      cancelLabel: TERMINAL_WINDOW_TOOLS_COPY.cancelLabel,
    };
  }
  return {
    title: TERMINAL_WINDOW_TOOLS_COPY.stopTitle,
    message: TERMINAL_WINDOW_TOOLS_COPY.stopMessage,
    confirmLabel: TERMINAL_WINDOW_TOOLS_COPY.stopConfirmLabel,
    cancelLabel: TERMINAL_WINDOW_TOOLS_COPY.cancelLabel,
  };
}

export type ToolActionKind = 'export' | 'copy' | 'clear';
export type ToolActionStatus = 'success' | 'error' | 'no-selection';

export interface ToolActionResult {
  readonly kind: ToolActionKind;
  readonly status: ToolActionStatus;
  readonly message?: string | null;
}

export interface ToolActionFeedback {
  readonly channel: 'toast' | 'alert';
  readonly message: string;
}

export function actionFeedbackFor(result: ToolActionResult): ToolActionFeedback {
  if (result.kind === 'export') {
    if (result.status === 'success') {
      return { channel: 'toast', message: TERMINAL_WINDOW_TOOLS_COPY.exportSuccess };
    }
    return { channel: 'alert', message: TERMINAL_WINDOW_TOOLS_COPY.exportError };
  }
  if (result.kind === 'copy') {
    if (result.status === 'success') {
      return { channel: 'toast', message: TERMINAL_WINDOW_TOOLS_COPY.copySuccess };
    }
    if (result.status === 'no-selection') {
      return { channel: 'toast', message: TERMINAL_WINDOW_TOOLS_COPY.copyNoSelection };
    }
    return { channel: 'alert', message: TERMINAL_WINDOW_TOOLS_COPY.copyError };
  }
  if (result.status === 'success') {
    return { channel: 'toast', message: TERMINAL_WINDOW_TOOLS_COPY.clearSuccess };
  }
  return { channel: 'alert', message: TERMINAL_WINDOW_TOOLS_COPY.unknownError };
}

// ---------- Búsqueda ----------

export function searchCounterText(query: string, resultCount: number, currentIndex: number | null): string | null {
  if (typeof query !== 'string' || query.length === 0) return null;
  const count =
    typeof resultCount === 'number' && Number.isFinite(resultCount) && resultCount > 0 ? Math.floor(resultCount) : 0;
  if (count === 0) return TERMINAL_WINDOW_TOOLS_COPY.searchNoResults;
  const validIndex =
    typeof currentIndex === 'number' && Number.isFinite(currentIndex) && currentIndex >= 1 && currentIndex <= count
      ? Math.floor(currentIndex)
      : 1;
  return `${validIndex} de ${count}`;
}

// ---------- Exportación ----------

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

export function exportBufferFileName(date: Date = new Date()): string {
  const safe = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date(0);
  const stamp = `${safe.getFullYear()}${pad2(safe.getMonth() + 1)}${pad2(safe.getDate())}-${pad2(safe.getHours())}${pad2(safe.getMinutes())}${pad2(safe.getSeconds())}`;
  return `terminal-buffer-${stamp}.txt`;
}

// ---------- Texto legible de terminal (sanitización de ANSI/controles) ----------

const ESC_CHAR = '\u001b';
const BEL_CHAR = '\u0007';

interface TerminalTextConsumeResult {
  readonly text: string;
  readonly rest: string;
}

function isCsiParameterByte(code: number): boolean {
  return code >= 0x30 && code <= 0x3f;
}

function isCsiIntermediateByte(code: number): boolean {
  return code >= 0x20 && code <= 0x2f;
}

function isCsiFinalByte(code: number): boolean {
  return code >= 0x40 && code <= 0x7e;
}

function consumeTerminalText(input: string, allowIncomplete: boolean): TerminalTextConsumeResult {
  let output = '';
  let index = 0;
  const length = input.length;
  while (index < length) {
    const char = input[index];
    const code = input.charCodeAt(index);
    if (char === ESC_CHAR) {
      if (index + 1 >= length) {
        if (allowIncomplete) return { text: output, rest: input.slice(index) };
        break;
      }
      const next = input[index + 1];
      if (next === '[') {
        let cursor = index + 2;
        while (cursor < length) {
          const cursorCode = input.charCodeAt(cursor);
          if (isCsiParameterByte(cursorCode) || isCsiIntermediateByte(cursorCode)) {
            cursor += 1;
            continue;
          }
          break;
        }
        if (cursor >= length) {
          if (allowIncomplete) return { text: output, rest: input.slice(index) };
          index = length;
          break;
        }
        if (isCsiFinalByte(input.charCodeAt(cursor))) index = cursor + 1;
        else index += 2;
        continue;
      }
      if (next === ']' || next === 'P' || next === '^' || next === '_' || next === 'X') {
        let cursor = index + 2;
        let terminatorLength = 0;
        while (cursor < length) {
          const cursorChar = input[cursor];
          if (next === ']' && cursorChar === BEL_CHAR) {
            terminatorLength = 1;
            break;
          }
          if (cursorChar === ESC_CHAR && cursor + 1 < length && input[cursor + 1] === '\\') {
            terminatorLength = 2;
            break;
          }
          cursor += 1;
        }
        if (terminatorLength === 0) {
          if (allowIncomplete) return { text: output, rest: input.slice(index) };
          index = length;
          break;
        }
        index = cursor + terminatorLength;
        continue;
      }
      if (next === '(' || next === ')' || next === '*' || next === '+') {
        if (index + 2 >= length) {
          if (allowIncomplete) return { text: output, rest: input.slice(index) };
          index = length;
          break;
        }
        index += 3;
        continue;
      }
      index += 2;
      continue;
    }
    if (code === 0x9b) {
      let cursor = index + 1;
      while (cursor < length) {
        const cursorCode = input.charCodeAt(cursor);
        if (isCsiParameterByte(cursorCode) || isCsiIntermediateByte(cursorCode)) {
          cursor += 1;
          continue;
        }
        break;
      }
      if (cursor >= length) {
        if (allowIncomplete) return { text: output, rest: input.slice(index) };
        index = length;
        break;
      }
      if (isCsiFinalByte(input.charCodeAt(cursor))) index = cursor + 1;
      else index += 1;
      continue;
    }
    if (char === '\r') {
      if (index + 1 >= length) {
        if (allowIncomplete) return { text: output, rest: input.slice(index) };
        output += '\n';
        index += 1;
        continue;
      }
      if (input[index + 1] === '\n') {
        output += '\n';
        index += 2;
        continue;
      }
      output += '\n';
      index += 1;
      continue;
    }
    if (char === '\n' || char === '\t') {
      output += char;
      index += 1;
      continue;
    }
    if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f)) {
      index += 1;
      continue;
    }
    output += char;
    index += 1;
  }
  return { text: output, rest: '' };
}

/** Convierte salida PTY con secuencias ANSI/OSC/controles en texto legible de una sola pasada. */
export function sanitizeTerminalText(text: string): string {
  if (typeof text !== 'string' || text === '') return '';
  return consumeTerminalText(text, false).text;
}

/**
 * Sanitizador incremental para la salida en vivo del PiP: conserva secuencias
 * de escape incompletas al final de un chunk para resolverlas con el siguiente.
 */
export class TerminalTextSanitizer {
  private pending = '';

  reset(): void {
    this.pending = '';
  }

  push(chunk: string): string {
    if (typeof chunk !== 'string' || chunk === '') return '';
    const result = consumeTerminalText(this.pending + chunk, true);
    this.pending = result.rest;
    return result.text;
  }
}

// ---------- Controles de ventana y PiP ----------

export interface WindowControlState {
  readonly label: string;
  readonly icon: string;
}

export interface PipButtonState {
  readonly available: boolean;
  readonly disabled: boolean;
  readonly pressed: boolean | null;
  readonly label: string;
  readonly icon: string;
  readonly tooltip: string | null;
}

export interface WindowControlsState {
  readonly minimize: WindowControlState;
  readonly maximize: WindowControlState;
  readonly pip: PipButtonState;
  readonly close: WindowControlState;
  readonly menu: WindowControlState & { readonly expanded: boolean };
}

export interface WindowControlsInput {
  readonly minimized?: boolean;
  readonly maximized?: boolean;
  readonly pipAvailable?: boolean;
  readonly pipActive?: boolean;
  readonly windowMenuOpen?: boolean;
}

export function pipButtonState(pipAvailable: boolean, pipActive: boolean): PipButtonState {
  if (!pipAvailable) {
    return {
      available: false,
      disabled: true,
      pressed: null,
      label: TERMINAL_WINDOW_TOOLS_COPY.pipOpenLabel,
      icon: 'fa-clone',
      tooltip: TERMINAL_WINDOW_TOOLS_COPY.pipUnavailableTooltip,
    };
  }
  if (pipActive) {
    return {
      available: true,
      disabled: false,
      pressed: true,
      label: TERMINAL_WINDOW_TOOLS_COPY.pipCloseLabel,
      icon: 'fa-window-restore',
      tooltip: null,
    };
  }
  return {
    available: true,
    disabled: false,
    pressed: false,
    label: TERMINAL_WINDOW_TOOLS_COPY.pipOpenLabel,
    icon: 'fa-clone',
    tooltip: null,
  };
}

export function windowControlsState(input: WindowControlsInput = {}): WindowControlsState {
  const minimized = input.minimized === true;
  const maximized = input.maximized === true;
  const pip = pipButtonState(input.pipAvailable === true, input.pipActive === true);
  return {
    minimize: minimized
      ? { label: TERMINAL_WINDOW_TOOLS_COPY.restoreWindowLabel, icon: 'fa-chevron-up' }
      : { label: TERMINAL_WINDOW_TOOLS_COPY.minimizeLabel, icon: 'fa-chevron-down' },
    maximize: maximized
      ? { label: TERMINAL_WINDOW_TOOLS_COPY.restoreSizeLabel, icon: 'fa-compress' }
      : { label: TERMINAL_WINDOW_TOOLS_COPY.maximizeLabel, icon: 'fa-expand' },
    pip,
    close: { label: TERMINAL_WINDOW_TOOLS_COPY.closeWindowLabel, icon: 'fa-xmark' },
    menu: {
      label: TERMINAL_WINDOW_TOOLS_COPY.windowMenuLabel,
      icon: 'fa-ellipsis-vertical',
      expanded: input.windowMenuOpen === true,
    },
  };
}

// ---------- Geometría de la ventana flotante (mover y redimensionar) ----------

export const MIN_WINDOW_WIDTH = 640;
export const MIN_WINDOW_HEIGHT = 360;

export interface WindowPosition {
  readonly x: number;
  readonly y: number;
}

export interface WindowSize {
  readonly width: number;
  readonly height: number;
}

export interface WindowViewport {
  readonly width: number;
  readonly height: number;
}

export interface WindowGeometryInput {
  readonly position?: WindowPosition | null;
  readonly maximized?: boolean;
  readonly minimized?: boolean;
}

export interface WindowGeometryState {
  readonly isDragged: boolean;
  readonly canDrag: boolean;
  readonly resizeHandleVisible: boolean;
}

/** Estado visual de la ventana flotante: arrastrada, arrastrable y manejador visible. */
export function windowGeometryState(input: WindowGeometryInput = {}): WindowGeometryState {
  const maximized = input.maximized === true;
  const minimized = input.minimized === true;
  const hasPosition = input.position !== null && input.position !== undefined;
  return {
    isDragged: !maximized && hasPosition,
    canDrag: !maximized,
    resizeHandleVisible: !maximized && !minimized,
  };
}

/** Acota una posición candidata al viewport: mínimo 0 y máximo viewport − tamaño. */
export function clampWindowPosition(
  position: WindowPosition,
  size: WindowSize,
  viewport: WindowViewport,
): WindowPosition {
  const maxX = Math.max(0, Math.round(viewport.width - size.width));
  const maxY = Math.max(0, Math.round(viewport.height - size.height));
  return {
    x: Math.round(Math.min(Math.max(0, position.x), maxX)),
    y: Math.round(Math.min(Math.max(0, position.y), maxY)),
  };
}

/** Acota un tamaño candidato: mínimos 640×360 y sin superar el viewport desde la posición. */
export function clampWindowSize(size: WindowSize, position: WindowPosition, viewport: WindowViewport): WindowSize {
  const x = Math.max(0, position.x);
  const y = Math.max(0, position.y);
  const availableWidth = Math.max(0, viewport.width - x);
  const availableHeight = Math.max(0, viewport.height - y);
  const minWidth = Math.min(MIN_WINDOW_WIDTH, availableWidth);
  const minHeight = Math.min(MIN_WINDOW_HEIGHT, availableHeight);
  const maxWidth = Math.max(minWidth, availableWidth);
  const maxHeight = Math.max(minHeight, availableHeight);
  const clamp = (value: number, min: number, max: number): number =>
    Math.round(Math.min(Math.max(min, Number.isFinite(value) ? value : min), max));
  return {
    width: clamp(size.width, minWidth, maxWidth),
    height: clamp(size.height, minHeight, maxHeight),
  };
}
