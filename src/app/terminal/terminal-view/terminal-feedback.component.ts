import { Component, input, output } from '@angular/core';
import { TERMINAL_COPY, type TerminalProblem } from './terminal-api.models';

/**
 * Franja inline de alertas accionables (role=alert), aviso de espera (role=status)
 * y confirmaciones breves (aria-live=polite). No gestiona foco ajeno.
 */
@Component({
  selector: 'app-terminal-feedback',
  standalone: true,
  template: `
    @if (problem(); as current) {
      <div
        role="alert"
        data-testid="terminal-alert"
        class="flex flex-wrap items-center gap-2 border-b border-border bg-panel px-3 py-2 text-xs text-red"
      >
        <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
        <span data-testid="terminal-alert-message" class="min-w-0 flex-1">{{ current.message }}</span>
        @if (actionLabel(current); as label) {
          <button
            type="button"
            class="btn px-2! text-[11px]!"
            data-testid="terminal-alert-action"
            (click)="emitRetry()"
          >
            {{ label }}
          </button>
        }
      </div>
    }
    @if (slowNotice(); as notice) {
      <p
        role="status"
        aria-live="polite"
        data-testid="terminal-slow-notice"
        class="m-0 flex flex-wrap items-center gap-2 border-b border-border bg-panel px-3 py-2 text-xs text-orange"
      >
        <i class="fa-solid fa-hourglass-half" aria-hidden="true"></i>
        <span class="min-w-0 flex-1">{{ notice }}</span>
        <button type="button" class="btn px-2! text-[11px]!" data-testid="terminal-slow-action" (click)="emitRetry()">
          {{ retryLabel }}
        </button>
      </p>
    }
    @if (toast(); as message) {
      <p
        role="status"
        aria-live="polite"
        data-testid="terminal-toast"
        class="m-0 border-b border-border bg-panel px-3 py-1.5 text-xs text-dim"
      >
        {{ message }}
      </p>
    }
  `,
})
export class TerminalFeedbackComponent {
  readonly problem = input<TerminalProblem | null>(null);
  readonly slowNotice = input<string | null>(null);
  readonly toast = input<string | null>(null);
  readonly retry = output<void>();

  protected readonly retryLabel = TERMINAL_COPY.retry;

  protected actionLabel(problem: TerminalProblem): string | null {
    if (problem.type === 'allowlist') return TERMINAL_COPY.chooseLauncher;
    if (
      problem.type === 'connection' ||
      problem.type === 'session-start' ||
      problem.type === 'state-load' ||
      problem.type === 'metrics-load'
    ) {
      return TERMINAL_COPY.retry;
    }
    return null;
  }

  protected emitRetry(): void {
    this.retry.emit();
  }
}
