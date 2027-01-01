import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input } from '@angular/core';
import type { SystemMetricSample } from './terminal-api.models';
import { metricsChipState, type TerminalWidthClass } from './terminal-header.models';

/**
 * Chip presentacional de CPU/RAM: estados carga, OK, parcial y error total.
 * En ancho compacto (640–1023 px) acorta el texto y expone el tooltip completo
 * por foco mediante `aria-describedby`; en ancho amplio no es interactivo.
 */
@Component({
  selector: 'app-system-status-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="group relative inline-flex min-w-0 items-center gap-1 rounded-full border border-border bg-panel-2 px-2 py-0.5 text-[11px] text-ink focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
      data-testid="system-status-chip"
      [attr.data-status]="view().status"
      [attr.role]="view().live ? 'status' : null"
      [attr.aria-live]="view().live ? 'polite' : null"
      [attr.aria-label]="view().ariaLabel"
      [attr.tabindex]="compactFocusable() ? '0' : null"
      [attr.aria-describedby]="compactFocusable() ? tooltipId : null"
    >
      <i
        class="fa-solid"
        [class.fa-spinner]="view().status === 'loading'"
        [class.fa-spin]="view().status === 'loading'"
        [class.fa-gauge-high]="view().status === 'default'"
        [class.fa-circle-half-stroke]="view().status === 'partial'"
        [class.fa-triangle-exclamation]="view().status === 'error'"
        aria-hidden="true"
      ></i>
      <span data-testid="system-status-chip-text">{{ view().text }}</span>
      @if (compactFocusable() && view().tooltip) {
        <span
          [id]="tooltipId"
          role="tooltip"
          data-testid="system-status-chip-tooltip"
          class="pointer-events-none absolute start-0 top-full z-10 mt-1 w-max max-w-xs rounded border border-border bg-panel px-2 py-1 text-[11px] text-ink opacity-0 shadow group-focus-within:opacity-100 group-hover:opacity-100"
          >{{ view().tooltip }}</span
        >
      }
    </span>
  `,
})
export class SystemStatusChipComponent {
  readonly loading = input<boolean>(false);
  readonly metrics = input<SystemMetricSample | null>(null);
  readonly widthClass = input<TerminalWidthClass>('wide');

  protected readonly tooltipId = 'system-status-chip-tooltip';
  protected readonly view = computed(() => metricsChipState(this.loading(), this.metrics(), this.widthClass()));
  protected readonly compactFocusable = computed(() => this.widthClass() === 'compact' && !!this.view().tooltip);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Enfoca el chip cuando es enfocable (ancho compacto con tooltip). */
  focus(): void {
    this.host.nativeElement.querySelector<HTMLElement>('[data-testid="system-status-chip"]')?.focus();
  }
}
