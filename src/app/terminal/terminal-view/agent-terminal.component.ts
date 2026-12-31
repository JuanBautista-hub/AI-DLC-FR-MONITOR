import { Component, input, output } from '@angular/core';
import { TerminalWindowComponent } from './terminal-window.component';

/**
 * Aloja la ventana base de la terminal del agente manteniendo el selector
 * `app-agent-terminal` y la integración con TerminalViewComponent.
 */
@Component({
  selector: 'app-agent-terminal',
  standalone: true,
  imports: [TerminalWindowComponent],
  template: `<app-terminal-window [token]="token()" [projectRoot]="projectRoot()" (closeRequested)="closed.emit()" />`,
})
export class AgentTerminalComponent {
  readonly token = input<string>('');
  readonly projectRoot = input<string | null>(null);
  readonly closed = output<void>();
}
