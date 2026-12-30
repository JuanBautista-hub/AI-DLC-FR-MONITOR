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
import {
  QUICK_COMMAND_GROUP_LABELS,
  QUICK_COMMAND_GROUP_ORDER,
  QUICK_COMMANDS,
  QuickCommand,
  QuickCommandGroup,
} from './quick-commands';
import { TERMINAL_LAUNCHERS, TerminalLauncher } from './terminal-launchers';

interface QuickCommandGroupView {
  readonly id: QuickCommandGroup;
  readonly label: string;
  readonly commands: readonly QuickCommand[];
}

interface DocumentPictureInPictureApi {
  readonly window: Window | null;
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

function documentPictureInPictureApi(): DocumentPictureInPictureApi | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi }).documentPictureInPicture;
}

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
      [class.is-pip]="poppedOut()"
      [class.is-dragged]="!maximized() && !poppedOut() && !!position()"
      [style.left.px]="maximized() || poppedOut() ? null : position()?.x"
      [style.top.px]="maximized() || poppedOut() ? null : position()?.y"
      [style.width.px]="maximized() || poppedOut() ? null : size()?.width"
      [style.height.px]="maximized() || minimized() || poppedOut() ? null : size()?.height"
      data-testid="agent-terminal"
      role="dialog"
      aria-labelledby="agent-terminal-heading"
      aria-modal="false"
    >
      <div
        class="agent-terminal-header flex min-w-0 flex-wrap items-center gap-2 border-b border-border bg-panel px-3 py-2 select-none"
        [class.cursor-move]="!maximized() && !poppedOut()"
        [class.cursor-default]="maximized() || poppedOut()"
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
        <div class="agent-terminal-controls ms-auto flex flex-wrap items-center gap-1.5">
          <div class="agent-terminal-control-group agent-terminal-start-group" role="group" aria-label="Sesión">
            <button
              type="button"
              class="btn agent-terminal-control is-start"
              data-testid="agent-terminal-start"
              aria-label="Iniciar terminal del agente"
              title="Elegir programa e iniciar la terminal del agente"
              aria-haspopup="menu"
              [attr.aria-expanded]="startMenuOpen()"
              [disabled]="!available() || running() || busy() || !token()"
              (click)="toggleStartMenu()"
            >
              <i class="fa-solid fa-play fa-fw" aria-hidden="true"></i>
            </button>
            @if (startMenuOpen()) {
              <div
                class="agent-terminal-start-menu"
                role="menu"
                aria-label="Programa para iniciar la terminal"
                data-testid="agent-terminal-start-menu"
                data-no-drag
              >
                @for (launcher of launchers; track launcher.id) {
                  <button
                    type="button"
                    class="btn agent-terminal-start-option"
                    role="menuitem"
                    [attr.data-testid]="'agent-terminal-start-' + launcher.id"
                    [attr.title]="launcher.title"
                    (click)="startWith(launcher)"
                  >
                    <i [class]="'fa-solid fa-fw ' + launcher.icon" aria-hidden="true"></i>
                    {{ launcher.label }}
                  </button>
                }
              </div>
            }
            <button
              type="button"
              class="btn agent-terminal-control is-stop"
              data-testid="agent-terminal-stop"
              aria-label="Detener terminal del agente"
              title="Detener terminal del agente"
              [disabled]="!running() || busy() || !token()"
              (click)="requestStop()"
            >
              <i class="fa-solid fa-stop fa-fw" aria-hidden="true"></i>
            </button>
          </div>
          <span class="agent-terminal-controls-divider" aria-hidden="true"></span>
          <div class="agent-terminal-control-group" role="group" aria-label="Ventana">
            <button
              type="button"
              class="btn agent-terminal-control"
              data-testid="agent-terminal-minimize"
              [attr.aria-label]="minimized() ? 'Restaurar terminal del agente' : 'Minimizar terminal del agente'"
              [attr.title]="minimized() ? 'Restaurar terminal del agente' : 'Minimizar terminal del agente'"
              (click)="toggleMinimized()"
            >
              <i
                class="fa-solid fa-fw"
                [class.fa-chevron-up]="minimized()"
                [class.fa-chevron-down]="!minimized()"
                aria-hidden="true"
              ></i>
            </button>
            <button
              type="button"
              class="btn agent-terminal-control"
              data-testid="agent-terminal-maximize"
              [attr.aria-label]="
                maximized() ? 'Restaurar tamaño de la terminal del agente' : 'Maximizar terminal del agente'
              "
              [attr.title]="
                maximized() ? 'Restaurar tamaño de la terminal del agente' : 'Maximizar terminal del agente'
              "
              (click)="toggleMaximized()"
            >
              <i
                class="fa-solid fa-fw"
                [class.fa-compress]="maximized()"
                [class.fa-expand]="!maximized()"
                aria-hidden="true"
              ></i>
            </button>
            <button
              type="button"
              class="btn agent-terminal-control"
              data-testid="agent-terminal-pip"
              [attr.aria-label]="pipTitle()"
              [attr.title]="pipTitle()"
              [disabled]="!pictureInPictureAvailable()"
              (click)="togglePictureInPicture()"
            >
              <i
                class="fa-solid fa-fw"
                [class.fa-clone]="!poppedOut()"
                [class.fa-window-restore]="poppedOut()"
                aria-hidden="true"
              ></i>
            </button>
            <button
              type="button"
              class="btn agent-terminal-control is-danger"
              data-testid="agent-terminal-close"
              aria-label="Cerrar terminal del agente"
              title="Cerrar terminal del agente"
              (click)="requestClose()"
            >
              <i class="fa-solid fa-xmark fa-fw" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
      @if (!minimized()) {
        <div
          class="agent-terminal-commands flex min-w-0 flex-wrap items-center gap-1 border-b border-border bg-panel px-2 py-1.5 select-none"
          role="toolbar"
          aria-label="Comandos rápidos"
          data-testid="agent-terminal-commands"
        >
          @for (command of primaryCommands; track command.id) {
            <button
              type="button"
              class="btn agent-terminal-command px-2! text-[11px]!"
              [class.is-insert]="command.mode === 'insert'"
              [attr.data-testid]="command.testId ?? 'agent-terminal-cmd-' + command.id"
              [attr.aria-label]="command.label"
              [attr.title]="commandTitle(command)"
              [disabled]="commandsDisabled()"
              (click)="runQuickCommand(command)"
            >
              <i [class]="'fa-solid ' + command.icon" aria-hidden="true"></i>
              {{ command.label }}
            </button>
          }
          <button
            type="button"
            class="btn agent-terminal-command ms-auto px-2! text-[11px]!"
            data-testid="agent-terminal-commands-more"
            aria-label="Más comandos"
            title="Más comandos"
            aria-haspopup="menu"
            [attr.aria-expanded]="commandsMenuOpen()"
            (click)="toggleCommandsMenu()"
          >
            <i class="fa-solid fa-ellipsis" aria-hidden="true"></i>
          </button>
          @if (commandsMenuOpen()) {
            <div class="agent-terminal-commands-menu" role="menu" data-testid="agent-terminal-commands-menu">
              @for (group of overflowGroups; track group.id) {
                <div
                  class="agent-terminal-commands-group"
                  [attr.data-testid]="'agent-terminal-command-group-' + group.id"
                >
                  <span class="agent-terminal-commands-group-label">{{ group.label }}</span>
                  @for (command of group.commands; track command.id) {
                    <button
                      type="button"
                      class="btn agent-terminal-command justify-start px-2! text-[11px]!"
                      role="menuitem"
                      [class.is-insert]="command.mode === 'insert'"
                      [attr.data-testid]="command.testId ?? 'agent-terminal-cmd-' + command.id"
                      [attr.aria-label]="command.label"
                      [attr.title]="commandTitle(command)"
                      [disabled]="commandsDisabled()"
                      (click)="runQuickCommand(command)"
                    >
                      <i [class]="'fa-solid ' + command.icon" aria-hidden="true"></i>
                      {{ command.label }}
                    </button>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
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
      @if (stopConfirmOpen()) {
        <app-confirmation-dialog
          title="Detener terminal del agente"
          [message]="stopConfirmMessage()"
          confirmLabel="Detener"
          (cancelled)="cancelStop()"
          (confirmed)="confirmStop()"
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
  protected readonly stopConfirmOpen = signal(false);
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
  protected readonly stopConfirmMessage = computed(
    () =>
      `Estado: ${this.statusLabel()}. Se cerrará la sesión PTY en ejecución y se perderá la salida en curso; podrás volver a iniciarla cuando quieras.`,
  );
  protected readonly commandsMenuOpen = signal(false);
  protected readonly startMenuOpen = signal(false);
  protected readonly poppedOut = signal(false);
  protected readonly launchers = TERMINAL_LAUNCHERS;
  protected readonly primaryCommands = QUICK_COMMANDS.filter((command) => command.primary);
  protected readonly overflowGroups: readonly QuickCommandGroupView[] = QUICK_COMMAND_GROUP_ORDER.map((group) => ({
    id: group,
    label: QUICK_COMMAND_GROUP_LABELS[group],
    commands: QUICK_COMMANDS.filter((command) => !command.primary && command.group === group),
  })).filter((group) => group.commands.length > 0);
  protected readonly commandsDisabled = computed(
    () => !this.available() || !this.running() || this.busy() || !this.token(),
  );

  private terminal?: Terminal;
  private fitAddon?: FitAddon;
  private resizeObserver?: ResizeObserver;
  private events?: Subscription;
  private inputChain: Promise<unknown> = Promise.resolve();
  private fitFrame: number | undefined;
  private pipWindow: Window | null = null;
  private pipAnchor: Comment | null = null;
  private readonly pipResizeHandler = (): void => this.scheduleFit();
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
    if (this.pipWindow) {
      const pipWindow = this.pipWindow;
      this.leavePictureInPicture();
      try {
        pipWindow.close();
      } catch {
        /* el navegador puede rechazar el cierre */
      }
    }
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
    if (info.running) this.startMenuOpen.set(false);
    if (!info.available && info.ptyError) {
      this.error.set(`node-pty no está disponible: ${info.ptyError}`);
    }
  }

  protected toggleMinimized(): void {
    this.maximizedState.set(false);
    this.commandsMenuOpen.set(false);
    this.minimizedState.update((value) => !value);
    this.scheduleFit();
  }

  protected toggleMaximized(): void {
    this.minimizedState.set(false);
    this.maximizedState.update((value) => !value);
    this.scheduleFit();
  }

  protected startDrag(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized() || this.poppedOut()) return;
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
    if (event.button !== 0 || this.maximized() || this.minimized() || this.poppedOut()) return;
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
    if (!current || this.maximized() || this.poppedOut()) return;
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

  protected commandTitle(command: QuickCommand): string {
    if (this.commandsDisabled()) {
      return `Inicia la terminal del agente para ejecutar ${command.label}`;
    }
    return command.mode === 'insert'
      ? `Insertar ${command.label} en la terminal`
      : `Ejecutar ${command.label} en la terminal`;
  }

  protected toggleCommandsMenu(): void {
    this.startMenuOpen.set(false);
    this.commandsMenuOpen.update((open) => !open);
  }

  protected toggleStartMenu(): void {
    if (!this.token() || !this.available() || this.running() || this.busy()) return;
    this.commandsMenuOpen.set(false);
    this.startMenuOpen.update((open) => !open);
  }

  protected startWith(launcher: TerminalLauncher): void {
    this.startMenuOpen.set(false);
    this.start(launcher.command);
  }

  protected pictureInPictureAvailable(): boolean {
    return !!documentPictureInPictureApi();
  }

  protected pipTitle(): string {
    if (!this.pictureInPictureAvailable()) {
      return 'Picture-in-Picture no está disponible en este navegador';
    }
    return this.poppedOut()
      ? 'Devolver la terminal a la página'
      : 'Abrir la terminal en una ventana flotante (Picture-in-Picture)';
  }

  protected async togglePictureInPicture(): Promise<void> {
    if (this.poppedOut()) {
      const pipWindow = this.pipWindow;
      try {
        pipWindow?.close();
      } catch {
        /* el navegador puede rechazar el cierre */
      }
      if (this.pipWindow) this.onPipClosed();
      return;
    }
    const api = documentPictureInPictureApi();
    const section = this.windowEl()?.nativeElement;
    if (!api || !section) return;
    try {
      const pipWindow = await api.requestWindow({ width: 560, height: 380 });
      this.enterPictureInPicture(pipWindow, section);
    } catch {
      this.error.set('No se pudo abrir la terminal en una ventana flotante.');
    }
  }

  private enterPictureInPicture(pipWindow: Window, section: HTMLElement): void {
    this.copyStylesTo(pipWindow.document);
    pipWindow.document.documentElement.className = document.documentElement.className;
    pipWindow.document.title = 'Terminal del agente';
    pipWindow.document.body.classList.add('agent-terminal-pip');
    const anchor = document.createComment('agent-terminal-pip-anchor');
    section.parentNode?.insertBefore(anchor, section);
    this.pipAnchor = anchor;
    this.pipWindow = pipWindow;
    pipWindow.document.body.append(section);
    pipWindow.addEventListener('pagehide', this.onPipClosed);
    pipWindow.addEventListener('resize', this.pipResizeHandler);
    this.minimizedState.set(false);
    this.commandsMenuOpen.set(false);
    this.startMenuOpen.set(false);
    this.poppedOut.set(true);
    this.scheduleFit();
  }

  private leavePictureInPicture(): void {
    const pipWindow = this.pipWindow;
    const section = this.windowEl()?.nativeElement;
    if (pipWindow) {
      pipWindow.removeEventListener('pagehide', this.onPipClosed);
      pipWindow.removeEventListener('resize', this.pipResizeHandler);
    }
    if (section) {
      if (this.pipAnchor?.parentNode) {
        this.pipAnchor.parentNode.insertBefore(section, this.pipAnchor);
      } else if (section.ownerDocument !== document && section.parentNode) {
        section.parentNode.removeChild(section);
      }
    }
    this.pipAnchor?.remove();
    this.pipAnchor = null;
    this.pipWindow = null;
    this.poppedOut.set(false);
  }

  private readonly onPipClosed = (): void => {
    this.leavePictureInPicture();
    this.scheduleFit();
  };

  private copyStylesTo(targetDoc: Document): void {
    for (const node of Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))) {
      if (node.tagName === 'LINK') {
        const link = targetDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = (node as HTMLLinkElement).href;
        targetDoc.head.append(link);
      } else {
        const style = targetDoc.createElement('style');
        style.textContent = node.textContent;
        targetDoc.head.append(style);
      }
    }
  }

  protected runQuickCommand(command: QuickCommand): void {
    if (this.commandsDisabled()) return;
    this.error.set('');
    this.commandsMenuOpen.set(false);
    this.terminal?.focus();
    if (command.mode === 'insert') {
      this.queueInput(command.text);
      return;
    }
    this.queueInput(`${command.text}\r`);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (this.commandsMenuOpen() && !target?.closest('[data-testid="agent-terminal-commands"]')) {
      this.commandsMenuOpen.set(false);
    }
    if (this.startMenuOpen() && !target?.closest('.agent-terminal-start-group')) {
      this.startMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.commandsMenuOpen.set(false);
    this.startMenuOpen.set(false);
  }

  protected requestClose(): void {
    this.closeConfirmOpen.set(true);
  }

  protected confirmClose(): void {
    this.closeConfirmOpen.set(false);
    this.closed.emit();
  }

  protected requestStop(): void {
    if (!this.token() || !this.running() || this.busy()) return;
    this.stopConfirmOpen.set(true);
  }

  protected cancelStop(): void {
    this.stopConfirmOpen.set(false);
  }

  protected confirmStop(): void {
    this.stopConfirmOpen.set(false);
    this.stop();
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

  protected start(command = ''): void {
    if (!this.token() || this.busy() || this.running()) return;
    this.startMenuOpen.set(false);
    this.busyState.set(true);
    this.error.set('');
    this.terminal?.reset();
    this.http
      .post<{ info?: unknown }>(
        '/api/agent/start',
        { cols: this.terminal?.cols ?? 100, rows: this.terminal?.rows ?? 30, command },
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
