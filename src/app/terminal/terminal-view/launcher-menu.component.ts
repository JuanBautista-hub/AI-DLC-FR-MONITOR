import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { TERMINAL_COPY } from './terminal-api.models';
import { isAllowedLauncher, type CommandHistoryEntry } from './terminal-preferences.models';
import { TERMINAL_LAUNCHERS, type TerminalLauncher } from './terminal-launchers';

/**
 * Menú Iniciar: lanzadores permitidos, último lanzador marcado e historial
 * accionable de hasta 20 comandos. Presentacional; no renderiza Elegir lanzador.
 */
@Component({
  selector: 'app-launcher-menu',
  standalone: true,
  template: `
    @if (open()) {
      <div
        #menuEl
        role="menu"
        [attr.aria-label]="menuLabel"
        data-testid="launcher-menu"
        class="flex min-w-[14rem] flex-col rounded-md border border-border bg-panel py-1 shadow-lg"
        (keydown)="onMenuKeydown($event)"
      >
        @for (launcher of allowedLaunchers(); track launcher.id) {
          <button
            type="button"
            role="menuitem"
            class="flex w-full items-center gap-1.5 px-2 py-1 text-left text-xs hover:bg-panel-2"
            [attr.data-testid]="'launcher-option-' + launcher.id"
            [attr.data-command]="launcher.command"
            [attr.aria-label]="startLabelPrefix + launcher.label"
            [attr.aria-disabled]="sessionActive() ? 'true' : null"
            [attr.title]="sessionActive() ? disabledTooltip : launcher.title"
            (click)="selectLauncher(launcher)"
            (keydown)="onLauncherKeydown($event)"
          >
            <i [class]="'fa-solid fa-fw ' + launcher.icon" aria-hidden="true"></i>
            <span>{{ launcher.label }}</span>
            @if (isLast(launcher)) {
              <i class="fa-solid fa-check" aria-hidden="true"></i>
              <span [attr.aria-label]="lastAriaPrefix + launcher.label">{{ ' ' + lastSuffix }}</span>
            }
          </button>
        }
        <div class="my-1 border-t border-border" role="separator" aria-hidden="true"></div>
        <div class="flex flex-col">
          <span class="px-2 py-1 text-[10px] font-semibold uppercase text-dim" data-testid="launcher-history-heading">
            {{ historyHeading }}
          </span>
          @if (historyLoading()) {
            <p role="status" class="m-0 px-2 py-1 text-xs text-dim" data-testid="launcher-history-loading">
              {{ historyLoadingText }}
            </p>
          } @else if (historyCommands().length === 0) {
            <p class="m-0 px-2 py-1 text-xs text-dim" data-testid="launcher-history-empty">
              {{ historyEmpty }}
            </p>
          } @else {
            @for (command of historyCommands(); track $index) {
              <button
                type="button"
                role="menuitem"
                class="w-full truncate px-2 py-1 text-left text-xs hover:bg-panel-2"
                data-testid="launcher-history-entry"
                [attr.aria-label]="historyInsertPrefix + command"
                (click)="selectHistory(command)"
              >
                {{ command }}
              </button>
            }
          }
        </div>
      </div>
    }
  `,
})
export class LauncherMenuComponent {
  readonly open = input<boolean>(false);
  readonly launchers = input<readonly TerminalLauncher[]>(TERMINAL_LAUNCHERS);
  readonly lastLauncher = input<string | null>(null);
  readonly history = input<readonly (CommandHistoryEntry | string)[]>([]);
  readonly historyLoading = input<boolean>(false);
  readonly sessionActive = input<boolean>(false);
  readonly start = output<string>();
  readonly historySelect = output<string>();
  readonly close = output<void>();

  protected readonly menuLabel = TERMINAL_COPY.menuLabel;
  protected readonly startLabelPrefix = TERMINAL_COPY.launcherStartPrefix;
  protected readonly disabledTooltip = TERMINAL_COPY.launcherDisabledTooltip;
  protected readonly lastSuffix = TERMINAL_COPY.lastSuffix;
  protected readonly lastAriaPrefix = TERMINAL_COPY.lastAriaPrefix;
  protected readonly historyHeading = TERMINAL_COPY.historyHeading;
  protected readonly historyLoadingText = TERMINAL_COPY.historyLoading;
  protected readonly historyEmpty = TERMINAL_COPY.historyEmpty;
  protected readonly historyInsertPrefix = TERMINAL_COPY.historyInsertPrefix;

  private readonly menuEl = viewChild<ElementRef<HTMLElement>>('menuEl');

  protected readonly allowedLaunchers = computed<readonly TerminalLauncher[]>(() =>
    this.launchers().filter((launcher) => isAllowedLauncher(launcher.command)),
  );

  protected readonly historyCommands = computed<string[]>(() =>
    this.history()
      .map((entry) => (typeof entry === 'string' ? entry : entry.command))
      .filter((command) => typeof command === 'string' && command.trim() !== '')
      .slice(0, 20),
  );

  constructor() {
    effect(() => {
      if (!this.open()) return;
      queueMicrotask(() => {
        if (this.open()) this.focusIndex(0);
      });
    });
  }

  protected isLast(launcher: TerminalLauncher): boolean {
    const last = this.lastLauncher();
    return last !== null && last === launcher.command;
  }

  protected selectLauncher(launcher: TerminalLauncher): void {
    if (this.sessionActive()) return;
    this.start.emit(launcher.command);
    this.close.emit();
  }

  protected selectHistory(command: string): void {
    this.historySelect.emit(command);
    this.close.emit();
  }

  protected onLauncherKeydown(event: KeyboardEvent): void {
    if (this.sessionActive() && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close.emit();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const list = this.menuItems();
    if (!list.length) return;
    const active = document.activeElement as HTMLElement | null;
    let index = list.findIndex((item) => item === active);
    if (index < 0) index = 0;
    else index = (index + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    list[index].focus();
  }

  private menuItems(): HTMLElement[] {
    const root = this.menuEl()?.nativeElement;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  }

  private focusIndex(index: number): void {
    const list = this.menuItems();
    if (!list.length) return;
    const target = list[Math.max(0, Math.min(index, list.length - 1))];
    target.focus();
  }
}
