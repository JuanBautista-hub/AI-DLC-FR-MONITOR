import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core';
import type { QuickCommand } from './quick-commands';
import {
  QUICK_COMMAND_BAR_COMMANDS,
  TERMINAL_HEADER_COPY,
  quickCommandAriaLabel,
  quickCommandsState,
  type TerminalGateState,
} from './terminal-header.models';
import { TERMINAL_WINDOW_TOOLS_COPY } from './terminal-window-tools.models';

/**
 * Barra de comandos rápidos (`Approve`, `Request Changes`, `Looks correct`,
 * `Continue`) más el botón `[...]` (`Más comandos`) de U3. Los deshabilitados
 * son enfocables con `aria-disabled` y tooltip; `stateError` es informativo.
 */
@Component({
  selector: 'app-quick-command-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5"
      role="group"
      [attr.aria-label]="barLabel"
      [attr.aria-busy]="stateError() ? 'true' : null"
      data-testid="quick-command-bar"
    >
      <div class="flex min-w-0 flex-wrap items-center gap-1.5">
        @for (command of commands(); track command.id) {
          <span class="group relative inline-flex shrink-0">
            <button
              type="button"
              class="btn inline-flex items-center gap-1 px-2! py-0.5! text-[11px]! aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
              [attr.data-testid]="'quick-command-' + command.id"
              [attr.aria-label]="ariaLabel(command)"
              [attr.aria-disabled]="state().enabled ? null : 'true'"
              [attr.aria-describedby]="state().enabled ? null : tooltipId(command)"
              [attr.title]="state().enabled ? null : state().tooltip"
              (click)="activate(command)"
              (keydown.enter)="activateFromKey($event, command)"
              (keydown.space)="activateFromKey($event, command)"
            >
              <i [class]="'fa-solid ' + command.icon" aria-hidden="true"></i>
              {{ command.label }}
            </button>
            @if (!state().enabled && state().tooltip) {
              <span
                [id]="tooltipId(command)"
                role="tooltip"
                data-testid="quick-command-tooltip"
                class="pointer-events-none absolute start-0 top-full z-10 mt-1 w-max max-w-xs rounded border border-border bg-panel px-2 py-1 text-[11px] text-ink opacity-0 shadow group-focus-within:opacity-100 group-hover:opacity-100"
                >{{ state().tooltip }}</span
              >
            }
          </span>
        }
      </div>
      <span class="group relative inline-flex shrink-0 items-center gap-1" data-testid="quick-command-bar-extra">
        <button
          #moreButton
          type="button"
          class="btn inline-flex shrink-0 items-center aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
          data-testid="quick-command-more"
          [attr.aria-label]="moreLabel"
          [attr.title]="moreLabel"
          aria-haspopup="menu"
          [attr.aria-expanded]="moreMenuOpen()"
          [attr.aria-disabled]="sessionActive() ? null : 'true'"
          [attr.aria-describedby]="sessionActive() ? null : 'quick-command-more-tooltip'"
          (click)="requestMore()"
          (keydown.enter)="requestMoreFromKey($event)"
          (keydown.space)="requestMoreFromKey($event)"
        >
          <i class="fa-solid fa-ellipsis" aria-hidden="true"></i>
        </button>
        @if (!sessionActive()) {
          <span
            id="quick-command-more-tooltip"
            role="tooltip"
            data-testid="quick-command-more-tooltip"
            class="pointer-events-none absolute end-0 top-full z-10 mt-1 w-max max-w-xs rounded border border-border bg-panel px-2 py-1 text-[11px] text-ink opacity-0 shadow group-focus-within:opacity-100 group-hover:opacity-100"
            >{{ noSessionTooltip }}</span
          >
        }
        <ng-content select="[quick-command-menu]" />
      </span>
    </div>
  `,
})
export class QuickCommandBarComponent {
  readonly sessionActive = input<boolean>(false);
  readonly gatePending = input<boolean>(false);
  readonly gateState = input<TerminalGateState>('ok');
  readonly manualMode = input<boolean>(false);
  readonly stateError = input<boolean>(false);
  readonly commands = input<readonly QuickCommand[]>(QUICK_COMMAND_BAR_COMMANDS);
  readonly requestChangesPrefix = input<string>(TERMINAL_HEADER_COPY.requestChangesPrefix);
  readonly moreMenuOpen = input<boolean>(false);
  readonly respond = output<string>();
  readonly insertToXterm = output<string>();
  readonly moreRequested = output<void>();

  protected readonly barLabel = TERMINAL_HEADER_COPY.quickBarLabel;
  protected readonly moreLabel = TERMINAL_WINDOW_TOOLS_COPY.moreCommandsLabel;
  protected readonly noSessionTooltip = TERMINAL_WINDOW_TOOLS_COPY.disabledNoSessionTooltip;
  protected readonly state = computed(() =>
    quickCommandsState(this.sessionActive(), this.gatePending(), this.gateState(), this.manualMode()),
  );

  private readonly moreButton = viewChild<ElementRef<HTMLButtonElement>>('moreButton');

  focusMoreButton(): void {
    this.moreButton()?.nativeElement.focus();
  }

  protected ariaLabel(command: QuickCommand): string {
    return quickCommandAriaLabel(command);
  }

  protected tooltipId(command: QuickCommand): string {
    return `quick-command-tooltip-${command.id}`;
  }

  protected activate(command: QuickCommand): void {
    if (!this.state().enabled) return;
    if (command.mode === 'insert') {
      this.insertToXterm.emit(this.requestChangesPrefix());
      return;
    }
    this.respond.emit(command.label);
  }

  protected activateFromKey(event: Event, command: QuickCommand): void {
    event.preventDefault();
    this.activate(command);
  }

  protected requestMore(): void {
    if (!this.sessionActive()) return;
    this.moreRequested.emit();
  }

  protected requestMoreFromKey(event: Event): void {
    event.preventDefault();
    this.requestMore();
  }
}
