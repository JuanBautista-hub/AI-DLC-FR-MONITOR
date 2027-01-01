import {
  AfterViewChecked,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FitAddon } from '@xterm/addon-fit';
import { SearchAddon } from '@xterm/addon-search';
import { Terminal, type IDisposable } from '@xterm/xterm';
import { TERMINAL_COPY, type TerminalFile } from './terminal-api.models';
import {
  SEARCH_ERROR_MESSAGE,
  exportBufferFileName,
  isProjectPathConfined,
  normalizeProjectPath,
  resolveProjectLink,
} from './terminal-window-tools.models';

export type TerminalAreaState = 'idle' | 'loading' | 'active' | 'error';

export interface TerminalDimensions {
  readonly cols: number;
  readonly rows: number;
}

export interface TerminalSearchState {
  readonly resultCount: number;
  readonly currentIndex: number | null;
  readonly errorMessage: string | null;
}

export type TerminalToolActionKind = 'export' | 'copy' | 'clear';

export interface TerminalActionResult {
  readonly kind: TerminalToolActionKind;
  readonly status: 'success' | 'error' | 'no-selection';
  readonly message: string | null;
}

interface TerminalPathLink {
  readonly key: string;
  readonly path: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const DEFAULT_DIMENSIONS: TerminalDimensions = { cols: 100, rows: 30 };
const FALLBACK_CELL_WIDTH = 7.8;
const FALLBACK_CELL_HEIGHT = 14.95;
const MOUNT_PADDING = 8;
const MIN_COLS = 2;
const MAX_COLS = 500;
const MIN_ROWS = 1;
const MAX_ROWS = 300;

const WORD_CHARS = '\\p{L}\\p{N}_.-';
const NO_SPACE_SEGMENT = `[${WORD_CHARS}]+`;
const SPACED_SEGMENT = `(?:[\\p{L}\\p{N}_-]+(?: [\\p{L}\\p{N}_-]+)*|[${WORD_CHARS}]+)`;
// El segmento final no admite espacios genéricos: las rutas con espacios se
// resuelven solo contra las rutas normalizadas conocidas de `AgentState.files`.
const FINAL_SEGMENT = NO_SPACE_SEGMENT;
const PREFIXED_PATH = `(?:[A-Za-z]:[\\\\/]|\\.{1,2}[\\\\/]|[\\\\/])(?:${SPACED_SEGMENT}[\\\\/])*${FINAL_SEGMENT}`;
const RELATIVE_PATH = `${NO_SPACE_SEGMENT}[\\\\/](?:${SPACED_SEGMENT}[\\\\/])*${FINAL_SEGMENT}`;
const PATH_CANDIDATE_PATTERN = new RegExp(`(?:${PREFIXED_PATH}|${RELATIVE_PATH})`, 'gu');

interface PathCandidate {
  readonly start: number;
  readonly end: number;
  readonly path: string;
}

interface KnownPathMatcher {
  readonly path: string;
  readonly pattern: RegExp;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPathBoundaryBefore(text: string, start: number): boolean {
  if (start <= 0) return true;
  const before = text[start - 1];
  if (/\s/.test(before)) return true;
  if (/[\p{L}\p{N}]/u.test(before)) return false;
  return !/[A-Za-z0-9+._\-:/%\\]/.test(before);
}

function isPathBoundaryAfter(text: string, end: number): boolean {
  if (end >= text.length) return true;
  const next = text[end];
  if (/[\p{L}\p{N}_/\\-]/u.test(next)) return false;
  if (next === '.' && end + 1 < text.length && /[\p{L}\p{N}]/u.test(text[end + 1])) return false;
  return true;
}

function sameDimensions(a: TerminalDimensions | undefined, b: TerminalDimensions): boolean {
  return !!a && a.cols === b.cols && a.rows === b.rows;
}

/**
 * Área de xterm con estados idle/loading/active/error y herramientas de U3:
 * búsqueda con SearchAddon, rutas de proyecto confinadas con overlay enfocable,
 * exportación en texto plano desde el buffer normal de xterm, copia de selección
 * y limpieza. No detiene la sesión PTY al destruirse, no persiste la salida y
 * no realiza peticiones HTTP.
 */
@Component({
  selector: 'app-terminal-xterm-area',
  standalone: true,
  template: `
    <main
      class="agent-terminal-area flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0f172a]"
      aria-label="Salida de la terminal"
      data-testid="terminal-xterm-area"
    >
      @switch (state()) {
        @case ('idle') {
          <div
            class="flex flex-1 flex-col items-center justify-center gap-1 p-4 text-center text-xs text-slate-300"
            data-testid="terminal-xterm-idle"
          >
            <p class="m-0">{{ idleLine1 }}</p>
            <p class="m-0">{{ idleLine2 }}</p>
          </div>
        }
        @case ('loading') {
          <p
            role="status"
            aria-live="polite"
            class="m-0 flex items-center gap-2 p-3 text-xs text-slate-300"
            data-testid="terminal-xterm-loading"
          >
            <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
            {{ loadingText }}
          </p>
        }
        @case ('error') {
          <div
            class="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center text-xs text-slate-300"
            data-testid="terminal-xterm-error"
          >
            <p class="m-0">{{ errorUnavailable }}</p>
            <button
              type="button"
              class="btn px-2! text-[11px]!"
              data-testid="terminal-xterm-retry"
              (click)="emitRetry()"
            >
              {{ retryLabel }}
            </button>
          </div>
        }
        @case ('active') {
          <div class="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
            <div
              #mount
              class="agent-terminal-mount h-full min-h-0 w-full flex-1 p-1"
              data-testid="terminal-xterm-screen"
            ></div>
            <div
              #overlay
              class="pointer-events-none absolute inset-0 overflow-hidden"
              data-testid="terminal-path-overlay"
            >
              @for (link of pathLinks(); track link.key) {
                <button
                  type="button"
                  class="agent-terminal-path-link pointer-events-auto absolute m-0 border-0 bg-transparent p-0 text-transparent underline decoration-transparent focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                  [style.left.px]="link.left"
                  [style.top.px]="link.top"
                  [style.width.px]="link.width"
                  [style.height.px]="link.height"
                  [attr.aria-label]="link.path"
                  [attr.data-testid]="'terminal-path-link'"
                  [attr.data-path]="link.path"
                  (click)="openPath(link.path)"
                  (keydown.enter)="openPathFromKey($event, link.path)"
                  (keydown.space)="openPathFromKey($event, link.path)"
                >
                  <span class="sr-only">{{ link.path }}</span>
                </button>
              }
            </div>
          </div>
        }
      }
    </main>
  `,
})
export class TerminalXtermAreaComponent implements AfterViewChecked, OnDestroy {
  readonly state = input<TerminalAreaState>('idle');
  readonly sessionActive = input<boolean>(false);
  readonly buffer = input<string>('');
  readonly projectRoot = input<string | null>(null);
  readonly files = input<readonly TerminalFile[]>([]);
  readonly retry = output<void>();
  readonly commandSubmitted = output<string>();
  readonly terminalInput = output<string>();
  readonly resized = output<TerminalDimensions>();
  readonly searchStateChange = output<TerminalSearchState>();
  readonly actionResult = output<TerminalActionResult>();
  readonly pathOpen = output<string>();

