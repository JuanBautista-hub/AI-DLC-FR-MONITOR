import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { TerminalGateState, TerminalNoticeMode } from './terminal-header.models';

/**
 * Barra de aviso no interactiva (`role="status"` + `aria-live="polite"`).
 * Recibe el texto ya compuesto por `TerminalWindow` y los campos de estado del
 * contrato C4; nunca contiene los botones de respuesta.
 */
@Component({
  selector: 'app-waiting-notice-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible() && text().trim() !== '') {
      <p
        role="status"
        aria-live="polite"
        data-testid="waiting-notice"
        class="m-0 flex flex-wrap items-center gap-2 border-b border-border bg-panel px-3 py-2 text-xs"
        [class.text-red]="error()"
        [class.text-orange]="!error() && (mode() === 'manual' || manualMode())"
        [class.text-dim]="!error() && mode() === 'normal' && !manualMode()"
        [attr.data-error]="error() ? 'true' : 'false'"
        [attr.data-mode]="mode()"
        [attr.data-manual-mode]="manualMode() ? 'true' : 'false'"
        [attr.data-gate-count]="gateCount()"
        [attr.data-gate-state]="gateState()"
      >
        <i
          class="fa-solid"
          [class.fa-triangle-exclamation]="error()"
          [class.fa-hand]="!error() && (mode() === 'manual' || manualMode())"
          [class.fa-hourglass-half]="!error() && mode() === 'normal' && !manualMode()"
          aria-hidden="true"
        ></i>
        <span class="min-w-0 flex-1">{{ text() }}</span>
      </p>
    }
  `,
})
export class WaitingNoticeBarComponent {
  readonly visible = input<boolean>(false);
  readonly text = input<string>('');
  readonly error = input<boolean>(false);
  readonly mode = input<TerminalNoticeMode>('normal');
  readonly gateCount = input<number>(0);
  readonly gateState = input<TerminalGateState>('ok');
  readonly manualMode = input<boolean>(false);
}
