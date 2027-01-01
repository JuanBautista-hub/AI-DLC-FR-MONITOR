import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core';
import { TERMINAL_COPY, type AidlcContext, type GatePending, type SystemMetricSample } from './terminal-api.models';
import {
  TERMINAL_HEADER_COPY,
  contextLines,
  effectiveGateId,
  type TerminalContextState,
  type TerminalGateState,
  type TerminalWidthClass,
} from './terminal-header.models';
import { TERMINAL_WINDOW_TOOLS_COPY, compactGateLabel, windowControlsState } from './terminal-window-tools.models';
import { GateChipGroupComponent } from './gate-chip-group.component';
import { ReviewArtifactButtonComponent } from './review-artifact-button.component';
import { SystemStatusChipComponent } from './system-status-chip.component';

/**
 * Cabecera de la ventana: en estado normal conserva la fila 1 de U2 con los
 * controles reales `[-][#][PiP][x][⋮]` y la fila 2 de contexto/Gates/revisión;
 * en estado minimizado muestra solo la barra compacta con título, chip,
 * indicador exacto de Gate y `[^]`. Los controles viven fuera de `aria-hidden`.
 */
@Component({
  selector: 'app-agent-terminal-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SystemStatusChipComponent, GateChipGroupComponent, ReviewArtifactButtonComponent],
  template: `
    <header
      class="agent-terminal-header flex w-full h-auto min-w-0 flex-col border-b border-slate-200 bg-white select-none"
      data-testid="agent-terminal-header"
    >
      @if (minimized()) {
        <div
          class="flex min-h-11 min-w-0 flex-wrap items-center gap-2 bg-[#1e1b4b] px-3 py-2 text-white"
          data-testid="agent-terminal-header-compact"
        >
          <h2
            id="agent-terminal-heading"
            class="m-0 flex shrink-0 items-center gap-1.5 text-xs font-semibold text-white whitespace-nowrap"
          >
            <i class="fa-solid fa-robot" aria-hidden="true"></i>
            {{ title() }}
          </h2>
          <app-system-status-chip
            class="inline-flex shrink-0 items-center whitespace-nowrap"
            #statusChip
            [loading]="loading()"
            [metrics]="metrics()"
            [widthClass]="widthClass()"
          />
          <span
            class="truncate rounded-full border border-white/30 bg-white/10 px-2 py-0.5 text-[11px] text-white"
            data-testid="compact-gate-indicator"
          >
            {{ compactGate() }}
          </span>
          <button
            #restoreButton
            type="button"
            class="btn agent-terminal-control ms-auto shrink-0"
            data-testid="agent-terminal-restore"
            [attr.aria-label]="controls().minimize.label"
            [attr.title]="controls().minimize.label"
            (click)="minimizeRequested.emit()"
          >
            <i [class]="'fa-solid fa-fw ' + controls().minimize.icon" aria-hidden="true"></i>
          </button>
        </div>
      } @else {
        <div
          class="flex min-h-11 min-w-0 items-center justify-between gap-3 bg-[#1e1b4b] px-3 py-2"
          data-testid="agent-terminal-header-row1"
        >
          <div class="flex min-w-0 items-center gap-2.5" data-testid="agent-terminal-header-row1-left">
            <h2
              id="agent-terminal-heading"
              class="m-0 flex shrink-0 items-center gap-1.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <i class="fa-solid fa-robot" aria-hidden="true"></i>
              {{ title() }}
            </h2>
            <button
              #startButton
              type="button"
              class="btn agent-terminal-control is-start shrink-0 whitespace-nowrap"
              data-testid="agent-terminal-start"
              [attr.aria-label]="startAriaLabel"
              aria-haspopup="menu"
              [attr.aria-expanded]="menuOpen()"
              [attr.aria-disabled]="loading() ? 'true' : null"
              (click)="requestStart()"
            >
              <i class="fa-solid fa-play fa-fw" aria-hidden="true"></i>
              {{ startText }}
            </button>
          </div>
          <div class="flex shrink-0 items-center gap-2" data-testid="agent-terminal-header-row1-right">
            <app-system-status-chip
              class="inline-flex shrink-0 items-center whitespace-nowrap"
              #statusChip
              [loading]="loading()"
              [metrics]="metrics()"
              [widthClass]="widthClass()"
            />
            <button
              #minimizeButton
              type="button"
              class="btn agent-terminal-control px-2! shrink-0"
              data-testid="agent-terminal-minimize"
              [attr.aria-label]="controls().minimize.label"
              [attr.title]="controls().minimize.label"
              (click)="minimizeRequested.emit()"
            >
              <i [class]="'fa-solid fa-fw ' + controls().minimize.icon" aria-hidden="true"></i>
            </button>
            <button
              #maximizeButton
              type="button"
              class="btn agent-terminal-control px-2! shrink-0"
              data-testid="agent-terminal-maximize"
              [attr.aria-label]="controls().maximize.label"
              [attr.title]="controls().maximize.label"
              (click)="toggleMaximizeRequested.emit()"
            >
              <i [class]="'fa-solid fa-fw ' + controls().maximize.icon" aria-hidden="true"></i>
            </button>
            <span class="group relative inline-flex shrink-0">
              <button
                #pipButton
                type="button"
                class="btn agent-terminal-control px-2! shrink-0 aria-disabled:opacity-60"
                data-testid="agent-terminal-pip"
                [attr.aria-label]="controls().pip.label"
                [attr.title]="controls().pip.label"
                [attr.aria-pressed]="controls().pip.pressed === null ? null : controls().pip.pressed"
                [attr.aria-disabled]="controls().pip.disabled ? 'true' : null"
                [attr.aria-describedby]="controls().pip.disabled ? 'agent-terminal-pip-tooltip' : null"
                (click)="requestPip()"
              >
                <i [class]="'fa-solid fa-fw ' + controls().pip.icon" aria-hidden="true"></i>
              </button>
              @if (controls().pip.disabled && controls().pip.tooltip) {
                <span
                  id="agent-terminal-pip-tooltip"
                  role="tooltip"
                  data-testid="agent-terminal-pip-tooltip"
                  class="pointer-events-none absolute end-0 top-full z-30 mt-1 w-max max-w-xs rounded border border-border bg-panel px-2 py-1 text-[11px] text-ink opacity-0 shadow group-focus-within:opacity-100 group-hover:opacity-100"
                  >{{ controls().pip.tooltip }}</span
                >
              }
            </span>
            <button
              #closeButton
              type="button"
              class="btn agent-terminal-control px-2! shrink-0"
              data-testid="agent-terminal-close"
              [attr.aria-label]="controls().close.label"
              [attr.title]="controls().close.label"
              (click)="closeRequested.emit()"
            >
              <i [class]="'fa-solid fa-fw ' + controls().close.icon" aria-hidden="true"></i>
            </button>
            <span class="relative inline-flex shrink-0" data-testid="agent-terminal-window-menu-anchor">
              <button
                #menuButton
                type="button"
                class="btn agent-terminal-control px-2! shrink-0"
                data-testid="agent-terminal-window-menu"
                [attr.aria-label]="controls().menu.label"
                [attr.title]="controls().menu.label"
                aria-haspopup="menu"
                [attr.aria-expanded]="windowMenuOpen()"
                (click)="menuRequested.emit()"
              >
                <i [class]="'fa-solid fa-fw ' + controls().menu.icon" aria-hidden="true"></i>
              </button>
              <ng-content select="[window-menu]" />
            </span>
          </div>
        </div>
        <div
          class="flex min-w-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2"
          data-testid="agent-terminal-header-row2"
        >
          <div class="flex min-w-0 flex-col" data-testid="agent-terminal-header-row2-left">
            <div
              class="flex min-w-0 flex-col"
              data-testid="agent-terminal-context"
              [attr.aria-label]="contextAriaLabel()"
            >
              <span class="truncate text-xs font-medium text-slate-800" data-testid="agent-terminal-context-primary">{{
                contextView().primary
              }}</span>
              @if (contextView().secondary) {
                <span class="truncate text-xs text-slate-600" data-testid="agent-terminal-context-secondary">{{
                  contextView().secondary
                }}</span>
              }
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-2" data-testid="agent-terminal-header-row2-right">
            @if (loading()) {
              <span
                class="rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                data-testid="gate-loading"
              >
                {{ gateLoadingText }}
              </span>
            } @else {
              <app-gate-chip-group
                [gates]="gates()"
                [sessionActive]="sessionActive()"
                [contextState]="contextState()"
                [gateState]="gateState()"
                [manualMode]="manualMode()"
                [selectedGateId]="selectedGateId()"
                (select)="gateSelected.emit($event)"
              />
            }
            <app-review-artifact-button
              [gate]="reviewGate()"
              [sessionActive]="reviewSessionActive()"
              [contextState]="contextState()"
              [gateState]="reviewGateState()"
              (open)="reviewRequested.emit($event)"
            />
          </div>
        </div>
      }
    </header>
  `,
})
export class AgentTerminalHeaderComponent {
  readonly loading = input<boolean>(false);
  readonly sessionActive = input<boolean>(false);
  readonly menuOpen = input<boolean>(false);
  readonly metrics = input<SystemMetricSample | null>(null);
  readonly context = input<AidlcContext | null>(null);
  readonly gates = input<readonly GatePending[]>([]);
  readonly gateState = input<TerminalGateState>('ok');
  readonly manualMode = input<boolean>(false);
  readonly contextState = input<TerminalContextState>('ok');
  readonly selectedGateId = input<string | null>(null);
  readonly widthClass = input<TerminalWidthClass>('wide');
  readonly title = input<string>(TERMINAL_COPY.title);
  readonly minimized = input<boolean>(false);
  readonly maximized = input<boolean>(false);
  readonly pipAvailable = input<boolean>(false);
  readonly pipActive = input<boolean>(false);
  readonly windowMenuOpen = input<boolean>(false);