  protected readonly idleLine1 = TERMINAL_COPY.idleLine1;
  protected readonly idleLine2 = TERMINAL_COPY.idleLine2;
  protected readonly loadingText = TERMINAL_COPY.loading;
  protected readonly errorUnavailable = TERMINAL_COPY.errorUnavailable;
  protected readonly retryLabel = TERMINAL_COPY.retry;
  protected readonly pathLinks = signal<readonly TerminalPathLink[]>([]);

  /** Rutas normalizadas de `files` con su patrón precompilado; se recalcula solo si cambian `files` o `projectRoot`. */
  private readonly knownPaths = computed<readonly KnownPathMatcher[]>(() => {
    const root = this.projectRoot();
    const files = this.files();
    if (typeof root !== 'string' || root.trim() === '' || !Array.isArray(files) || files.length === 0) return [];
    const entries: KnownPathMatcher[] = [];
    const seen = new Set<string>();
    const normalizedRoot = normalizeProjectPath(root);
    const rootPrefix = normalizedRoot ? `${escapeRegExp(normalizedRoot).replace(/\//g, '[\\\\/]+')}[\\\\/]+` : '';
    for (const file of files) {
      if (!file || typeof file.path !== 'string') continue;
      const normalized = normalizeProjectPath(file.path);
      if (!normalized || seen.has(normalized) || !isProjectPathConfined(normalized, root)) continue;
      seen.add(normalized);
      const escaped = escapeRegExp(normalized).replace(/\//g, '[\\\\/]+');
      const prefix = rootPrefix ? `(?:${rootPrefix})?` : '';
      entries.push({
        path: normalized,
        pattern: new RegExp(`(?:\\.[\\\\/])?${prefix}${escaped}`, 'gi'),
      });
    }
    return entries;
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly mount = viewChild<ElementRef<HTMLDivElement>>('mount');
  private readonly overlay = viewChild<ElementRef<HTMLDivElement>>('overlay');
  private terminal?: Terminal;
  private fitAddon?: FitAddon;
  private searchAddon?: SearchAddon;
  private searchResultsListener?: IDisposable;
  private terminalListeners: IDisposable[] = [];
  private mountElement?: HTMLDivElement;
  private resizeObserver?: ResizeObserver;
  private windowResizeListener?: () => void;
  private lastDimensions?: TerminalDimensions;
  private emittedDimensions?: TerminalDimensions;
  private currentLine = '';
  private lastBuffer = '';
  private currentSearchTerm = '';
  private searchResultCount = 0;
  private searchCurrentIndex: number | null = null;
  private searchErrorMessage: string | null = null;
  private lastOverlayProjectRoot: string | null | undefined = undefined;
  private lastOverlayKnownPaths: readonly KnownPathMatcher[] | null | undefined = undefined;
  private openTimers: number[] = [];

  ngAfterViewChecked(): void {
    if (this.state() !== 'active') {
      this.disposeTerminal();
      return;
    }
    const element = this.mount()?.nativeElement;
    if (!element) {
      this.disposeTerminal();
      return;
    }
    if (!this.terminal || this.mountElement !== element) {
      this.disposeTerminal();
      this.createTerminal(element);
    }
    this.syncBuffer(this.buffer());
    const root = this.projectRoot();
    const knownPaths = this.knownPaths();
    if (root !== this.lastOverlayProjectRoot || knownPaths !== this.lastOverlayKnownPaths) {
      this.lastOverlayProjectRoot = root;
      this.lastOverlayKnownPaths = knownPaths;
      queueMicrotask(() => {
        if (this.state() === 'active') this.refreshPathOverlay();
      });
    }
  }

  ngOnDestroy(): void {
    this.disposeTerminal();
  }

  /** Últimas dimensiones conocidas del xterm (o estimación del área visible antes de abrirlo). */
  dimensions(): TerminalDimensions {
    if (this.terminal) return { cols: this.terminal.cols, rows: this.terminal.rows };
    if (this.lastDimensions) return this.lastDimensions;
    return this.estimateDimensions();
  }

  writeOutput(data: string): void {
    if (!this.terminal || typeof data !== 'string' || !data) return;
    this.terminal.write(data);
    this.lastBuffer += data;
  }

  insertCommand(command: string): void {
    if (!this.terminal || typeof command !== 'string') return;
    this.terminal.input(command);
    this.terminal.focus();
  }

  focusTerminal(): void {
    this.terminal?.focus();
  }

  /** Reajusta xterm con FitAddon al contenedor actual (p. ej. tras mover la ventana a PiP o redimensionar la ventana PiP). */
  refit(): void {
    this.fitTerminal(false);
  }

  handleInput(data: string): void {
    if (typeof data !== 'string' || data.length === 0) return;
    this.terminalInput.emit(data);
    for (const char of data) {
      if (char === '\r' || char === '\n') {
        if (this.currentLine.trim() !== '') this.commandSubmitted.emit(this.currentLine);
        this.currentLine = '';
      } else if (char === '\u007f' || char === '\b') {
        this.currentLine = this.currentLine.slice(0, -1);
      } else if (char >= ' ' && char !== '\u007f') {
        this.currentLine += char;
      }
    }
  }

  // ---------- Búsqueda ----------

  applySearch(term: string): void {
    const query = typeof term === 'string' ? term : '';
    this.currentSearchTerm = query;
    if (!this.terminal || !this.searchAddon) {
      this.searchResultCount = 0;
      this.searchCurrentIndex = null;
      this.searchErrorMessage = query.length > 0 ? SEARCH_ERROR_MESSAGE : null;
      this.emitSearchState();
      return;
    }
    try {
      if (query.length === 0) {
        this.searchAddon.clearDecorations();
        this.terminal.clearSelection();
        this.searchResultCount = 0;
        this.searchCurrentIndex = null;
        this.searchErrorMessage = null;
        this.emitSearchState();
        return;
      }
      this.searchErrorMessage = null;
      this.terminal.clearSelection();
      this.searchAddon.clearDecorations();
      this.searchAddon.findNext(query, this.searchOptions());
    } catch {
      this.failSearch();
    }
  }

  nextMatch(): void {
    if (!this.currentSearchTerm || !this.searchAddon || !this.terminal) {
      this.emitSearchState();
      return;
    }
    try {
      this.searchAddon.findNext(this.currentSearchTerm, this.searchOptions());
    } catch {
      this.failSearch();
    }
  }

  previousMatch(): void {
    if (!this.currentSearchTerm || !this.searchAddon || !this.terminal) {
      this.emitSearchState();
      return;
    }
    try {
      this.searchAddon.findPrevious(this.currentSearchTerm, this.searchOptions());
    } catch {
      this.failSearch();
    }
  }

  resetSearch(): void {
    this.currentSearchTerm = '';
    this.searchResultCount = 0;
    this.searchCurrentIndex = null;
    this.searchErrorMessage = null;
    if (this.searchAddon) {
      try {
        this.searchAddon.clearDecorations();
      } catch {
        /* el addon puede no estar activo */
      }
    }
    if (this.terminal) {
      try {
        this.terminal.clearSelection();
      } catch {
        /* la terminal puede estar en transición */
      }
    }
    this.emitSearchState();
  }

  closeSearch(): void {
    this.resetSearch();
    this.terminal?.focus();
  }

  // ---------- Herramientas ----------

  dispatch(command: TerminalToolActionKind): void {
    if (command === 'export') this.exportBuffer();
    else if (command === 'copy') this.copySelection();
    else if (command === 'clear') this.clearTerminal();
  }

  exportBuffer(): void {
    try {
      const text = this.plainBufferText();
      if (text === null) throw new Error('terminal no disponible');
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = exportBufferFileName(new Date());
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      queueMicrotask(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          /* limpieza puntual best-effort */
        }
      });
      this.actionResult.emit({ kind: 'export', status: 'success', message: null });
    } catch {
      this.actionResult.emit({ kind: 'export', status: 'error', message: null });
    }
  }

  /** Texto plano del buffer normal (viewport + scrollback) sin secuencias de escape. */
  private plainBufferText(): string | null {
    const terminal = this.terminal;
    if (!terminal) return null;
    const buffer = terminal.buffer?.normal ?? terminal.buffer?.active;
    if (!buffer) return null;
    const lines: string[] = [];
    for (let index = 0; index < buffer.length; index += 1) {
      const line = buffer.getLine(index);
      lines.push(line ? line.translateToString(true) : '');
    }
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
    return lines.join('\n');
  }

  copySelection(): void {
    let selection = '';
    try {
      selection = this.terminal?.getSelection() ?? '';
    } catch {
      selection = '';
    }
    if (typeof selection !== 'string' || selection.trim() === '') {
      this.actionResult.emit({ kind: 'copy', status: 'no-selection', message: null });
      return;
    }
    let clipboard: Clipboard | undefined;
    try {
      clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    } catch {
      clipboard = undefined;
    }
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      this.actionResult.emit({ kind: 'copy', status: 'error', message: null });
      return;
    }
    try {
      Promise.resolve(clipboard.writeText(selection)).then(
        () => this.actionResult.emit({ kind: 'copy', status: 'success', message: null }),
        () => this.actionResult.emit({ kind: 'copy', status: 'error', message: null }),
      );
    } catch {
      this.actionResult.emit({ kind: 'copy', status: 'error', message: null });
    }
  }

