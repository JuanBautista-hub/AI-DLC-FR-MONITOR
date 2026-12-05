import { Component, HostListener, computed, input, output } from '@angular/core';

import {
  MAX_TOASTS,
  toastAriaRole,
  toastIcon,
  visibleToasts,
  type ToastLevel,
  type ToastMessage,
} from './toast.models';

/**
 * Pila de toasts (US5.1). Presentacional: recibe la cola y muestra hasta
 * `maxVisible` avisos con su nivel, icono y contador de ráfaga. Vive dentro de
 * un overlay del CDK (lo monta `ToastService`). Escape cierra el más reciente y
 * los toasts no roban el foco.
 */
@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div
      data-testid="toast-region"
      class="flex flex-col items-end"
      role="region"
      aria-label="Notificaciones"
      aria-live="polite"
    >
      @for (item of visible(); track item.id) {
        <div
          data-testid="toast"
          class="toast"
          [attr.data-level]="item.level"
          [attr.role]="roleFor(item.level)"
          [class.bg-blue]="item.level === 'info'"
          [class.bg-green]="item.level === 'success'"
          [class.bg-yellow]="item.level === 'warning'"
          [class.bg-red]="item.level === 'error'"
        >
          <i [class]="iconFor(item.level)"></i>
          <span data-testid="toast-message">{{ item.message }}</span>
          @if (item.count > 1) {
            <span data-testid="toast-count" class="ml-1 shrink-0 font-semibold">×{{ item.count }}</span>
          }
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  readonly toasts = input<readonly ToastMessage[]>([]);
  readonly maxVisible = input<number>(MAX_TOASTS);
  readonly dismissed = output<string>();

  protected readonly visible = computed(() =>
    visibleToasts(this.toasts(), this.maxVisible()),
  );

  protected roleFor(level: ToastLevel): 'status' | 'alert' {
    return toastAriaRole(level);
  }

  protected iconFor(level: ToastLevel): string {
    return toastIcon(level);
  }

  /** Escape cierra el toast más reciente sin mover el foco. */
  @HostListener('document:keydown.escape', ['$event'])
  protected onEscape(event: Event): void {
    const list = this.visible();
    if (list.length === 0) return;
    event.preventDefault();
    this.dismissed.emit(list[list.length - 1].id);
  }
}