  readonly startRequested = output<void>();
  readonly gateSelected = output<string>();
  readonly reviewRequested = output<string>();
  readonly minimizeRequested = output<void>();
  readonly toggleMaximizeRequested = output<void>();
  readonly togglePipRequested = output<void>();
  readonly closeRequested = output<void>();
  readonly menuRequested = output<void>();

  protected readonly startText = TERMINAL_COPY.startButton;
  protected readonly startAriaLabel = TERMINAL_COPY.startAriaLabel;
  protected readonly gateLoadingText = TERMINAL_HEADER_COPY.gateLoading;
  protected readonly controlsCopy = TERMINAL_WINDOW_TOOLS_COPY;

  protected readonly controls = computed(() =>
    windowControlsState({
      minimized: this.minimized(),
      maximized: this.maximized(),
      pipAvailable: this.pipAvailable(),
      pipActive: this.pipActive(),
      windowMenuOpen: this.windowMenuOpen(),
    }),
  );
  protected readonly compactGate = computed(() =>
    compactGateLabel(this.gates(), this.sessionActive(), this.gateState()),
  );

  protected readonly contextView = computed(() => contextLines(this.loading(), this.context()));
  protected readonly contextAriaLabel = computed(() =>
    !this.loading() && this.contextState() === 'ok' && this.context() ? TERMINAL_HEADER_COPY.contextAria : null,
  );
  protected readonly effectiveGateId = computed(() =>
    effectiveGateId(this.gates(), this.sessionActive(), this.gateState(), this.selectedGateId()),
  );
  protected readonly selectedGate = computed(
    () => this.gates().find((gate) => gate.id === this.effectiveGateId()) ?? null,
  );
  protected readonly reviewSessionActive = computed(() => this.sessionActive() && !this.loading());
  protected readonly reviewGateState = computed<TerminalGateState>(() => (this.loading() ? 'ok' : this.gateState()));
  protected readonly reviewGate = computed<GatePending | null>(() => (this.loading() ? null : this.selectedGate()));

