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
import { TERMINAL_WINDOW_TOOLS_COPY, windowMenuItems, type WindowMenuItemView } from './terminal-window-tools.models';

/**
 * Menú desplegable de ventana (`[⋮]`) con las cinco acciones de U3. Los ítems
 * deshabilitados usan `aria-disabled` sin `disabled` nativo, son enfocables y
 * exponen su tooltip vía `aria-describedby`; el teclado recorre con salto circular.
 */
@Component({
  selector: 'app-window-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        role="menu"
        [attr.aria-label]="menuLabel"
        class="absolute top-full right-0 z-50 mt-1 flex min-w-[15rem] flex-col rounded-md border border-border bg-panel py-1 shadow-lg"
        data-testid="window-menu"
        (keydown)="onMenuKeydown($event)"
      >
        @for (item of items(); track item.action) {
          <span class="group relative flex">
            <button
              #menuItem
              type="button"
              role="menuitem"
              class="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-panel-2 aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-[-2px]"
              [attr.data-testid]="'window-menu-item-' + item.action"
              [attr.aria-disabled]="item.enabled ? null : 'true'"
              [attr.aria-describedby]="item.enabled ? null : 'window-menu-tooltip-' + item.action"
              [attr.title]="item.enabled ? item.shortcut : item.tooltip"
              (click)="activate(item)"
              (keydown.enter)="activateFromKey($event, item)"
              (keydown.space)="activateFromKey($event, item)"
            >
              <i [class]="'fa-solid fa-fw ' + item.icon" aria-hidden="true"></i>
              <span class="min-w-0 flex-1">{{ item.label }}</span>
              @if (item.shortcut) {
                <span class="text-[10.5px] text-dim" aria-hidden="true"> {{ item.shortcut }}</span>
              }
            </button>
            @if (!item.enabled && item.tooltip) {
              <span
                [id]="'window-menu-tooltip-' + item.action"
                role="tooltip"
                class="pointer-events-none absolute end-0 top-full z-30 mt-1 w-max max-w-xs rounded border border-border bg-panel px-2 py-1 text-[11px] text-ink opacity-0 shadow group-focus-within:opacity-100 group-hover:opacity-100"
                >{{ item.tooltip }}</span
              >
            }
          </span>
        }
      </div>
    }
  `,
})
export class WindowMenuComponent {
  readonly open = input<boolean>(false);
  readonly sessionActive = input<boolean>(false);
  readonly disabledReason = input<string | null>(null);

  readonly search = output<void>();
  readonly export = output<void>();
  readonly copy = output<void>();
  readonly clear = output<void>();
  readonly stop = output<void>();
  readonly close = output<void>();

  protected readonly menuLabel = TERMINAL_WINDOW_TOOLS_COPY.windowMenuLabel;
  protected readonly items = computed<readonly WindowMenuItemView[]>(() =>
    windowMenuItems(this.sessionActive(), this.disabledReason()),
  );

  private readonly menuItems = viewChildren<ElementRef<HTMLButtonElement>>('menuItem');

  constructor() {
    effect(() => {
      if (!this.open()) return;
      queueMicrotask(() => {
        if (this.open()) this.focusFirst();
      });
    });
  }

  focusFirst(): void {
    const first = this.menuItems()[0]?.nativeElement;
    first?.focus();
  }

  protected activate(item: WindowMenuItemView): void {
    if (!item.enabled) return;
    switch (item.action) {
      case 'export':
        this.export.emit();
        return;
      case 'copy':
        this.copy.emit();
        return;
      case 'clear':
        this.clear.emit();
        return;
      case 'search':
        this.search.emit();
        return;
      case 'stop':
        this.stop.emit();
        return;
    }
  }

  protected activateFromKey(event: Event, item: WindowMenuItemView): void {
    event.preventDefault();
    this.activate(item);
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