  clearTerminal(): void {
    try {
      if (!this.terminal) throw new Error('terminal no disponible');
      this.terminal.clear();
      this.lastBuffer = this.buffer();
      this.pathLinks.set([]);
      if (this.searchAddon) {
        try {
          this.searchAddon.clearDecorations();
        } catch {
          /* sin decoraciones activas */
        }
      }
      if (this.currentSearchTerm !== '' || this.searchResultCount > 0 || this.searchCurrentIndex !== null) {
        this.searchResultCount = 0;
        this.searchCurrentIndex = null;
        this.searchErrorMessage = null;
        this.emitSearchState();
      }
      this.actionResult.emit({ kind: 'clear', status: 'success', message: null });
    } catch {
      this.actionResult.emit({ kind: 'clear', status: 'error', message: null });
    }
  }

  protected emitRetry(): void {
    this.retry.emit();
  }

  protected openPath(path: string): void {
    if (typeof path !== 'string' || path === '') return;
    this.pathOpen.emit(path);
  }

  protected openPathFromKey(event: Event, path: string): void {
    event.preventDefault();
    event.stopPropagation();
    this.openPath(path);
  }

  private createTerminal(element: HTMLDivElement): void {
    const terminal = new Terminal({
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Cascadia Mono", monospace',
      fontSize: 13,
      lineHeight: 1.15,
      cursorBlink: true,
      scrollback: 5000,
      convertEol: false,
      // SearchAddon usa decoraciones (API propuesta de xterm) para resaltar y contar coincidencias.
      allowProposedApi: true,
      theme: {
        background: '#0f172a',
        foreground: '#e2e8f0',
        cursor: '#93c5fd',
        selectionBackground: '#334155',
      },
    });
    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    this.openTimers = [];
    const hostWindow = typeof window !== 'undefined' ? (window as unknown as { setTimeout?: typeof setTimeout }) : null;
    const originalSetTimeout = hostWindow?.setTimeout;
    if (hostWindow && typeof originalSetTimeout === 'function') {
      hostWindow.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
        const id = originalSetTimeout.call(window, handler, timeout, ...args);
        this.openTimers.push(id as unknown as number);
        return id;
      }) as typeof setTimeout;
    }
    try {
      terminal.open(element);
    } finally {
      if (hostWindow && originalSetTimeout) hostWindow.setTimeout = originalSetTimeout;
    }
    terminal.onData((data) => this.handleInput(data));
    try {
      const searchAddon = new SearchAddon();
      terminal.loadAddon(searchAddon);
      this.searchAddon = searchAddon;
      this.searchResultsListener = searchAddon.onDidChangeResults((event) => this.handleSearchResults(event));
    } catch {
      this.searchAddon = undefined;
      this.searchResultsListener = undefined;
    }
    this.terminal = terminal;
    this.fitAddon = fitAddon;
    this.mountElement = element;
    this.lastBuffer = '';
    this.emittedDimensions = undefined;
    this.currentSearchTerm = '';
    this.searchResultCount = 0;
    this.searchCurrentIndex = null;
    this.searchErrorMessage = null;
    this.terminalListeners = [
      terminal.onWriteParsed(() => this.refreshPathOverlay()),
      terminal.onScroll(() => this.refreshPathOverlay()),
      terminal.onResize(() => this.refreshPathOverlay()),
    ];
    this.fitTerminal(true);
    this.observeContainer(element);
  }

