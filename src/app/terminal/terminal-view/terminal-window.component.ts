import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { SelectedDocumentService } from '../../document/services/selected-document.service';
import { ConfirmationDialogComponent } from '../../shared/confirmation-dialog/confirmation-dialog.component';
import { AgentTerminalHeaderComponent } from './agent-terminal-header.component';
import { LauncherMenuComponent } from './launcher-menu.component';
import { MoreCommandsMenuComponent } from './more-commands-menu.component';
import { QuickCommandBarComponent } from './quick-command-bar.component';
import { TerminalApiClient } from './terminal-api-client.service';
import {
  TERMINAL_COPY,
  type AgentState,
  type AidlcContext,
  type GatePending,
  type SystemMetricSample,
  type TerminalConnectionMessage,
  type TerminalFile,
  type TerminalProblem,
  type TerminalSessionInfo,
  type TerminalStreamEvent,
} from './terminal-api.models';
import { TerminalFeedbackComponent } from './terminal-feedback.component';
import {
  ARTIFACT_NAVIGATION_PATH,
  QUICK_COMMAND_BAR_COMMANDS,
  TERMINAL_HEADER_COPY,
  artifactQueryParams,
  buildNoticeText,
  classifyWidthClass,
  effectiveGateId,
  isArtifactPathAllowed,
  isRequestChangesSubmitted,
  normalizeArtifactPath,
  noticeVisible,
  stateLoadProblem,
  type TerminalContextState,
  type TerminalGateState,
  type TerminalNoticeMode,
  type TerminalWidthClass,
} from './terminal-header.models';
import { isAllowedLauncher, type CommandHistoryEntry } from './terminal-preferences.models';
import { TerminalPreferencesStore } from './terminal-preferences.store';
import { TerminalSearchBarComponent } from './terminal-search-bar.component';
import { WaitingNoticeBarComponent } from './waiting-notice-bar.component';
import { WindowMenuComponent } from './window-menu.component';
import {
  PROJECT_NAVIGATION_PATH,
  STOP_ERROR_MESSAGE,
  TERMINAL_WINDOW_TOOLS_COPY,
  actionFeedbackFor,
  clampWindowPosition,
  clampWindowSize,
  dialogCopyFor,
  isMoreCommandAllowed,
  isProjectPathConfined,
  normalizeProjectPath,
  projectNavigationParams,
  projectPathFromFiles,
  toggleMenuState,
  windowGeometryState,
  type ConfirmationOrigin,
  type MenuOpenState,
  type WindowPosition,
  type WindowSize,
} from './terminal-window-tools.models';
import {
  TerminalXtermAreaComponent,
  type TerminalActionResult,
  type TerminalAreaState,
  type TerminalDimensions,
  type TerminalSearchState,
} from './terminal-xterm-area.component';

type SessionState = 'idle' | 'loading' | 'active' | 'error';
type RetryContext = 'start' | 'load' | null;

interface QueuedInput {
  readonly data: string;
  readonly onSuccess?: () => void;
  readonly onError?: (problem: TerminalProblem) => void;
}

interface SavedWindowRect {
  readonly width: string;
  readonly height: string;
  readonly left: string;
  readonly top: string;
  readonly right: string;
  readonly bottom: string;
}

interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

const PIP_STYLE_WAIT_FALLBACK_MS = 400;

/**
 * Contenedor de la ventana `/app/terminal`: dueño del estado visual,
 * orquestador de la sesión PTY, del menú Iniciar, del feedback, del header
 * enriquecido (U2), de las herramientas de xterm (búsqueda, rutas, exportar/
 * copiar/limpiar), de los menús de ventana/Más comandos, del diálogo de
 * detener/cerrar, de minimizar/maximizar y del Picture-in-Picture interactivo
 * (la ventana real con xterm se mueve al documento PiP y se devuelve a la página).
 */
