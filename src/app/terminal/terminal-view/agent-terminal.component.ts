import { HttpClient } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { Subscription, firstValueFrom } from 'rxjs';

import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { adaptTerminalInfo } from '../../cli/models/launch.models';
import { ConfirmationDialogComponent } from '../../shared/confirmation-dialog/confirmation-dialog.component';

/**
 * Terminal embebida del agente sobre el PTY del backend (`/api/agent/*`).
 * La sesión persiste en el servidor aunque la vista se oculte; el componente
 * solo posee la emulación xterm, el buffer y los controles de la sesión.
 */
@Component({
  selector: 'app-agent-terminal',
  standalone: true,
  imports: [ConfirmationDialogComponent],
  template: `
    <section
      #windowEl
      class="agent-terminal-window fixed start-3.5 bottom-3.5 z-50 flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-[0_12px_32px_rgb(16_24_40/20%)]"
      [class.is-minimized]="minimized()"
      [class.is-maximized]="maximized()"
      [class.is-dragged]="!maximized() && !!position()"
      [style.left.px]="maximized() ? null : position()?.x"
      [style.top.px]="maximized() ? null : position()?.y"
      [style.width.px]="maximized() ? null : size()?.width"
      [style.height.px]="maximized() || minimized() ? null : size()?.height"
      data-testid="agent-terminal"
      role="dialog"
      aria-labelledby="agent-terminal-heading"
      aria-modal="false"
    >
      <div
        class="flex min-w-0 flex-wrap items-center gap-2 border-b border-border bg-panel px-3 py-2 select-none"
        [class.cursor-move]="!maximized()"
        [class.cursor-default]="maximized()"
        data-testid="agent-terminal-header"
        (pointerdown)="startDrag($event)"
      >
        <h2 id="agent-terminal-heading" class="m-0 flex items-center gap-1.5 text-xs font-semibold">
          <i class="fa-solid fa-robot text-brand" aria-hidden="true"></i>
          Terminal del agente
        </h2>
        <span
          data-testid="agent-terminal-status"
          class="agent-terminal-status inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
          [class.is-running]="running() && !busy() && available()"
          [class.is-busy]="busy()"
          [class.is-offline]="!available()"
          role="status"
          >{{ statusLabel() }}</span
        >
        <button
          type="button"
          class="btn px-2! text-[11px]!"
          data-testid="agent-terminal-doctor"
          aria-label="Ejecutar aidlc --doctor"
          [attr.title]="doctorTitle()"
          [disabled]="!available() || !running() || busy() || !token()"
          (click)="runDoctor()"
        >
          <i class="fa-solid fa-stethoscope" aria-hidden="true"></i>
          aidlc --doctor
        </button>
        <div class="ms-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="btn px-2!"
            data-testid="agent-terminal-start"
            aria-label="Iniciar terminal del agente"
            title="Iniciar terminal del agente"
            [disabled]="!available() || running() || busy() || !token()"
            (click)="start()"
          >
            <i class="fa-solid fa-play" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            class="btn px-2!"
            data-testid="agent-terminal-stop"
            aria-label="Detener terminal del agente"
            title="Detener terminal del agente"
            [disabled]="!running() || busy() || !token()"
            (click)="stop()"
          >
            <i class="fa-solid fa-stop" aria-hidden="true"></i>
          </button>
          <span class="h-5 w-px bg-border" aria-hidden="true"></span>
          <button
            type="button"
            class="btn px-2!"
            data-testid="agent-terminal-minimize"
            [attr.aria-label]="minimized() ? 'Restaurar terminal del agente' : 'Minimizar terminal del agente'"
            [attr.title]="minimized() ? 'Restaurar terminal del agente' : 'Minimizar terminal del agente'"
            (click)="toggleMinimized()"
          >
            <i
              class="fa-solid"
              [class.fa-chevron-up]="minimized()"
              [class.fa-minus]="!minimized()"
              aria-hidden="true"
            ></i>
          </button>
          <button
            type="button"
            class="btn px-2!"
            data-testid="agent-terminal-maximize"
            [attr.aria-label]="
              maximized() ? 'Restaurar tamaño de la terminal del agente' : 'Maximizar terminal del agente'
            "
            [attr.title]="maximized() ? 'Restaurar tamaño de la terminal del agente' : 'Maximizar terminal del agente'"
            (click)="toggleMaximized()"
          >
            <i
              class="fa-solid"
              [class.fa-compress]="maximized()"
              [class.fa-expand]="!maximized()"
              aria-hidden="true"
            ></i>
          </button>
          <button
            type="button"
            class="btn px-2!"
            data-testid="agent-terminal-close"
            aria-label="Cerrar terminal del agente"
            title="Cerrar terminal del agente"
            (click)="requestClose()"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      @if (!minimized() && error()) {
        <p
          role="alert"
          data-testid="agent-terminal-error"
          class="m-0 flex items-center gap-1.5 border-b border-border px-3 py-2 text-xs text-red"
        >
          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          {{ error() }}
        </p>
      }
      <div
        #mount
        class="agent-terminal-mount min-h-0 w-full flex-1 overflow-hidden bg-[#0f172a] p-1"
        data-testid="agent-terminal-screen"
        aria-label="Pantalla de la terminal del agente"
        [hidden]="minimized()"
      ></div>
      @if (!maximized() && !minimized()) {
        <span
          class="agent-terminal-resize"
          data-testid="agent-terminal-resize"
          role="separator"
          aria-label="Redimensionar terminal del agente"
          title="Arrastra para cambiar el tamaño"
          (pointerdown)="startResize($event)"
        ></span>
      }
      @if (closeConfirmOpen()) {
        <app-confirmation-dialog
          title="Cerrar terminal del agente"
          [message]="closeConfirmMessage()"
          confirmLabel="Cerrar"
          (cancelled)="closeConfirmOpen.set(false)"
          (confirmed)="confirmClose()"
        />
      }
    </section>
  `,
})
export class AgentTerminalComponent implements AfterViewInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly viewerData = inject(ViewerDataService);
  private readonly destroyRef = inject(DestroyRef);
  // El ciclo de vida de la sesión PTY es del backend; este componente solo
  // libera xterm y sus suscripciones al destruirse.

  readonly token = input<string>('');
  readonly closed = output<void>();

  private readonly mount = viewChild<ElementRef<HTMLDivElement>>('mount');
  private readonly windowEl = viewChild<ElementRef<HTMLElement>>('windowEl');
  private readonly availableState = signal(true);
  private readonly runningState = signal(false);
  private readonly busyState = signal(false);
  private readonly minimizedState = signal(false);
  private readonly maximizedState = signal(false);
  private readonly positionState = signal<{ x: number; y: number } | null>(null);
  private readonly sizeState = signal<{ width: number; height: number } | null>(null);
  readonly error = signal('');
  protected readonly closeConfirmOpen = signal(false);
  protected readonly available = this.availableState.asReadonly();
  protected readonly running = this.runningState.asReadonly();
  protected readonly busy = this.busyState.asReadonly();
  protected readonly minimized = this.minimizedState.asReadonly();
  protected readonly maximized = this.maximizedState.asReadonly();
  protected readonly position = this.positionState.asReadonly();
  protected readonly size = this.sizeState.asReadonly();
  protected readonly statusLabel = computed(() => {
    if (!this.available()) return 'node-pty no disponible';
    if (this.busy()) return 'conectando…';
    return this.running() ? 'ejecutando' : 'detenida';
  });
  protected readonly closeConfirmMessage = computed(() => {
    const status = this.statusLabel();
    if (!this.available()) {
      return `Estado: ${status}. La terminal no está disponible; puedes cerrar el panel sin afectar al proyecto.`;
    }
    if (this.busy()) {
      return `Estado: ${status}. Si cierras el panel, la conexión continuará en segundo plano.`;
    }
    if (this.running()) {
      return `Estado: ${status}. Si cierras el panel, la sesión seguirá activa en el servidor y podrás retomarla al volver a abrir la terminal.`;
    }
    return `Estado: ${status}. La sesión está detenida; puedes cerrar el panel o volver a abrirlo desde la barra de herramientas.`;
  });
  protected readonly doctorTitle = computed(() =>
    this.running()
      ? 'Ejecutar aidlc --doctor en la terminal'
      : 'Inicia la terminal del agente para ejecutar aidlc --doctor',
  );

  private terminal?: Terminal;
  private fitAddon?: FitAddon;
  private resizeObserver?: ResizeObserver;
  private events?: Subscription;
  private inputChain: Promise<unknown> = Promise.resolve();
  private fitFrame: number | undefined;
  private dragState: { pointerId: number; offsetX: number; offsetY: number; width: number; height: number } | null =
    null;
  private resizeState: {
    pointerId: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null = null;

  ngAfterViewInit(): void {
    const element = this.mount()?.nativeElement;
    if (!element) return;
    this.terminal = new Terminal({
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
    this.fitAddon = new FitAddon();
    this.terminal.loadAddon(this.fitAddon);
    this.terminal.open(element);
    this.fitToScreen(false);
    this.terminal.onData((data) => this.queueInput(data));
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.scheduleFit());
      this.resizeObserver.observe(element);
    }
    this.loadInfo();
    this.events = this.viewerData.subscribeEvents().subscribe({
      next: (event) => {
        if (event.type !== 'agent') return;
        if (event['event'] === 'data' && typeof event['data'] === 'string') {
          this.terminal?.write(event['data']);
        } else if (event['event'] === 'state' && event['info'] && typeof event['info'] === 'object') {
          this.applyInfo(event['info']);
        }
      },
      error: () => {
        /* el SSE reconecta por su cuenta */
      },
    });
  }

  ngOnDestroy(): void {
    this.stopDrag();
    this.stopResize();
    if (this.fitFrame !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.fitFrame);
      this.fitFrame = undefined;
    }
    this.resizeObserver?.disconnect();
    this.events?.unsubscribe();
    this.terminal?.dispose();
  }

  private loadInfo(): void {
    this.http
      .get<{ info?: unknown; buffer?: unknown }>('/api/agent')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.applyInfo(response?.info);
          if (typeof response?.buffer === 'string' && response.buffer && this.terminal) {
            this.terminal.write(response.buffer);
          }
        },
        error: () => {
          this.error.set('No se pudo conectar con la terminal del agente.');
          this.availableState.set(false);
        },
      });
  }

  private applyInfo(raw: unknown): void {
    const info = adaptTerminalInfo(raw);
    this.availableState.set(info.available);
    this.runningState.set(info.running);
    if (!info.available && info.ptyError) {
      this.error.set(`node-pty no está disponible: ${info.ptyError}`);
    }
  }

  protected toggleMinimized(): void {
    this.maximizedState.set(false);
    this.minimizedState.update((value) => !value);
    this.scheduleFit();
  }

  protected toggleMaximized(): void {
    this.minimizedState.set(false);
    this.maximizedState.update((value) => !value);
    this.scheduleFit();
  }

  protected startDrag(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea, [data-no-drag]')) return;
    const element = this.windowEl()?.nativeElement;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    this.dragState = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
    this.positionState.set({ x: Math.round(rect.left), y: Math.round(rect.top) });
    event.preventDefault();
    window.addEventListener('pointermove', this.onDragMove);
    window.addEventListener('pointerup', this.onDragEnd);
    window.addEventListener('pointercancel', this.onDragEnd);
  }

  private readonly onDragMove = (event: PointerEvent): void => {
    const drag = this.dragState;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const maxX = Math.max(0, window.innerWidth - drag.width);
    const maxY = Math.max(0, window.innerHeight - drag.height);
    this.positionState.set({
      x: Math.round(Math.min(Math.max(0, event.clientX - drag.offsetX), maxX)),
      y: Math.round(Math.min(Math.max(0, event.clientY - drag.offsetY), maxY)),
    });
  };

  private readonly onDragEnd = (event: PointerEvent): void => {
    if (this.dragState && event.pointerId !== this.dragState.pointerId) return;
    this.stopDrag();
  };

  private stopDrag(): void {
    this.dragState = null;
    window.removeEventListener('pointermove', this.onDragMove);
    window.removeEventListener('pointerup', this.onDragEnd);
    window.removeEventListener('pointercancel', this.onDragEnd);
  }

  protected startResize(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized() || this.minimized()) return;
    const element = this.windowEl()?.nativeElement;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    this.positionState.set({ x: Math.round(rect.left), y: Math.round(rect.top) });
    this.resizeState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
    };
    event.preventDefault();
    window.addEventListener('pointermove', this.onResizeMove);
    window.addEventListener('pointerup', this.onResizeEnd);
    window.addEventListener('pointercancel', this.onResizeEnd);
  }

  private readonly onResizeMove = (event: PointerEvent): void => {
    const resize = this.resizeState;
    if (!resize || event.pointerId !== resize.pointerId) return;
    const position = this.positionState() ?? { x: 0, y: 0 };
    const minWidth = Math.min(320, window.innerWidth);
    const minHeight = Math.min(180, window.innerHeight);
    const maxWidth = Math.max(minWidth, window.innerWidth - position.x);
    const maxHeight = Math.max(minHeight, window.innerHeight - position.y);
    const width = Math.round(Math.min(Math.max(minWidth, resize.startWidth + event.clientX - resize.startX), maxWidth));
    const height = Math.round(
      Math.min(Math.max(minHeight, resize.startHeight + event.clientY - resize.startY), maxHeight),
    );
    this.sizeState.set({ width, height });
  };

  private readonly onResizeEnd = (event: PointerEvent): void => {
    if (this.resizeState && event.pointerId !== this.resizeState.pointerId) return;
    this.stopResize();
    this.scheduleFit();
  };

  private stopResize(): void {
    this.resizeState = null;
    window.removeEventListener('pointermove', this.onResizeMove);
    window.removeEventListener('pointerup', this.onResizeEnd);
    window.removeEventListener('pointercancel', this.onResizeEnd);
  }

  @HostListener('window:resize')
  protected onWindowResize(): void {
    this.clampPosition();
  }

  private clampPosition(): void {
    const current = this.positionState();
    if (!current || this.maximized()) return;
    const element = this.windowEl()?.nativeElement;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const maxX = Math.max(0, window.innerWidth - rect.width);
    const maxY = Math.max(0, window.innerHeight - rect.height);
    this.positionState.set({
      x: Math.round(Math.min(Math.max(0, current.x), maxX)),
      y: Math.round(Math.min(Math.max(0, current.y), maxY)),
    });
  }

  protected runDoctor(): void {
    if (!this.token() || !this.running() || this.busy() || !this.available()) return;
    this.error.set('');
    this.terminal?.focus();
    this.queueInput('aidlc --doctor\r');
  }

  protected requestClose(): void {
    this.closeConfirmOpen.set(true);
  }

  protected confirmClose(): void {
    this.closeConfirmOpen.set(false);
    this.closed.emit();
  }

  private scheduleFit(): void {
    const fit = () => {
      this.fitFrame = undefined;
      this.clampPosition();
      this.fitToScreen(this.running());
    };
    if (typeof requestAnimationFrame === 'function') {
      if (this.fitFrame !== undefined) cancelAnimationFrame(this.fitFrame);
      this.fitFrame = requestAnimationFrame(fit);
    } else {
      setTimeout(fit, 0);
    }
  }

  protected start(): void {
    if (!this.token() || this.busy()) return;
    this.busyState.set(true);
    this.error.set('');
    this.terminal?.reset();
    this.http
      .post<{ info?: unknown }>(
        '/api/agent/start',
        { cols: this.terminal?.cols ?? 100, rows: this.terminal?.rows ?? 30 },
        { headers: { 'x-viewer-token': this.token() } },
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busyState.set(false);
          this.applyInfo(response?.info);
          if (this.minimizedState()) this.minimizedState.set(false);
          this.fitToScreen(this.running());
          this.terminal?.focus();
        },
        error: ({ error }: { error?: { detail?: string; title?: string } }) => {
          this.busyState.set(false);
          this.error.set(error?.detail || error?.title || 'No se pudo iniciar la terminal del agente.');
        },
      });
  }

  protected stop(): void {
    if (!this.token() || this.busy()) return;
    this.busyState.set(true);
    this.error.set('');
    this.http
      .post<{ info?: unknown }>('/api/agent/stop', {}, { headers: { 'x-viewer-token': this.token() } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busyState.set(false);
          this.applyInfo(response?.info);
        },
        error: ({ error }: { error?: { detail?: string; title?: string } }) => {
          this.busyState.set(false);
          this.error.set(error?.detail || error?.title || 'No se pudo detener la terminal del agente.');
        },
      });
  }

  private queueInput(data: string): void {
    if (!this.running() || !this.token()) return;
    this.inputChain = this.inputChain
      .then(() =>
        firstValueFrom(this.http.post('/api/agent/input', { data }, { headers: { 'x-viewer-token': this.token() } })),
      )
      .catch(() => {
        /* la salida de error del servidor se muestra por SSE */
      });
  }

  private fitToScreen(sendResize: boolean): void {
    try {
      this.fitAddon?.fit();
    } catch {
      return;
    }
    if (!sendResize || !this.token() || !this.terminal) return;
    void firstValueFrom(
      this.http
        .post(
          '/api/agent/resize',
          { cols: this.terminal.cols, rows: this.terminal.rows },
          { headers: { 'x-viewer-token': this.token() } },
        )
        .pipe(takeUntilDestroyed(this.destroyRef)),
    ).catch(() => {
      /* el redimensionado es best-effort */
    });
  }
}