  private observeContainer(element: HTMLDivElement): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.fitTerminal(false));
      this.resizeObserver.observe(element);
    }
    if (typeof window !== 'undefined') {
      this.windowResizeListener = () => this.fitTerminal(false);
      window.addEventListener('resize', this.windowResizeListener);
    }
  }

  private fitTerminal(forceEmit: boolean): void {
    const terminal = this.terminal;
    if (!terminal || !this.fitAddon) return;
    try {
      this.fitAddon.fit();
    } catch {
      /* el contenedor puede no tener medidas durante la transición */
      return;
    }
    const dimensions: TerminalDimensions = { cols: terminal.cols, rows: terminal.rows };
    this.lastDimensions = dimensions;
    if (!forceEmit && sameDimensions(this.emittedDimensions, dimensions)) return;
    this.emittedDimensions = dimensions;
    this.resized.emit(dimensions);
  }

  private estimateDimensions(): TerminalDimensions {
    const area = this.host.nativeElement.querySelector<HTMLElement>('[data-testid="terminal-xterm-area"]');
    const rect = area?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return DEFAULT_DIMENSIONS;
    const cols = clamp(Math.floor((rect.width - MOUNT_PADDING) / FALLBACK_CELL_WIDTH), MIN_COLS, MAX_COLS);
    const rows = clamp(Math.floor((rect.height - MOUNT_PADDING) / FALLBACK_CELL_HEIGHT), MIN_ROWS, MAX_ROWS);
    return { cols, rows };
  }

  private disposeTerminal(): void {
    const hadSearch =
      this.currentSearchTerm !== '' ||
      this.searchResultCount > 0 ||
      this.searchCurrentIndex !== null ||
      this.searchErrorMessage !== null;
    for (const listener of this.terminalListeners) {
      try {
        listener.dispose();
      } catch {
        /* listener ya liberado */
      }
    }
    this.terminalListeners = [];
    if (this.searchResultsListener) {
      try {
        this.searchResultsListener.dispose();
      } catch {
        /* listener ya liberado */
      }
      this.searchResultsListener = undefined;
    }
    if (this.searchAddon) {
      try {
        this.searchAddon.clearDecorations();
      } catch {
        /* el addon puede estar en transición de cierre */
      }
    }
    this.searchAddon = undefined;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
    if (this.windowResizeListener && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.windowResizeListener);
      this.windowResizeListener = undefined;
    }
    for (const timerId of this.openTimers) {
      try {
        clearTimeout(timerId);
      } catch {
        /* temporizador ya ejecutado */
      }
    }
    this.openTimers = [];
    if (this.terminal) {
      try {
        this.terminal.dispose();
      } catch {
        /* terminal ya liberado */
      }
      this.terminal = undefined;
    }
    this.fitAddon = undefined;
    this.mountElement = undefined;
    this.emittedDimensions = undefined;
    this.lastBuffer = '';
    this.lastOverlayProjectRoot = undefined;
    this.lastOverlayKnownPaths = undefined;
    if (this.pathLinks().length > 0) this.pathLinks.set([]);
    this.currentSearchTerm = '';
    this.searchResultCount = 0;
    this.searchCurrentIndex = null;
    this.searchErrorMessage = null;
    if (hadSearch) this.emitSearchState();
  }

  private syncBuffer(value: string): void {
    if (!this.terminal || typeof value !== 'string' || value === this.lastBuffer) return;
    if (value.startsWith(this.lastBuffer)) {
      this.terminal.write(value.slice(this.lastBuffer.length));
    } else {
      this.terminal.reset();
      this.terminal.write(value);
    }
    this.lastBuffer = value;
  }

  private searchOptions() {
    return {
      caseSensitive: false,
      regex: false,
      wholeWord: false,
      incremental: false,
      decorations: {
        matchBackground: '#334155',
        matchBorder: '#60a5fa',
        matchOverviewRuler: '#60a5fa',
        activeMatchBackground: '#93c5fd',
        activeMatchBorder: '#bfdbfe',
        activeMatchColorOverviewRuler: '#bfdbfe',
      },
    };
  }

  private handleSearchResults(event: { readonly resultIndex: number; readonly resultCount: number }): void {
    const count =
      typeof event.resultCount === 'number' && Number.isFinite(event.resultCount) && event.resultCount > 0
        ? Math.floor(event.resultCount)
        : 0;
    this.searchResultCount = count;
    this.searchCurrentIndex =
      count > 0 && typeof event.resultIndex === 'number' && event.resultIndex >= 0
        ? Math.floor(event.resultIndex) + 1
        : null;
    this.searchErrorMessage = null;
    this.emitSearchState();
  }

  private failSearch(): void {
    this.searchResultCount = 0;
    this.searchCurrentIndex = null;
    this.searchErrorMessage = SEARCH_ERROR_MESSAGE;
    this.emitSearchState();
  }

  private emitSearchState(): void {
    this.searchStateChange.emit({
      resultCount: this.searchResultCount,
      currentIndex: this.searchCurrentIndex,
      errorMessage: this.searchErrorMessage,
    });
  }

  private collectPathCandidates(text: string, root: string, knownPaths: readonly KnownPathMatcher[]): PathCandidate[] {
    const candidates: PathCandidate[] = [];
    const add = (token: string, start: number, end: number, resolved: string | null): void => {
      if (!resolved || token === '') return;
      if (!isPathBoundaryBefore(text, start) || !isPathBoundaryAfter(text, end)) return;
      if (!isProjectPathConfined(resolved, root)) return;
      candidates.push({ start, end, path: resolved });
    };
    PATH_CANDIDATE_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = PATH_CANDIDATE_PATTERN.exec(text)) !== null) {
      const token = match[0];
      const start = match.index;
      add(token, start, start + token.length, resolveProjectLink(token, root));
    }
    for (const entry of knownPaths) {
      entry.pattern.lastIndex = 0;
      let fileMatch: RegExpExecArray | null;
      while ((fileMatch = entry.pattern.exec(text)) !== null) {
        const token = fileMatch[0];
        const start = fileMatch.index;
        add(token, start, start + token.length, entry.path);
      }
    }
    candidates.sort((a, b) => a.start - b.start || b.end - a.end);
    const accepted: PathCandidate[] = [];
    for (const candidate of candidates) {
      if (accepted.some((existing) => candidate.start < existing.end && candidate.end > existing.start)) continue;
      accepted.push(candidate);
    }
    return accepted;
  }

  private refreshPathOverlay(): void {
    const terminal = this.terminal;
    const root = this.projectRoot();
    if (!terminal || this.state() !== 'active' || typeof root !== 'string' || root.trim() === '') {
      if (this.pathLinks().length > 0) this.pathLinks.set([]);
      return;
    }
    const rows = terminal.rows;
    const viewportY = terminal.buffer.active.viewportY;
    let cellWidth = FALLBACK_CELL_WIDTH;
    let cellHeight = FALLBACK_CELL_HEIGHT;
    let offsetX = 0;
    let offsetY = 0;
    const screen = this.mountElement?.querySelector<HTMLElement>('.xterm-screen');
    if (screen) {
      const rect = screen.getBoundingClientRect();
      if (rect.width > 0 && terminal.cols > 0) cellWidth = rect.width / terminal.cols;
      if (rect.height > 0 && rows > 0) cellHeight = rect.height / rows;
      const overlayRect = this.overlay()?.nativeElement.getBoundingClientRect();
      if (overlayRect && (rect.width > 0 || rect.height > 0)) {
        offsetX = rect.left - overlayRect.left;
        offsetY = rect.top - overlayRect.top;
      }
    }
    const links: TerminalPathLink[] = [];
    const seen = new Set<string>();
    const knownPaths = this.knownPaths();
    for (let row = 0; row < rows; row += 1) {
      const line = terminal.buffer.active.getLine(viewportY + row);
      if (!line) continue;
      const text = line.translateToString(true);
      if (!text) continue;
      for (const candidate of this.collectPathCandidates(text, root, knownPaths)) {
        const key = `${row}:${candidate.start}:${candidate.path}`;
        if (seen.has(key)) continue;
        seen.add(key);
        links.push({
          key,
          path: candidate.path,
          left: offsetX + candidate.start * cellWidth,
          top: offsetY + row * cellHeight,
          width: Math.max(cellWidth, (candidate.end - candidate.start) * cellWidth),
          height: cellHeight,
        });
      }
    }
    this.pathLinks.set(links);
  }
}