@Component({
  selector: 'app-terminal-window',
  standalone: true,
  imports: [
    AgentTerminalHeaderComponent,
    LauncherMenuComponent,
    TerminalFeedbackComponent,
    QuickCommandBarComponent,
    WaitingNoticeBarComponent,
    TerminalSearchBarComponent,
    TerminalXtermAreaComponent,
    WindowMenuComponent,
    MoreCommandsMenuComponent,
    ConfirmationDialogComponent,
  ],
  template: `
    <section
      #windowHost
      class="agent-terminal-window fixed start-3.5 bottom-3.5 z-50 flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-[0_12px_32px_rgb(16_24_40/20%)]"
      [class.is-minimized]="minimized()"
      [class.is-maximized]="maximized() && !minimized()"
      [class.is-pip]="pipActive()"
      [class.is-dragged]="geometry().isDragged"
      [style.left.px]="windowLeft()"
      [style.top.px]="windowTop()"
      [style.width.px]="windowWidth()"
      [style.height.px]="windowHeight()"
      data-testid="agent-terminal"
      role="dialog"
      aria-modal="false"
      [attr.aria-labelledby]="minimized() ? null : 'agent-terminal-heading'"
      [attr.aria-label]="minimized() ? minimizedWindowLabel : null"
    >
      <app-agent-terminal-header
        [class.cursor-move]="geometry().canDrag"
        (pointerdown)="startDrag($event)"
        [loading]="loading()"
        [sessionActive]="sessionActive()"
        [menuOpen]="launcherMenuOpen()"
        [metrics]="metrics()"
        [context]="context()"
        [contextState]="contextState()"
        [gates]="gates()"
        [gateState]="gateState()"
        [manualMode]="manualMode()"
        [selectedGateId]="selectedGateId()"
        [widthClass]="widthClass()"
        [minimized]="minimized()"
        [maximized]="maximized()"
        [pipAvailable]="pipAvailable()"
        [pipActive]="pipActive()"
        [windowMenuOpen]="windowMenuOpen()"
        (startRequested)="toggleLauncherMenu()"
        (gateSelected)="selectGate($event)"
        (reviewRequested)="openArtifact($event)"
        (minimizeRequested)="onMinimizeRequested()"
        (toggleMaximizeRequested)="onToggleMaximizeRequested()"
        (togglePipRequested)="onTogglePip()"
        (closeRequested)="handleCloseRequested()"
        (menuRequested)="toggleWindowMenu()"
      >
        @if (windowMenuOpen()) {
          <app-window-menu
            window-menu
            [open]="windowMenuOpen()"
            [sessionActive]="sessionActive()"
            (export)="onWindowMenuExport()"
            (copy)="onWindowMenuCopy()"
            (clear)="onWindowMenuClear()"
            (search)="onWindowMenuSearch()"
            (stop)="onWindowMenuStop()"
            (close)="closeWindowMenu()"
          />
        }
      </app-agent-terminal-header>
      @if (launcherMenuOpen()) {
        <div class="relative" [class.hidden]="minimized()">
          <app-launcher-menu
            [open]="launcherMenuOpen()"
            [lastLauncher]="resolvedLastLauncher()"
            [history]="resolvedHistory()"
            [historyLoading]="historyLoading()"
            [sessionActive]="sessionActive()"
            (start)="startFromMenu($event)"
            (historySelect)="insertFromHistory($event)"
            (close)="closeLauncherMenu()"
          />
        </div>
      }
      <app-terminal-feedback
        [class.hidden]="minimized()"
        [problem]="alert()"
        [slowNotice]="slowNotice()"
        [toast]="toast()"
        (retry)="retryLastAction()"
      />
      <app-quick-command-bar
        [class.hidden]="minimized()"
        [sessionActive]="sessionActive()"
        [gatePending]="gatePending()"
        [gateState]="gateState()"
        [manualMode]="manualMode()"
        [stateError]="stateError()"
        [moreMenuOpen]="moreCommandsMenuOpen()"
        (respond)="sendResponse($event)"
        (insertToXterm)="insertRequestChanges($event)"
        (moreRequested)="toggleMoreCommandsMenu()"
      >
        @if (moreCommandsMenuOpen()) {
          <app-more-commands-menu
            quick-command-menu
            [open]="moreCommandsMenuOpen()"
            [sessionActive]="sessionActive()"
            (run)="runCommand($event)"
            (close)="closeMoreCommandsMenu()"
          />
        }
      </app-quick-command-bar>
      <app-waiting-notice-bar
        [class.sr-only]="minimized()"
        [visible]="waitingVisible()"
        [text]="noticeText()"
        [error]="noticeError()"
        [mode]="noticeMode()"
        [gateCount]="noticeGateCount()"
        [gateState]="gateState()"
        [manualMode]="manualMode()"
      />
      @if (searchOpen()) {
        <app-terminal-search-bar
          [class.hidden]="minimized()"
          [open]="searchOpen()"
          [query]="searchQuery()"
          [resultCount]="searchResultCount()"
          [currentIndex]="searchCurrentIndex()"
          [errorMessage]="searchErrorMessage()"
          (search)="handleSearch($event)"
          (next)="searchNext()"
          (previous)="searchPrevious()"
          (close)="closeSearch()"
        />
      }
      <app-terminal-xterm-area
        [class.hidden]="minimized()"
        [state]="xtermState()"
        [sessionActive]="sessionActive()"
        [buffer]="buffer()"
        [projectRoot]="projectRoot()"
        [files]="files()"
        (retry)="handleXtermRetry()"
        (terminalInput)="sendInput($event)"
        (commandSubmitted)="recordCommand($event)"
        (resized)="handleResized($event)"
        (searchStateChange)="handleSearchStateChange($event)"
        (actionResult)="handleActionResult($event)"
        (pathOpen)="openProjectPath($event)"
      />
      @if (geometry().resizeHandleVisible) {
        <span
          class="agent-terminal-resize"
          data-testid="agent-terminal-resize"
          role="separator"
          aria-label="Redimensionar terminal del agente"
          title="Arrastra para cambiar el tamaño"
          (pointerdown)="startResize($event)"
        ></span>
      }
      @if (confirmationDialogOpen()) {
        <app-confirmation-dialog
          [title]="dialogCopy().title"
          [message]="dialogCopy().message"
          [confirmLabel]="dialogCopy().confirmLabel"
          [cancelLabel]="dialogCopy().cancelLabel"
          [errorMessage]="dialogError()"
          (confirmed)="confirmStop()"
          (cancelled)="cancelStopDialog()"
        />
      }
    </section>
  `,
})
export class TerminalWindowComponent implements AfterViewInit, OnDestroy {
  private readonly api = inject(TerminalApiClient);
  private readonly preferences = inject(TerminalPreferencesStore);
  private readonly viewerData = inject(ViewerDataService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly selectedDocument = inject(SelectedDocumentService);

  readonly token = input<string>('');
  readonly projectRoot = input<string | null>(null);
  readonly lastLauncher = input<string | null | undefined>(undefined);
  readonly history = input<readonly CommandHistoryEntry[] | undefined>(undefined);
  readonly startRequested = output<string>();
  readonly retry = output<void>();
  readonly closeRequested = output<void>();

  readonly windowId = 'agent-terminal';
  readonly sessionState = signal<SessionState>('idle');
  readonly state = signal<AgentState | null>(null);
  readonly sessionActive = computed(() => {
    const info = this.state()?.info;
    return !!info && info.running && info.available;
  });
  readonly buffer = computed(() => this.state()?.buffer ?? '');
  readonly files = computed<readonly TerminalFile[]>(() => this.state()?.files ?? []);
  readonly alert = signal<TerminalProblem | null>(null);
  readonly slowNotice = signal<string | null>(null);
  readonly toast = signal<string | null>(null);
  readonly launcherMenuOpen = signal<boolean>(false);
  readonly historyLoading = signal<boolean>(false);
  readonly minimized = signal<boolean>(false);
  readonly maximized = signal<boolean>(false);
  readonly selectedGateId = signal<string | null>(null);
  readonly windowOpen = signal<boolean>(true);
  readonly position = signal<WindowPosition | null>(null);
  readonly size = signal<WindowSize | null>(null);

  // Estado de extensión C5 de U3.
  readonly searchOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly searchResultCount = signal<number>(0);
  readonly searchCurrentIndex = signal<number | null>(null);
  readonly searchErrorMessage = signal<string | null>(null);
  readonly windowMenuOpen = signal<boolean>(false);
  readonly moreCommandsMenuOpen = signal<boolean>(false);
  readonly confirmationDialogOpen = signal<boolean>(false);
  readonly pipActive = signal<boolean>(false);
  readonly pipAvailable = signal<boolean>(false);
  readonly confirmationOrigin = signal<ConfirmationOrigin | null>(null);
  readonly dialogError = signal<string>('');

  // Derivaciones de U2 sobre el estado extendido de U1.
  readonly metrics = computed<SystemMetricSample | null>(() => this.state()?.metrics ?? null);
  readonly context = computed<AidlcContext | null>(() => this.state()?.context ?? null);
  readonly contextState = computed<TerminalContextState>(() => this.context()?.contextState ?? 'unreadable');
  readonly gates = computed<readonly GatePending[]>(() => this.state()?.gates ?? []);
  readonly gateState = computed<TerminalGateState>(() => this.state()?.gateState ?? 'manual');
  readonly manualMode = computed<boolean>(() => this.gateState() === 'manual');
  readonly effectiveSelectedGateId = computed<string | null>(() =>
    effectiveGateId(this.gates(), this.sessionActive(), this.gateState(), this.selectedGateId()),
  );
  readonly selectedGate = computed<GatePending | null>(
    () => this.gates().find((gate) => gate.id === this.effectiveSelectedGateId()) ?? null,
  );
  readonly loading = computed<boolean>(() => this.sessionState() === 'loading');
  readonly gatePending = computed<boolean>(
    () => this.sessionActive() && this.gateState() === 'ok' && this.gates().length > 0,
  );
  readonly stateError = computed<boolean>(() => {
    const problem = this.alert();
    return !!problem && (problem.type === 'state-load' || problem.type === 'metrics-load');
  });
  readonly waitingVisible = computed<boolean>(() =>
    noticeVisible(this.sessionActive(), this.gateState(), this.gates().length),
  );
  readonly noticeText = computed<string>(() =>
    buildNoticeText(this.sessionActive(), this.gateState(), this.gates().length),
  );
  readonly noticeMode = computed<TerminalNoticeMode>(() => (this.gateState() === 'manual' ? 'manual' : 'normal'));
  readonly noticeError = computed<boolean>(() => this.gateState() === 'unreadable');
  readonly noticeGateCount = computed<number>(() =>
    this.sessionActive() && this.gateState() === 'ok' ? this.gates().length : 0,
  );
  readonly widthClass = signal<TerminalWidthClass>('wide');
  readonly dialogCopy = computed(() => dialogCopyFor(this.confirmationOrigin() ?? 'menu'));
  protected readonly minimizedWindowLabel = TERMINAL_WINDOW_TOOLS_COPY.minimizedWindowLabel;
  protected readonly geometry = computed(() =>
    windowGeometryState({
      position: this.position(),
      maximized: this.maximized() || this.pipActive(),
      minimized: this.minimized(),
    }),
  );
  protected readonly windowLeft = computed<number | null>(() =>
    this.maximized() || this.pipActive() ? null : (this.position()?.x ?? null),
  );
  protected readonly windowTop = computed<number | null>(() =>
    this.maximized() || this.pipActive() ? null : (this.position()?.y ?? null),
  );
  protected readonly windowWidth = computed<number | null>(() =>
    this.maximized() || this.pipActive() ? null : (this.size()?.width ?? null),
  );
  protected readonly windowHeight = computed<number | null>(() =>
    this.maximized() || this.minimized() || this.pipActive() ? null : (this.size()?.height ?? null),
  );

  protected readonly resolvedLastLauncher = computed(() => {
    const provided = this.lastLauncher();
    return provided !== undefined ? provided : this.preferences.lastLauncher();
  });
  protected readonly resolvedHistory = computed(() => {
    const provided = this.history();
    return provided !== undefined ? provided : this.preferences.history();
  });

  protected readonly xtermState = computed<TerminalAreaState>(() => {
    if (this.sessionActive()) return 'active';
    const state = this.sessionState();
    if (state === 'loading') return 'loading';
    if (state === 'error') return 'error';
    return 'idle';
  });

  private readonly header = viewChild<AgentTerminalHeaderComponent>(AgentTerminalHeaderComponent);
  private readonly xtermArea = viewChild<TerminalXtermAreaComponent>(TerminalXtermAreaComponent);
  private readonly quickBar = viewChild<QuickCommandBarComponent>(QuickCommandBarComponent);
  private readonly searchBar = viewChild<TerminalSearchBarComponent>(TerminalSearchBarComponent);
  private readonly confirmDialog = viewChild<ConfirmationDialogComponent>(ConfirmationDialogComponent);
  private readonly windowHost = viewChild<ElementRef<HTMLElement>>('windowHost');

  private retryContext: RetryContext = null;
  private lastAttemptedCommand: string | null = null;
  private lastSubmittedLine: string | null = null;
  private cancelSlowNotice: (() => void) | null = null;
  private resizeObserver?: ResizeObserver;
  private readonly inputQueue: QueuedInput[] = [];
  private inputInFlight = false;
  private savedWindowRect: SavedWindowRect | null = null;
  private pipWindow: Window | null = null;
  private pipAnchor: Comment | null = null;
  private pipPageHideListener: (() => void) | null = null;
  private pipResizeListener: (() => void) | null = null;
  private pipStyleCleanups: Array<() => void> = [];
  private pipPendingStyles = 0;
  private pipStylesReadyCallback: (() => void) | null = null;
  private pipRefitFrame: number | null = null;
  private pipRefitFallback: ReturnType<typeof setTimeout> | null = null;
  private pipSession = 0;
  private pipOpening = false;
  private pipDestroyed = false;
  private dragState: { pointerId: number; offsetX: number; offsetY: number; width: number; height: number } | null =
    null;
  private resizeState: {
    pointerId: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null = null;

  private readonly handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';
    if (key !== 'f') return;
    if (!this.sessionActive() || this.minimized() || this.confirmationDialogOpen()) return;
    const host = this.windowHost()?.nativeElement;
    const ownerDocument = host?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    const active = ownerDocument ? ownerDocument.activeElement : null;
    if (!host || !active || !host.contains(active)) return;
    event.preventDefault();
    this.openSearch();
  };

  constructor() {
    this.api
      .observe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (message) => this.handleMessage(message),
        error: () => {
          /* el SSE compartido reconecta por su cuenta */
        },
      });
    this.refreshPipAvailability();
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this.handleDocumentKeydown);
    }
  }

  ngAfterViewInit(): void {
    this.preferences.configure(this.viewerData.activeSpace(), this.projectRoot());
    this.observeWidth();
    this.header()?.focusStartButton();
    this.loadState();
  }

  ngOnDestroy(): void {
    this.pipDestroyed = true;
    this.resetPipRefitSchedule();
    this.clearSlowNotice();
    this.stopDrag();
    this.stopResize();
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.handleDocumentKeydown);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
    this.closePipWindow(false);
  }

  // ---------- Mover y redimensionar la ventana flotante ----------

  protected startDrag(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized() || this.pipActive()) return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      typeof target.closest === 'function' &&
      target.closest('button, a, input, select, textarea, [data-no-drag], [role="menu"], [role="tooltip"]')
    ) {
      return;
    }
    const element = this.windowHost()?.nativeElement;
    if (!element || typeof window === 'undefined') return;
    const rect = element.getBoundingClientRect();
    this.stopResize();
    this.dragState = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
    this.position.set({ x: Math.round(rect.left), y: Math.round(rect.top) });
    event.preventDefault();
    window.addEventListener('pointermove', this.onDragMove);
    window.addEventListener('pointerup', this.onDragEnd);
    window.addEventListener('pointercancel', this.onDragEnd);
  }

  private readonly onDragMove = (event: PointerEvent): void => {
    const drag = this.dragState;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (typeof window === 'undefined') return;
    this.position.set(
      clampWindowPosition(
        { x: event.clientX - drag.offsetX, y: event.clientY - drag.offsetY },
        { width: drag.width, height: drag.height },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    );
  };

  private readonly onDragEnd = (event: PointerEvent): void => {
    if (this.dragState && event.pointerId !== this.dragState.pointerId) return;
    this.stopDrag();
  };

  private stopDrag(): void {
    this.dragState = null;
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', this.onDragMove);
    window.removeEventListener('pointerup', this.onDragEnd);
    window.removeEventListener('pointercancel', this.onDragEnd);
  }

  protected startResize(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized() || this.minimized() || this.pipActive()) return;
    const element = this.windowHost()?.nativeElement;
    if (!element || typeof window === 'undefined') return;
    const rect = element.getBoundingClientRect();
    const current = this.position() ?? { x: Math.round(rect.left), y: Math.round(rect.top) };
    this.stopDrag();
    this.position.set({ x: Math.round(current.x), y: Math.round(current.y) });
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
    if (typeof window === 'undefined') return;
    const position = this.position() ?? { x: 0, y: 0 };
    this.size.set(
      clampWindowSize(
        {
          width: resize.startWidth + (event.clientX - resize.startX),
          height: resize.startHeight + (event.clientY - resize.startY),
        },
        position,
        { width: window.innerWidth, height: window.innerHeight },
      ),
    );
  };

  private readonly onResizeEnd = (event: PointerEvent): void => {
    if (this.resizeState && event.pointerId !== this.resizeState.pointerId) return;
    this.stopResize();
  };

  private stopResize(): void {
    this.resizeState = null;
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', this.onResizeMove);
    window.removeEventListener('pointerup', this.onResizeEnd);
    window.removeEventListener('pointercancel', this.onResizeEnd);
  }

  @HostListener('window:resize')
  protected onWindowResize(): void {
    this.clampPositionToViewport();
  }

  private clampPositionToViewport(): void {
    const current = this.position();
    if (!current || this.maximized() || this.pipActive() || typeof window === 'undefined') return;
    const element = this.windowHost()?.nativeElement;
    const rect = element?.getBoundingClientRect();
    const width = this.size()?.width ?? rect?.width ?? 0;
    const height = this.size()?.height ?? rect?.height ?? 0;
    if (!(width > 0) || !(height > 0)) return;
    this.position.set(
      clampWindowPosition(current, { width, height }, { width: window.innerWidth, height: window.innerHeight }),
    );
  }

  // ---------- Menús ----------

  private menuState(): MenuOpenState {
    return {
      launcher: this.launcherMenuOpen(),
      window: this.windowMenuOpen(),
      more: this.moreCommandsMenuOpen(),
    };
  }

  private applyMenuState(state: MenuOpenState): void {
    this.launcherMenuOpen.set(state.launcher);
    this.windowMenuOpen.set(state.window);
    this.moreCommandsMenuOpen.set(state.more);
  }

  protected toggleLauncherMenu(): void {
    if (this.sessionState() === 'loading' || this.confirmationDialogOpen()) return;
    const next = toggleMenuState(this.menuState(), 'launcher');
    this.applyMenuState(next);
  }

  protected closeLauncherMenu(): void {
    if (!this.launcherMenuOpen()) return;
    this.launcherMenuOpen.set(false);
    this.header()?.focusStartButton();
  }

  protected toggleWindowMenu(): void {
    if (this.confirmationDialogOpen()) return;
    const next = toggleMenuState(this.menuState(), 'window');
    this.applyMenuState(next);
    if (!next.window) this.header()?.focusMenuButton();
  }

  protected closeWindowMenu(): void {
    this.windowMenuOpen.set(false);
    this.header()?.focusMenuButton();
  }

  protected toggleMoreCommandsMenu(): void {
    if (!this.sessionActive() || this.confirmationDialogOpen()) return;
    const next = toggleMenuState(this.menuState(), 'more');
    this.applyMenuState(next);
    if (!next.more) this.quickBar()?.focusMoreButton();
  }

  protected closeMoreCommandsMenu(): void {
    this.moreCommandsMenuOpen.set(false);
    this.quickBar()?.focusMoreButton();
  }

  protected onWindowMenuExport(): void {
    this.windowMenuOpen.set(false);
    this.xtermArea()?.exportBuffer();
    this.header()?.focusMenuButton();
  }

  protected onWindowMenuCopy(): void {
    this.windowMenuOpen.set(false);
    this.xtermArea()?.copySelection();
    this.header()?.focusMenuButton();
  }

  protected onWindowMenuClear(): void {
    this.windowMenuOpen.set(false);
    this.xtermArea()?.clearTerminal();
    this.header()?.focusMenuButton();
  }

  protected onWindowMenuSearch(): void {
    this.windowMenuOpen.set(false);
    if (!this.sessionActive()) {
      this.header()?.focusMenuButton();
      return;
    }
    this.openSearch();
  }

  protected onWindowMenuStop(): void {
    this.windowMenuOpen.set(false);
    this.openStopDialog();
  }

  // ---------- Búsqueda ----------

  private openSearch(): void {
    if (!this.sessionActive() || this.minimized() || this.confirmationDialogOpen()) return;
    this.windowMenuOpen.set(false);
    this.moreCommandsMenuOpen.set(false);
    if (this.searchOpen()) {
      this.searchBar()?.focusInput();
      return;
    }
    this.searchOpen.set(true);
    this.searchQuery.set('');
    this.searchResultCount.set(0);
    this.searchCurrentIndex.set(null);
    this.searchErrorMessage.set(null);
    afterNextRender(
      () => {
        if (this.searchOpen()) this.searchBar()?.focusInput();
      },
      { injector: this.injector },
    );
  }

  protected handleSearch(term: string): void {
    const query = typeof term === 'string' ? term : '';
    this.searchQuery.set(query);
    this.searchErrorMessage.set(null);
    this.xtermArea()?.applySearch(query);
  }

  protected searchNext(): void {
    this.xtermArea()?.nextMatch();
  }

  protected searchPrevious(): void {
    this.xtermArea()?.previousMatch();
  }

  protected handleSearchStateChange(state: TerminalSearchState): void {
    this.searchResultCount.set(state.resultCount);
    this.searchCurrentIndex.set(state.currentIndex);
    this.searchErrorMessage.set(state.errorMessage);
  }

  protected closeSearch(): void {
    this.searchOpen.set(false);
    this.searchQuery.set('');
    this.searchResultCount.set(0);
    this.searchCurrentIndex.set(null);
    this.searchErrorMessage.set(null);
    this.xtermArea()?.closeSearch();
    this.xtermArea()?.focusTerminal();
  }

  private resetSearchState(): void {
    const hadState =
      this.searchOpen() ||
      this.searchQuery() !== '' ||
      this.searchResultCount() > 0 ||
      this.searchCurrentIndex() !== null ||
      this.searchErrorMessage() !== null;
    this.searchOpen.set(false);
    this.searchQuery.set('');
    this.searchResultCount.set(0);
    this.searchCurrentIndex.set(null);
    this.searchErrorMessage.set(null);
    if (hadState) this.xtermArea()?.resetSearch();
  }

  // ---------- Más comandos ----------

  protected runCommand(commandText: string): void {
    this.moreCommandsMenuOpen.set(false);
    this.quickBar()?.focusMoreButton();
    if (!this.sessionActive()) return;
    if (typeof commandText !== 'string' || !isMoreCommandAllowed(commandText)) return;
    this.enqueueInput(`${commandText}\r`, {
      onSuccess: () => {
        this.preferences.addHistoryCommand(commandText);
        this.alert.set(null);
      },
      onError: (problem: TerminalProblem) => {
        this.toast.set(null);
        this.alert.set({ type: 'unknown', message: TERMINAL_COPY.unknown, status: problem.status });
      },
    });
  }

  // ---------- Rutas de proyecto ----------

  protected openProjectPath(path: string): void {
    const normalized = normalizeProjectPath(path);
    const root = this.projectRoot();
    if (!normalized || !isProjectPathConfined(normalized, root)) {
      this.toast.set(null);
      this.alert.set({ type: 'unknown', message: TERMINAL_WINDOW_TOOLS_COPY.pathOutside, status: 400 });
      return;
    }
    const matched = projectPathFromFiles(this.state()?.files ?? [], normalized);
    if (!matched) {
      this.alert.set(null);
      this.toast.set(TERMINAL_WINDOW_TOOLS_COPY.pathMissing);
      return;
    }
    this.selectedDocument.select(matched);
    Promise.resolve(
      this.router.navigate([PROJECT_NAVIGATION_PATH], { queryParams: projectNavigationParams(matched) }),
    ).then(
      (opened) => {
        if (opened === false) this.showPathNavigationFailure();
      },
      () => this.showPathNavigationFailure(),
    );
  }

  private showPathNavigationFailure(): void {
    this.toast.set(null);
    this.alert.set({ type: 'unknown', message: TERMINAL_WINDOW_TOOLS_COPY.pathMissing, status: 0 });
  }

  protected handleActionResult(result: TerminalActionResult): void {
    const feedback = actionFeedbackFor(result);
    if (feedback.channel === 'toast') {
      this.alert.set(null);
      this.toast.set(feedback.message);
    } else {
      this.toast.set(null);
      this.alert.set({ type: 'unknown', message: feedback.message, status: 0 });
    }
  }

  // ---------- Detener sesión, cerrar y diálogo ----------

  protected openStopDialog(): void {
    if (!this.sessionActive() || this.confirmationDialogOpen()) return;
    this.windowMenuOpen.set(false);
    this.moreCommandsMenuOpen.set(false);
    this.confirmationOrigin.set('menu');
    this.dialogError.set('');
    this.confirmationDialogOpen.set(true);
  }

  protected handleCloseRequested(): void {
    if (this.confirmationDialogOpen()) return;
    if (!this.sessionActive()) {
      this.launcherMenuOpen.set(false);
      this.windowMenuOpen.set(false);
      this.moreCommandsMenuOpen.set(false);
      this.closePipWindow();
      this.closeRequested.emit();
      return;
    }
    this.launcherMenuOpen.set(false);
    this.windowMenuOpen.set(false);
    this.moreCommandsMenuOpen.set(false);
    this.confirmationOrigin.set('close');
    this.dialogError.set('');
    this.confirmationDialogOpen.set(true);
  }

  protected confirmStop(): void {
    if (!this.confirmationDialogOpen()) return;
    const origin = this.confirmationOrigin() ?? 'menu';
    this.api.stop(this.token()).subscribe({
      next: (result) => {
        this.confirmationDialogOpen.set(false);
        this.dialogError.set('');
        this.confirmationOrigin.set(null);
        this.applyInfo(result.info);
        this.resetSearchState();
        if (origin === 'close') {
          this.closePipWindow();
          this.closeRequested.emit();
        } else {
          afterNextRender(
            () => {
              this.header()?.focusMenuButton();
            },
            { injector: this.injector },
          );
        }
      },
      error: () => {
        this.dialogError.set(STOP_ERROR_MESSAGE);
        this.confirmDialog()?.focusConfirm();
      },
    });
  }

  protected cancelStopDialog(): void {
    const origin = this.confirmationOrigin();
    this.confirmationDialogOpen.set(false);
    this.dialogError.set('');
    this.confirmationOrigin.set(null);
    if (origin === 'close') this.header()?.focusCloseButton();
    else this.header()?.focusMenuButton();
  }

  // ---------- Minimizar / maximizar / PiP ----------

  protected onMinimizeRequested(): void {
    if (this.confirmationDialogOpen()) return;
    this.stopDrag();
    this.stopResize();
    if (!this.minimized()) {
      this.launcherMenuOpen.set(false);
      this.windowMenuOpen.set(false);
      this.moreCommandsMenuOpen.set(false);
      this.minimized.set(true);
      afterNextRender(
        () => {
          if (this.minimized()) this.header()?.focusRestoreButton();
        },
        { injector: this.injector },
      );
      return;
    }
    this.minimized.set(false);
    afterNextRender(
      () => {
        if (!this.minimized()) this.header()?.focusMinimizeButton();
      },
      { injector: this.injector },
    );
  }

  protected onToggleMaximizeRequested(): void {
    if (this.minimized() || this.confirmationDialogOpen()) return;
    this.stopDrag();
    this.stopResize();
    const host = this.windowHost()?.nativeElement;
    if (!this.maximized()) {
      if (host) {
        this.savedWindowRect = {
          width: host.style.width,
          height: host.style.height,
          left: host.style.left,
          top: host.style.top,
          right: host.style.right,
          bottom: host.style.bottom,
        };
      }
      this.maximized.set(true);
    } else {
      this.maximized.set(false);
      if (host && this.savedWindowRect) {
        host.style.width = this.savedWindowRect.width;
        host.style.height = this.savedWindowRect.height;
        host.style.left = this.savedWindowRect.left;
        host.style.top = this.savedWindowRect.top;
        host.style.right = this.savedWindowRect.right;
        host.style.bottom = this.savedWindowRect.bottom;
      }
    }
    afterNextRender(
      () => {
        this.header()?.focusMaximizeButton();
      },
      { injector: this.injector },
    );
  }

  private pipApi(): PipApi | null {
    if (typeof window === 'undefined') return null;
    const candidate = (window as unknown as { documentPictureInPicture?: { requestWindow?: unknown } })
      .documentPictureInPicture;
    if (!candidate || typeof candidate.requestWindow !== 'function') return null;
    return candidate as PipApi;
  }

  refreshPipAvailability(): void {
    this.pipAvailable.set(this.pipApi() !== null);
  }

  protected onTogglePip(): void {
    if (!this.pipAvailable()) return;
    if (this.pipActive()) {
      this.closePipWindow();
      return;
    }
    if (this.pipOpening) return;
    const api = this.pipApi();
    if (!api) {
      this.pipAvailable.set(false);
      return;
    }
    let request: Promise<Window>;
    this.pipOpening = true;
    try {
      request = Promise.resolve(api.requestWindow({ width: 480, height: 320 }));
    } catch {
      this.pipOpening = false;
      this.handlePipFailure();
      return;
    }
    request.then(
      (pipWindow) => {
        this.pipOpening = false;
        if (this.pipDestroyed || this.pipActive() || this.pipWindow) {
          if (typeof pipWindow.close === 'function') {
            try {
              pipWindow.close();
            } catch {
              /* la ventana sobrante pudo cerrarse ya */
            }
          }
          return;
        }
        try {
          this.setupPipWindow(pipWindow);
          this.pipActive.set(true);
          this.schedulePipRefit(this.pipSession, true);
        } catch {
          this.closePipWindow(false);
          this.handlePipFailure();
        }
      },
      () => {
        this.pipOpening = false;
        this.handlePipFailure();
      },
    );
  }

  private handlePipFailure(): void {
    this.pipOpening = false;
    this.pipActive.set(false);
    this.toast.set(null);
    this.alert.set({ type: 'unknown', message: TERMINAL_COPY.unknown, status: 0 });
  }

  /**
   * Mueve la ventana real (#windowHost con xterm, cabecera y controles) al
   * documento de la ventana PiP, copiando antes los estilos locales (hojas
   * `link[rel=stylesheet]` y `style`) sin scripts, iframes ni URLs externas.
   */
  private setupPipWindow(pipWindow: Window): void {
    const doc = pipWindow.document;
    const host = this.windowHost()?.nativeElement;
    if (!doc || !doc.body || !host) throw new Error('PiP no disponible');
    this.resetPipRefitSchedule();
    this.pipSession += 1;
    this.pipWindow = pipWindow;
    this.copyStylesTo(doc);
    doc.documentElement.className = document.documentElement.className;
    doc.title = TERMINAL_COPY.title;
    doc.body.classList.add('agent-terminal-pip');
    const anchor = document.createComment('agent-terminal-pip-anchor');
    host.parentNode?.insertBefore(anchor, host);
    this.pipAnchor = anchor;
    host.style.left = '';
    host.style.top = '';
    host.style.width = '';
    host.style.height = '';
    doc.body.append(host);
    host.classList.add('is-pip');
    this.pipPageHideListener = () => {
      this.leavePipWindow();
    };
    this.pipResizeListener = () => {
      this.xtermArea()?.refit();
    };
    if (typeof pipWindow.addEventListener === 'function') {
      pipWindow.addEventListener('pagehide', this.pipPageHideListener);
      pipWindow.addEventListener('resize', this.pipResizeListener);
    }
    if (typeof doc.addEventListener === 'function') {
      doc.addEventListener('keydown', this.handleDocumentKeydown);
    }
  }

  /** Copia al head del PiP los estilos de la página (solo hojas locales y bloques style). */
  private copyStylesTo(targetDoc: Document): void {
    if (typeof document === 'undefined' || !targetDoc.head) return;
    for (const node of Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))) {
      if (node.tagName === 'LINK') {
        const href = (node as HTMLLinkElement).href;
        if (!href) continue;
        const link = targetDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        let settled = false;
        const onSettled = (): void => {
          if (settled) return;
          settled = true;
          this.handlePipStyleSettled();
        };
        link.addEventListener('load', onSettled);
        link.addEventListener('error', onSettled);
        this.pipStyleCleanups.push(() => {
          link.removeEventListener('load', onSettled);
          link.removeEventListener('error', onSettled);
        });
        this.pipPendingStyles += 1;
        targetDoc.head.append(link);
      } else {
        const style = targetDoc.createElement('style');
        style.textContent = node.textContent ?? '';
        targetDoc.head.append(style);
      }
    }
  }

  private resetPipRefitSchedule(): void {
    if (this.pipRefitFrame !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.pipRefitFrame);
    }
    this.pipRefitFrame = null;
    if (this.pipRefitFallback !== null) {
      clearTimeout(this.pipRefitFallback);
      this.pipRefitFallback = null;
    }
    this.pipStylesReadyCallback = null;
    for (const cleanup of this.pipStyleCleanups) cleanup();
    this.pipStyleCleanups = [];
    this.pipPendingStyles = 0;
  }

  private handlePipStyleSettled(): void {
    if (this.pipPendingStyles > 0) this.pipPendingStyles -= 1;
    if (this.pipPendingStyles > 0) return;
    if (this.pipRefitFallback !== null) {
      clearTimeout(this.pipRefitFallback);
      this.pipRefitFallback = null;
    }
    const callback = this.pipStylesReadyCallback;
    this.pipStylesReadyCallback = null;
    callback?.();
  }

  /**
   * Programa el refit tras el render de Angular (geometría reaplicada/quitar
   * estilos en línea) y, al abrir, tras cargar las hojas copiadas (con espera
   * acotada si alguna no dispara load/error). Luego espera a un frame de
   * animación para que el navegador aplique layout/estilos.
   */
  private schedulePipRefit(sessionId: number, waitForStyles: boolean): void {
    afterNextRender(
      () => {
        if (sessionId !== this.pipSession) return;
        if (waitForStyles && this.pipPendingStyles > 0) {
          this.pipStylesReadyCallback = () => {
            this.pipStylesReadyCallback = null;
            this.schedulePipRefitFrame(sessionId);
          };
          this.pipRefitFallback = setTimeout(() => {
            this.pipRefitFallback = null;
            const callback = this.pipStylesReadyCallback;
            this.pipStylesReadyCallback = null;
            callback?.();
          }, PIP_STYLE_WAIT_FALLBACK_MS);
          return;
        }
        this.schedulePipRefitFrame(sessionId);
      },
      { injector: this.injector },
    );
  }

  private schedulePipRefitFrame(sessionId: number): void {
    if (sessionId !== this.pipSession || this.pipDestroyed) return;
    const run = (): void => {
      this.pipRefitFrame = null;
      if (sessionId !== this.pipSession || this.pipDestroyed) return;
      this.xtermArea()?.refit();
    };
    if (typeof requestAnimationFrame === 'function') {
      this.pipRefitFrame = requestAnimationFrame(() => run());
    } else {
      queueMicrotask(run);
    }
  }

  /** Devuelve la ventana real a su ancla en el documento principal y limpia clases, listeners y referencias. */
  private leavePipWindow(refit = true): void {
    const pipWindow = this.pipWindow;
    const anchor = this.pipAnchor;
    const host = this.windowHost()?.nativeElement;
    this.resetPipRefitSchedule();
    this.pipSession += 1;
    const sessionId = this.pipSession;
    if (pipWindow) {
      try {
        if (this.pipPageHideListener && typeof pipWindow.removeEventListener === 'function') {
          pipWindow.removeEventListener('pagehide', this.pipPageHideListener);
        }
        if (this.pipResizeListener && typeof pipWindow.removeEventListener === 'function') {
          pipWindow.removeEventListener('resize', this.pipResizeListener);
        }
        if (typeof pipWindow.document?.removeEventListener === 'function') {
          pipWindow.document.removeEventListener('keydown', this.handleDocumentKeydown);
        }
        pipWindow.document?.body?.classList.remove('agent-terminal-pip');
      } catch {
        /* la ventana pudo cerrarse ya */
      }
    }
    if (host) {
      host.classList.remove('is-pip');
      const mainDocument = typeof document !== 'undefined' ? document : null;
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(host, anchor);
      } else if (host.ownerDocument !== mainDocument && host.parentNode) {
        host.parentNode.removeChild(host);
      }
    }
    anchor?.remove();
    this.pipAnchor = null;
    this.pipWindow = null;
    this.pipPageHideListener = null;
    this.pipResizeListener = null;
    this.pipActive.set(false);
    if (refit) this.schedulePipRefit(sessionId, false);
  }

  private closePipWindow(refit = true): void {
    const pipWindow = this.pipWindow;
    if (!pipWindow && !this.pipAnchor) {
      this.resetPipRefitSchedule();
      this.pipActive.set(false);
      return;
    }
    this.leavePipWindow(refit);
    if (pipWindow && typeof pipWindow.close === 'function') {
      try {
        pipWindow.close();
      } catch {
        /* la ventana pudo cerrarse ya */
      }
    }
  }

  // ---------- Flujos existentes U1/U2 ----------

  protected startFromMenu(command: string): void {
    this.launcherMenuOpen.set(false);
    this.startSession(command);
  }

  protected insertFromHistory(command: string): void {
    this.launcherMenuOpen.set(false);
    this.xtermArea()?.insertCommand(command);
    this.xtermArea()?.focusTerminal();
  }

  protected selectGate(id: string): void {
    if (!this.sessionActive() || this.gateState() !== 'ok') return;
    if (!this.gates().some((gate) => gate.id === id)) return;
    this.selectedGateId.set(id);
  }

  protected openArtifact(path: string): void {
    const gate = this.selectedGate();
    if (!this.sessionActive() || this.gateState() !== 'ok' || !gate || gate.artifactExists !== true) return;
    const gatePath = normalizeArtifactPath(gate.artifactPath ?? '');
    const requested = normalizeArtifactPath(path);
    if (!requested || requested !== gatePath) return;
    if (!isArtifactPathAllowed(requested)) {
      this.alert.set({ type: 'unknown', message: TERMINAL_HEADER_COPY.artifactPathInvalid, status: 400 });
      this.toast.set(null);
      return;
    }
    this.selectedDocument.select(requested);
    const queryParams = artifactQueryParams(requested, this.context(), gate);
    Promise.resolve(this.router.navigate([ARTIFACT_NAVIGATION_PATH], { queryParams })).then(
      (opened) => {
        if (opened === false) this.showArtifactNavigationFailure();
      },
      () => this.showArtifactNavigationFailure(),
    );
  }

  protected sendResponse(label: string): void {
    if (!this.sessionActive()) return;
    const command = QUICK_COMMAND_BAR_COMMANDS.find(
      (candidate) => candidate.label === label && candidate.mode === 'send',
    );
    if (!command) return;
    this.enqueueInput(`${command.text}\r`, {
      onSuccess: () => {
        this.preferences.addHistoryCommand(command.text);
        this.alert.set(null);
        this.toast.set(TERMINAL_HEADER_COPY.responseSentPrefix + label);
      },
      onError: (problem: TerminalProblem) => {
        this.toast.set(null);
        this.alert.set({ type: 'unknown', message: TERMINAL_HEADER_COPY.sendFailure, status: problem.status });
      },
    });
  }

  protected insertRequestChanges(prefix: string): void {
    if (!this.sessionActive()) return;
    this.xtermArea()?.insertCommand(prefix);
    this.xtermArea()?.focusTerminal();
  }

  protected sendInput(data: string): void {
    if (!this.sessionActive() || !data) return;
    if (data !== '\r' && data !== '\n') this.lastSubmittedLine = null;
    this.enqueueInput(data, { onError: (problem) => this.handleSubmittedLineFailure(problem) });
  }

  private enqueueInput(
    data: string,
    callbacks?: { onSuccess?: () => void; onError?: (problem: TerminalProblem) => void },
  ): void {
    if (!data) return;
    this.inputQueue.push({ data, onSuccess: callbacks?.onSuccess, onError: callbacks?.onError });
    if (this.inputInFlight) return;
    this.flushInputQueue();
  }

  private flushInputQueue(): void {
    const entry = this.inputQueue.shift();
    if (entry === undefined) {
      this.inputInFlight = false;
      return;
    }
    this.inputInFlight = true;
    this.api.input(entry.data, this.token()).subscribe({
      next: () => {
        entry.onSuccess?.();
        this.flushInputQueue();
      },
      error: (problem: TerminalProblem) => {
        if (entry.onError) entry.onError(problem);
        else this.alert.set(problem);
        this.flushInputQueue();
      },
    });
  }

  private handleSubmittedLineFailure(problem: TerminalProblem): void {
    const line = this.lastSubmittedLine;
    if (line && isRequestChangesSubmitted(line)) {
      this.toast.set(null);
      this.alert.set({ type: 'unknown', message: TERMINAL_HEADER_COPY.sendFailure, status: problem.status });
    } else {
      this.alert.set(problem);
    }
    this.lastSubmittedLine = null;
  }

  protected handleResized(dimensions: TerminalDimensions): void {
    if (!this.sessionActive() || !this.token()) return;
    this.api.resize(dimensions.cols, dimensions.rows, this.token()).subscribe({
      error: () => {
        /* el redimensionado es best-effort */
      },
    });
  }

  protected recordCommand(line: string): void {
    this.preferences.addHistoryCommand(line);
    this.lastSubmittedLine = line;
    if (isRequestChangesSubmitted(line)) {
      this.toast.set(TERMINAL_HEADER_COPY.responseSentRequestChanges);
    }
  }

  protected retryLastAction(): void {
    this.retry.emit();
    this.clearSlowNotice();
    const problem = this.alert();
    if (problem && (problem.type === 'state-load' || problem.type === 'metrics-load')) {
      this.retryStateLoad();
      return;
    }
    if (!problem) {
      if (this.retryContext === 'start') this.retryStart();
      else this.loadState();
      return;
    }
    if (problem.type === 'allowlist') {
      this.launcherMenuOpen.set(true);
      return;
    }
    if (problem.type === 'connection' || problem.type === 'session-start') {
      if (this.retryContext === 'start') this.retryStart();
      else this.loadState();
    }
  }

  protected retryStateLoad(): void {
    this.clearSlowNotice();
    this.retryContext = 'load';
    const hadState = this.state() !== null;
    if (!hadState) this.sessionState.set('loading');
    this.cancelSlowNotice = this.api.scheduleSlowNotice(() => {
      if (this.retryContext === 'load') this.slowNotice.set(TERMINAL_COPY.slowConnection);
    });
    this.api.getState().subscribe({
      next: (state) => {
        this.clearSlowNotice();
        this.retryContext = null;
        this.applyState(state);
        this.focusAfterStateRecovery();
      },
      error: (problem: TerminalProblem) => {
        this.clearSlowNotice();
        this.alert.set(stateLoadProblem(problem.status));
        this.sessionState.set('error');
      },
    });
  }

  protected handleXtermRetry(): void {
    const problem = this.alert();
    if (problem && problem.type === 'allowlist') {
      this.launcherMenuOpen.set(true);
      return;
    }
    if (this.retryContext === 'start') this.retryStart();
    else this.loadState();
  }

  private loadState(): void {
    this.retryContext = 'load';
    this.alert.set(null);
    this.clearSlowNotice();
    this.sessionState.set('loading');
    this.cancelSlowNotice = this.api.scheduleSlowNotice(() => {
      if (this.sessionState() === 'loading') this.slowNotice.set(TERMINAL_COPY.slowConnection);
    });
    this.api.getState().subscribe({
      next: (state) => {
        this.clearSlowNotice();
        this.retryContext = null;
        this.applyState(state);
      },
      error: (problem: TerminalProblem) => {
        this.clearSlowNotice();
        this.alert.set(stateLoadProblem(problem.status));
        this.sessionState.set('error');
      },
    });
  }

  private retryStart(): void {
    const stored = this.resolvedLastLauncher();
    const candidate = isAllowedLauncher(stored) ? stored : this.lastAttemptedCommand;
    if (isAllowedLauncher(candidate)) this.startSession(candidate);
    else this.launcherMenuOpen.set(true);
  }

  private startSession(command: string): void {
    if (this.sessionActive()) return;
    if (!isAllowedLauncher(command)) return;
    const dimensions = this.xtermArea()?.dimensions() ?? { cols: 100, rows: 30 };
    this.lastAttemptedCommand = command;
    this.retryContext = 'start';
    this.startRequested.emit(command);
    this.alert.set(null);
    this.clearSlowNotice();
    this.sessionState.set('loading');
    this.cancelSlowNotice = this.api.scheduleSlowNotice(() => {
      if (this.sessionState() === 'loading' && this.retryContext === 'start') {
        this.slowNotice.set(TERMINAL_COPY.slowConnection);
      }
    });
    this.api.start(command, this.token(), dimensions).subscribe({
      next: (result) => {
        this.clearSlowNotice();
        this.alert.set(null);
        this.retryContext = null;
        this.preferences.setLastLauncher(command);
        this.applyInfo(result.info);
        if (this.sessionActive()) {
          Promise.resolve().then(() => this.xtermArea()?.focusTerminal());
        }
      },
      error: (problem: TerminalProblem) => {
        this.clearSlowNotice();
        this.alert.set(problem);
        this.sessionState.set('error');
      },
    });
  }

  private applyState(state: AgentState): void {
    this.state.set(state);
    this.alert.set(null);
    this.slowNotice.set(null);
    const active = state.info.running && state.info.available;
    this.sessionState.set(active ? 'active' : 'idle');
    if (!active) this.resetSearchState();
  }

  private applyInfo(info: TerminalSessionInfo): void {
    const current = this.state();
    if (current) {
      this.state.set({ ...current, info });
    } else {
      this.state.set({
        info,
        buffer: '',
        files: [],
        metrics: null,
        context: { intent: '', phase: null, stage: null, status: null, contextState: 'unreadable' },
        gates: [],
        gateState: 'manual',
      });
    }
    if (info.running && info.available) {
      this.sessionState.set('active');
    } else if (!info.running || !info.available) {
      this.sessionState.set('idle');
      this.alert.set(null);
      this.slowNotice.set(null);
      this.resetSearchState();
    }
  }

  private handleMessage(message: TerminalConnectionMessage): void {
    if (message.kind === 'event') {
      this.handleStreamEvent(message.event);
      return;
    }
    if (message.kind === 'refresh-start') {
      this.clearSlowNotice();
      this.cancelSlowNotice = this.api.scheduleSlowNotice(() => {
        this.slowNotice.set(TERMINAL_COPY.slowConnection);
      });
      return;
    }
    if (message.kind === 'state') {
      this.clearSlowNotice();
      this.retryContext = null;
      this.applyState(message.state);
      return;
    }
    this.clearSlowNotice();
    this.alert.set(stateLoadProblem(message.problem.status));
    this.sessionState.set('error');
    this.retryContext = 'load';
  }

  private handleStreamEvent(event: TerminalStreamEvent): void {
    if (event.kind === 'data') {
      this.xtermArea()?.writeOutput(event.data);
    } else if (event.kind === 'state') {
      this.applyInfo(event.info);
    } else if (event.kind === 'files') {
      const current = this.state();
      if (current) this.state.set({ ...current, files: event.files });
    }
  }

  private showArtifactNavigationFailure(): void {
    this.alert.set({ type: 'unknown', message: TERMINAL_HEADER_COPY.artifactNavigationFailed, status: 0 });
    this.toast.set(null);
  }

  private focusAfterStateRecovery(): void {
    afterNextRender(
      () => {
        if (this.widthClass() === 'compact') this.header()?.focusStatusChip();
        else this.header()?.focusStartButton();
      },
      { injector: this.injector },
    );
  }

  private observeWidth(): void {
    const element = this.windowHost()?.nativeElement;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width > 0) this.widthClass.set(classifyWidthClass(rect.width));
    if (typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width ?? 0;
      if (width > 0) this.widthClass.set(classifyWidthClass(width));
    });
    this.resizeObserver.observe(element);
  }

  private clearSlowNotice(): void {
    if (this.cancelSlowNotice) {
      this.cancelSlowNotice();
      this.cancelSlowNotice = null;
    }
    this.slowNotice.set(null);
  }
}
