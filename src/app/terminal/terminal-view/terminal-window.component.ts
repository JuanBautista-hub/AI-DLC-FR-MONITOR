import {
  AfterViewInit,
  Component,
  DestroyRef,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { AgentTerminalHeaderComponent } from './agent-terminal-header.component';
import { LauncherMenuComponent } from './launcher-menu.component';
import { TerminalApiClient } from './terminal-api-client.service';
import {
  TERMINAL_COPY,
  type AgentState,
  type TerminalConnectionMessage,
  type TerminalProblem,
  type TerminalSessionInfo,
  type TerminalStreamEvent,
} from './terminal-api.models';
import { TerminalFeedbackComponent } from './terminal-feedback.component';
import { isAllowedLauncher, type CommandHistoryEntry } from './terminal-preferences.models';
import { TerminalPreferencesStore } from './terminal-preferences.store';
import {
  TerminalXtermAreaComponent,
  type TerminalAreaState,
  type TerminalDimensions,
} from './terminal-xterm-area.component';

type SessionState = 'idle' | 'loading' | 'active' | 'error';
type RetryContext = 'start' | 'load' | null;

/**
 * Contenedor base de la ventana `/app/terminal`: dueño del estado visual,
 * orquestador de la sesión PTY, del menú Iniciar, del feedback y de xterm.
 */
@Component({
  selector: 'app-terminal-window',
  standalone: true,
  imports: [AgentTerminalHeaderComponent, LauncherMenuComponent, TerminalFeedbackComponent, TerminalXtermAreaComponent],
  template: `
    <section
      class="agent-terminal-window fixed start-3.5 bottom-3.5 z-50 flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-[0_12px_32px_rgb(16_24_40/20%)]"
      data-testid="agent-terminal"
      role="dialog"
      aria-modal="false"
      aria-labelledby="agent-terminal-heading"
    >
      <app-agent-terminal-header
        [loading]="sessionState() === 'loading'"
        [sessionActive]="sessionActive()"
        [menuOpen]="launcherMenuOpen()"
        (startRequested)="toggleLauncherMenu()"
      />
      @if (launcherMenuOpen()) {
        <div class="relative">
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
        [problem]="alert()"
        [slowNotice]="slowNotice()"
        [toast]="toast()"
        (retry)="retryLastAction()"
      />
      <app-terminal-xterm-area
        [state]="xtermState()"
        [sessionActive]="sessionActive()"
        [buffer]="buffer()"
        [projectRoot]="projectRoot()"
        (retry)="handleXtermRetry()"
        (terminalInput)="sendInput($event)"
        (commandSubmitted)="recordCommand($event)"
        (resized)="handleResized($event)"
      />
    </section>
  `,
})
export class TerminalWindowComponent implements AfterViewInit, OnDestroy {
  private readonly api = inject(TerminalApiClient);
  private readonly preferences = inject(TerminalPreferencesStore);
  private readonly viewerData = inject(ViewerDataService);
  private readonly destroyRef = inject(DestroyRef);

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
  readonly alert = signal<TerminalProblem | null>(null);
  readonly slowNotice = signal<string | null>(null);
  readonly toast = signal<string | null>(null);
  readonly launcherMenuOpen = signal<boolean>(false);
  readonly historyLoading = signal<boolean>(false);
  readonly minimized = signal<boolean>(false);
  readonly maximized = signal<boolean>(false);
  readonly selectedGateId = signal<string | null>(null);
  readonly windowOpen = signal<boolean>(true);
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

  private retryContext: RetryContext = null;
  private lastAttemptedCommand: string | null = null;
  private cancelSlowNotice: (() => void) | null = null;
  private readonly inputQueue: string[] = [];
  private inputInFlight = false;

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
  }

  ngAfterViewInit(): void {
    this.preferences.configure(this.viewerData.activeSpace(), this.projectRoot());
    this.header()?.focusStartButton();
    this.loadState();
  }

  ngOnDestroy(): void {
    this.clearSlowNotice();
  }

  protected toggleLauncherMenu(): void {
    if (this.sessionState() === 'loading') return;
    this.launcherMenuOpen.update((open) => !open);
  }

  protected closeLauncherMenu(): void {
    if (!this.launcherMenuOpen()) return;
    this.launcherMenuOpen.set(false);
    this.header()?.focusStartButton();
  }

  protected startFromMenu(command: string): void {
    this.launcherMenuOpen.set(false);
    this.startSession(command);
  }

  protected insertFromHistory(command: string): void {
    this.launcherMenuOpen.set(false);
    this.xtermArea()?.insertCommand(command);
    this.xtermArea()?.focusTerminal();
  }

  protected sendInput(data: string): void {
    if (!this.sessionActive() || !data) return;
    this.inputQueue.push(data);
    if (this.inputInFlight) return;
    this.flushInputQueue();
  }

  private flushInputQueue(): void {
    const data = this.inputQueue.shift();
    if (data === undefined) {
      this.inputInFlight = false;
      return;
    }
    this.inputInFlight = true;
    this.api.input(data, this.token()).subscribe({
      next: () => this.flushInputQueue(),
      error: (problem: TerminalProblem) => {
        this.alert.set(problem);
        this.flushInputQueue();
      },
    });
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
  }

  protected retryLastAction(): void {
    this.retry.emit();
    this.clearSlowNotice();
    const problem = this.alert();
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
        this.alert.set(problem);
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
    this.sessionState.set(state.info.running && state.info.available ? 'active' : 'idle');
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
    this.alert.set(message.problem);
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

  private clearSlowNotice(): void {
    if (this.cancelSlowNotice) {
      this.cancelSlowNotice();
      this.cancelSlowNotice = null;
    }
    this.slowNotice.set(null);
  }
}
