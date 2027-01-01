import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { GatePending } from './terminal-api.models';
import {
  buildGateChipLabel,
  effectiveGateId,
  gateGroupState,
  gateTooltip,
  type TerminalContextState,
  type TerminalGateState,
} from './terminal-header.models';

/**
 * Grupo de chips de Gates pendientes con selección única. El nombre accesible
 * de cada chip es su texto visible `Gate: {stage}` (contrato C6); el tooltip
 * `Gate pendiente: {stage}` se expone como `title`.
 */
@Component({
  selector: 'app-gate-chip-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex min-w-0 flex-wrap items-center gap-1.5"
      data-testid="gate-chip-group"
      [attr.data-context-state]="contextState()"
    >
      @switch (groupState().kind) {
        @case ('none') {
          <span
            class="rounded-full border border-border bg-panel-2 px-2 py-0.5 text-[11px] text-dim"
            data-testid="gate-none"
            [attr.aria-label]="groupState().ariaLabel"
          >
            {{ groupState().label }}
          </span>
        }
        @case ('manual') {
          <span
            class="inline-flex items-center gap-1 rounded-full border border-orange bg-orange-soft px-2 py-0.5 text-[11px] text-orange"
            data-testid="gate-manual"
            [attr.aria-label]="groupState().ariaLabel"
          >
            <i class="fa-solid fa-hand" aria-hidden="true"></i>
            {{ groupState().label }}
          </span>
        }
        @case ('error') {
          <span
            class="inline-flex items-center gap-1 rounded-full border border-red bg-red-soft px-2 py-0.5 text-[11px] text-red"
            data-testid="gate-error"
            [attr.aria-label]="groupState().ariaLabel"
          >
            <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
            {{ groupState().label }}
          </span>
        }
        @case ('chips') {
          @for (gate of gates(); track gate.id) {
            <button
              type="button"
              class="btn inline-flex items-center gap-1 border px-2! py-0.5! text-[11px]!"
              [class.border-brand]="gate.id === effectiveId()"
              [class.border-2]="gate.id === effectiveId()"
              [class.border-border]="gate.id !== effectiveId()"
              data-testid="gate-chip"
              [attr.data-gate-id]="gate.id"
              [attr.aria-pressed]="gate.id === effectiveId() ? 'true' : 'false'"
              [attr.title]="tooltipFor(gate)"
              (click)="choose(gate.id)"
              (keydown.enter)="chooseFromKey($event, gate.id)"
              (keydown.space)="chooseFromKey($event, gate.id)"
            >
              @if (gate.id === effectiveId()) {
                <i class="fa-solid fa-check" aria-hidden="true"></i>
              }
              {{ chipLabel(gate) }}
            </button>
          }
        }
      }
    </div>
  `,
})
export class GateChipGroupComponent {
  readonly gates = input<readonly GatePending[]>([]);
  readonly sessionActive = input<boolean>(false);
  readonly contextState = input<TerminalContextState>('ok');
  readonly gateState = input<TerminalGateState>('ok');
  readonly manualMode = input<boolean>(false);
  readonly selectedGateId = input<string | null>(null);
  readonly select = output<string>();

  protected readonly groupState = computed(() =>
    gateGroupState(this.gates(), this.sessionActive(), this.gateState(), this.manualMode()),
  );
  protected readonly effectiveId = computed(() =>
    effectiveGateId(this.gates(), this.sessionActive(), this.gateState(), this.selectedGateId()),
  );

  protected chipLabel(gate: GatePending): string {
    return buildGateChipLabel(gate.stage);
  }

  protected tooltipFor(gate: GatePending): string {
    return gateTooltip(gate.stage);
  }

  protected choose(id: string): void {
    if (!this.sessionActive() || this.gateState() !== 'ok') return;
    if (!this.gates().some((gate) => gate.id === id)) return;
    this.select.emit(id);
  }

  protected chooseFromKey(event: Event, id: string): void {
    event.preventDefault();
    this.choose(id);
  }
}
