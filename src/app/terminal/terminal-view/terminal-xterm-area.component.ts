import { AfterViewChecked, Component, ElementRef, OnDestroy, inject, input, output, viewChild } from '@angular/core';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { TERMINAL_COPY } from './terminal-api.models';

export type TerminalAreaState = 'idle' | 'loading' | 'active' | 'error';

export interface TerminalDimensions {
  readonly cols: number;
  readonly rows: number;
}

const DEFAULT_DIMENSIONS: TerminalDimensions = { cols: 100, rows: 30 };
const FALLBACK_CELL_WIDTH = 7.8;
const FALLBACK_CELL_HEIGHT = 14.95;
const MOUNT_PADDING = 8;
const MIN_COLS = 2;
const MAX_COLS = 500;
const MIN_ROWS = 1;
const MAX_ROWS = 300;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function sameDimensions(a: TerminalDimensions | undefined, b: TerminalDimensions): boolean {
  return !!a && a.cols === b.cols && a.rows === b.rows;
}

/**
 * Área base de xterm con estados idle/loading/active/error. No detiene la sesión
 * PTY al destruirse ni persiste la salida.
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
          <div
            #mount
            class="agent-terminal-mount h-full min-h-0 w-full flex-1 p-1"
            data-testid="terminal-xterm-screen"
          ></div>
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
  readonly retry = output<void>();
  readonly commandSubmitted = output<string>();
  readonly terminalInput = output<string>();
  readonly resized = output<TerminalDimensions>();

  protected readonly idleLine1 = TERMINAL_COPY.idleLine1;
  protected readonly idleLine2 = TERMINAL_COPY.idleLine2;
  protected readonly loadingText = TERMINAL_COPY.loading;
  protected readonly errorUnavailable = TERMINAL_COPY.errorUnavailable;
  protected readonly retryLabel = TERMINAL_COPY.retry;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly mount = viewChild<ElementRef<HTMLDivElement>>('mount');
  private terminal?: Terminal;
  private fitAddon?: FitAddon;
  private mountElement?: HTMLDivElement;
  private resizeObserver?: ResizeObserver;
  private windowResizeListener?: () => void;
  private lastDimensions?: TerminalDimensions;
  private emittedDimensions?: TerminalDimensions;
  private currentLine = '';
  private lastBuffer = '';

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

  protected emitRetry(): void {
    this.retry.emit();
  }

  private createTerminal(element: HTMLDivElement): void {
    const terminal = new Terminal({
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Cascadia Mono", monospace',
      fontSize: 13,
      lineHeight: 1.15,
      cursorBlink: true,
      scrollback: 5000,
      convertEol: false,
      theme: {
        background: '#0f172a',
        foreground: '#e2e8f0',
        cursor: '#93c5fd',
        selectionBackground: '#334155',
      },
    });
    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(element);
    terminal.onData((data) => this.handleInput(data));
    this.terminal = terminal;
    this.fitAddon = fitAddon;
    this.mountElement = element;
    this.lastBuffer = '';
    this.emittedDimensions = undefined;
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
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
    if (this.windowResizeListener && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.windowResizeListener);
      this.windowResizeListener = undefined;
    }
    if (this.terminal) {
      this.terminal.dispose();
      this.terminal = undefined;
    }
    this.fitAddon = undefined;
    this.mountElement = undefined;
    this.emittedDimensions = undefined;
    this.lastBuffer = '';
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
}
