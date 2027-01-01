import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { GatePending } from './terminal-api.models';
import {
  TERMINAL_HEADER_COPY,
  reviewArtifactState,
  type TerminalContextState,
  type TerminalGateState,
} from './terminal-header.models';

/**
 * Botón `[Revisar artefacto]`: deshabilitado enfocable con `aria-disabled`
 * (sin `disabled` nativo) y tooltip por causa; emite el `artifactPath` del Gate
 * seleccionado solo cuando está habilitado.
 */
@Component({
  selector: 'app-review-artifact-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="group relative inline-flex max-w-full" [attr.data-context-state]="contextState()">
      <button
        type="button"
        class="btn inline-flex items-center gap-1 px-2! py-0.5! text-[11px]! aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
        data-testid="review-artifact-button"
        [attr.aria-label]="state().ariaLabel"
        [attr.aria-disabled]="state().enabled ? null : 'true'"
        [attr.aria-describedby]="state().enabled ? null : tooltipId"
        [attr.title]="state().enabled ? null : state().tooltip"
        (click)="activate()"
        (keydown.enter)="activateFromKey($event)"
        (keydown.space)="activateFromKey($event)"
      >
        <i class="fa-solid fa-file-lines" aria-hidden="true"></i>
        {{ label }}
      </button>
      @if (!state().enabled) {
        <span
          [id]="tooltipId"
          role="tooltip"
          data-testid="review-artifact-tooltip"
          class="pointer-events-none absolute start-0 top-full z-10 mt-1 w-max max-w-xs rounded border border-border bg-panel px-2 py-1 text-[11px] text-ink opacity-0 shadow group-focus-within:opacity-100 group-hover:opacity-100"
          >{{ state().tooltip }}</span
        >
      }
    </span>
  `,
})
export class ReviewArtifactButtonComponent {
  readonly gate = input<GatePending | null>(null);
  readonly sessionActive = input<boolean>(false);
  readonly contextState = input<TerminalContextState>('ok');
  readonly gateState = input<TerminalGateState>('ok');
  readonly open = output<string>();

  protected readonly label = TERMINAL_HEADER_COPY.reviewLabel;
  protected readonly tooltipId = 'review-artifact-tooltip';
  protected readonly state = computed(() => reviewArtifactState(this.gate(), this.sessionActive(), this.gateState()));

  protected activate(): void {
    if (!this.state().enabled) return;
    const path = this.gate()?.artifactPath;
    if (path) this.open.emit(path);
  }

  protected activateFromKey(event: Event): void {
    event.preventDefault();
    this.activate();
  }
}
