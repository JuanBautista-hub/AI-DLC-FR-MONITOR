import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { TERMINAL_COPY } from './terminal-api.models';

/**
 * Cabecera base de la ventana: título h2 y botón Iniciar, primer foco de la
 * ventana. Las extensiones de U2/U3 añaden el resto de controles.
 */
@Component({
  selector: 'app-agent-terminal-header',
  standalone: true,
  template: `
    <header
      class="agent-terminal-header flex min-w-0 flex-wrap items-center gap-2 border-b border-border bg-panel px-3 py-2 select-none"
      data-testid="agent-terminal-header"
    >
      <h2 id="agent-terminal-heading" class="m-0 flex items-center gap-1.5 text-xs font-semibold">
        <i class="fa-solid fa-robot text-brand" aria-hidden="true"></i>
        {{ title }}
      </h2>
      <button
        #startButton
        type="button"
        class="btn agent-terminal-control is-start ms-auto"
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
    </header>
  `,
})
export class AgentTerminalHeaderComponent {
  readonly loading = input<boolean>(false);
  readonly sessionActive = input<boolean>(false);
  readonly menuOpen = input<boolean>(false);
  readonly startRequested = output<void>();

  protected readonly title = TERMINAL_COPY.title;
  protected readonly startText = TERMINAL_COPY.startButton;
  protected readonly startAriaLabel = TERMINAL_COPY.startAriaLabel;

  private readonly startButton = viewChild<ElementRef<HTMLButtonElement>>('startButton');

  focusStartButton(): void {
    this.startButton()?.nativeElement.focus();
  }

  protected requestStart(): void {
    if (this.loading()) return;
    this.startRequested.emit();
  }
}
