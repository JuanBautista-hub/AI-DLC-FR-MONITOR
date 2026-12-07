import { Component, input, output } from '@angular/core';

import type { ViewStatus } from '../../intents/models/intent-view.models';
import type { ApprovalView } from '../models/approval-view.models';

const DECISION_LABELS: Readonly<Record<string, string>> = {
  approved: 'Aprobada',
  rejected: 'Rechazada',
};

/**
 * Historial de decisiones (US3.2). Presentacional: recibe el tramo de
 * decisiones, su estado y el total, y muestra la decisión (aprobada/rechazada)
 * con su fecha. Cada fila declara además el trabajo (intent) del que viene,
 * para que las decisiones de trabajos distintos se distingan (el historial
 * abarca todo el espacio de trabajo). Cuando el tramo cargado no cubre el
 * total, avisa de que el historial es parcial y ofrece cargar el resto
 * (NFR4.2).
 */
@Component({
  selector: 'app-approval-history',
  standalone: true,
  template: `
    <section
      data-testid="approval-history"
      class="flex flex-col gap-3 min-h-0"
      aria-label="Historial de decisiones"
      aria-live="polite"
    >
      @if (status() === 'loading' || status() === 'idle') {
        <div data-testid="approval-history-loading" class="flex items-center gap-2 p-4 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando historial…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="approval-history-error" class="p-4">
          <p class="text-red text-[13px]">{{ error() || 'No se pudo cargar el historial de decisiones.' }}</p>
          <p class="text-[12px] text-dim mt-1">Las aprobaciones pendientes siguen disponibles.</p>
        </div>
      } @else if (status() === 'empty') {
        <div data-testid="approval-history-empty" class="rounded-lg border border-border bg-panel-2 p-4 text-dim">
          <p class="font-semibold text-ink">No hay decisiones registradas.</p>
          <p class="text-[13px]">Todavía no se ha resuelto ninguna aprobación.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="approval-history-partial"
            class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span> Mostrando {{ decisions().length }} de {{ total() }} decisiones.</span>
          </div>
        }

        @if (error()) {
          <p data-testid="approval-history-inline-error" class="text-red text-[12px]">{{ error() }}</p>
        }

        <ul class="flex flex-col gap-2" role="list">
          @for (decision of decisions(); track decision.id) {
            <li data-testid="approval-history-item" class="rounded-lg border border-border bg-panel p-3">
              <div class="flex flex-wrap items-center gap-2">
                <span data-testid="approval-history-title" class="text-[13px] font-semibold text-ink break-words">
                  {{ decision.title }}
                </span>
                <span
                  data-testid="approval-history-decision"
                  class="tag"
                  [class.complete]="decision.decision === 'approved'"
                  [class.in-flight]="decision.decision === 'rejected'"
                >
                  {{ decisionLabel(decision.decision) }}
                </span>
              </div>
              @if (decision.intent) {
                <div class="mt-1 text-[11px] text-dim">
                  <span data-testid="approval-history-intent" class="mono">{{ decision.intent }}</span>
                </div>
              }
              <div class="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-dim">
                <span data-testid="approval-history-date" class="mono">{{ dateLabel(decision.date) }}</span>
                @if (decision.stage) {
                  <span data-testid="approval-history-stage" class="tag">{{ decision.stage }}</span>
                }
              </div>
            </li>
          } @empty {
            <li class="p-2 text-[12px] text-dim">Sin decisiones.</li>
          }
        </ul>

        @if (hasMore()) {
          <button data-testid="approval-history-more" class="btn self-start" type="button" (click)="loadMore.emit()">
            <i class="fa-solid fa-ellipsis"></i>
            <span>Ver más</span>
          </button>
        }
      }
    </section>
  `,
})
export class ApprovalHistoryComponent {
  readonly decisions = input<readonly ApprovalView[]>([]);
  readonly status = input<ViewStatus>('idle');
  readonly error = input<string | null>(null);
  readonly total = input(0);
  readonly hasMore = input(false);

  readonly loadMore = output<void>();

  /** Etiqueta en español de la decisión registrada. */
  protected decisionLabel(decision: string): string {
    return DECISION_LABELS[decision] ?? 'Sin decisión';
  }

  /** Fecha legible (`dd/mm/aaaa hh:mm`); si no la reconoce, la devuelve tal cual. */
  protected dateLabel(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(value || ''));
    if (!match) return value;
    return `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}`;
  }
}
