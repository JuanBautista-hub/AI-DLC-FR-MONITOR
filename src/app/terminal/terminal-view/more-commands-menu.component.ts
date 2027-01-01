import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  viewChildren,
} from '@angular/core';
import {
  MORE_COMMANDS,
  TERMINAL_WINDOW_TOOLS_COPY,
  moreCommandAriaLabel,
  resolveMoreCommand,
} from './terminal-window-tools.models';

/**
 * Menú Más comandos (`[...]`) separado del menú de ventana. Presentacional:
 * resuelve cada etiqueta contra el catálogo fijo `quick-commands.ts` y emite su
 * texto ejecutable; no renderiza el botón `[...]` ni abre `WindowMenu`.
 */
@Component({
  selector: 'app-more-commands-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open() && sessionActive()) {
      <div
        role="menu"
        [attr.aria-label]="menuLabel"
        class="absolute top-full right-0 z-50 mt-1 flex min-w-[13rem] flex-col rounded-md border border-border bg-panel py-1 shadow-lg"
        data-testid="more-commands-menu"
        (keydown)="onMenuKeydown($event)"
      >
        @for (command of commands(); track $index) {
          <button
            #menuItem
            type="button"
            role="menuitem"
            class="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-[-2px]"
            [attr.data-testid]="'more-commands-item-' + $index"
            [attr.data-command]="command"
            [attr.aria-label]="ariaLabel(command)"
            (click)="activate(command)"
            (keydown.enter)="activateFromKey($event, command)"
            (keydown.space)="activateFromKey($event, command)"
          >
            {{ command }}
          </button>
        }
      </div>
    }
  `,
})
export class MoreCommandsMenuComponent {
  readonly open = input<boolean>(false);
  readonly commands = input<readonly string[]>(MORE_COMMANDS);
  readonly sessionActive = input<boolean>(false);

  readonly run = output<string>();
  readonly close = output<void>();

  protected readonly menuLabel = TERMINAL_WINDOW_TOOLS_COPY.moreCommandsLabel;
  protected readonly visible = computed(() => this.open() && this.sessionActive());

  private readonly menuItems = viewChildren<ElementRef<HTMLButtonElement>>('menuItem');

  constructor() {
    effect(() => {
      if (!this.visible()) return;
      queueMicrotask(() => {
        if (this.visible()) this.focusFirst();
      });
    });
  }

  focusFirst(): void {
    const first = this.menuItems()[0]?.nativeElement;
    first?.focus();
  }

  protected ariaLabel(label: string): string {
    return moreCommandAriaLabel(label);
  }

  protected activate(label: string): void {
    if (!this.sessionActive()) return;
    this.run.emit(resolveMoreCommand(label));
  }

  protected activateFromKey(event: Event, label: string): void {
    event.preventDefault();
    this.activate(label);
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close.emit();
      return;
    }
    const list = this.menuItems().map((item) => item.nativeElement);
    if (!list.length) return;
    if (event.key === 'Home') {
      event.preventDefault();
      list[0].focus();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      list[list.length - 1].focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const active = document.activeElement as HTMLElement | null;
    let index = list.findIndex((item) => item === active);
    if (index < 0) index = 0;
    else index = (index + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    list[index].focus();
  }
}