  private readonly startButton = viewChild<ElementRef<HTMLButtonElement>>('startButton');
  private readonly minimizeButton = viewChild<ElementRef<HTMLButtonElement>>('minimizeButton');
  private readonly maximizeButton = viewChild<ElementRef<HTMLButtonElement>>('maximizeButton');
  private readonly restoreButton = viewChild<ElementRef<HTMLButtonElement>>('restoreButton');
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly statusChip = viewChild(SystemStatusChipComponent);

  focusStartButton(): void {
    this.startButton()?.nativeElement.focus();
  }

  focusStatusChip(): void {
    this.statusChip()?.focus();
  }

  focusMinimizeButton(): void {
    this.minimizeButton()?.nativeElement.focus();
  }

  focusMaximizeButton(): void {
    this.maximizeButton()?.nativeElement.focus();
  }

  focusRestoreButton(): void {
    this.restoreButton()?.nativeElement.focus();
  }

  focusMenuButton(): void {
    this.menuButton()?.nativeElement.focus();
  }

  focusCloseButton(): void {
    this.closeButton()?.nativeElement.focus();
  }

  protected requestStart(): void {
    if (this.loading()) return;
    this.startRequested.emit();
  }

  protected requestPip(): void {
    if (this.controls().pip.disabled) return;
    this.togglePipRequested.emit();
  }
}
