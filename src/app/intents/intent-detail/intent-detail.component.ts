import { Component, inject } from '@angular/core';

import { type StageStatus } from '../models/intent-view.models';
import { ViewerStateService } from '../services/viewer-state.service';

const STATUS_LABELS: Readonly<Record<StageStatus, string>> = {
  pending: 'Pendiente',
  running: 'En curso',
  completed: 'Completada',
  skipped: 'Omitida',
  declared: 'Declarada',
  awaiting: 'En espera',
  revising: 'Revisando',
  unknown: 'Desconocida',
};

/**
 * Detalle de un intent: progreso por etapa y etapa activa real (audit gana
 * sobre `aidlc-state.md`). Cubre los estados vacío, carga, éxito, error y parcial.
 */
@Component({
  selector: 'app-intent-detail',
  standalone: true,
  template: `
    @switch (state.detailStatus()) {
      @case ('loading') {
        <div data-testid="detail-loading" class="flex items-center gap-2 p-6 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando detalle del intent…</span>
        </div>
      }
      @case ('error') {
        <div data-testid="detail-error" class="p-6">
          <p class="text-red text-[13px]">{{ state.detailError() || 'No se pudo cargar el intent.' }}</p>
          <button data-testid="detail-retry" class="btn mt-2" type="button" (click)="state.refresh()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      }
      @default {
        @if (state.selected(); as detail) {
          <article data-testid="intent-detail" class="flex flex-col gap-4 p-6 min-h-0">
            <header class="flex flex-col gap-1">
              <h2 data-testid="detail-title" class="text-lg font-semibold text-ink">{{ detail.title }}</h2>
              <div class="text-[11px] text-dim mono truncate">{{ detail.id }}</div>
              @if (detail.current) {
                <div data-testid="detail-current" class="text-[12px] text-yellow">
                  Etapa actual: <span class="mono">{{ detail.current }}</span>
                </div>
              }
              <div class="flex items-center gap-2 mt-1">
                <div class="flex-1 h-1.5 rounded bg-panel-2 overflow-hidden">
                  <div class="h-full bg-brand" [style.width.%]="detail.progress.percent"></div>
                </div>
                <span data-testid="detail-progress" class="text-[11px] text-dim">
                  {{ detail.progress.percent }}%
                </span>
              </div>
            </header>

            @if (detail.mismatch) {
              <div
                data-testid="detail-mismatch"
                class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
              >
                <i class="fa-solid fa-triangle-exclamation"></i>
                <span> El audit está por delante del estado declarado; se muestra la etapa real.</span>
              </div>
            }

            @if (state.detailStatus() === 'partial') {
              <div
                data-testid="detail-partial"
                class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
              >
                <i class="fa-solid fa-circle-half-stroke"></i>
                <span> Algunas etapas no se pudieron interpretar.</span>
              </div>
            }

            @if (detail.stages.length === 0) {
              <div data-testid="detail-empty" class="rounded-lg border border-border bg-panel-2 p-4 text-dim">
                <p class="font-semibold text-ink">Este intent no tiene etapas registradas.</p>
                <p class="text-[13px]">Todavía no hay progreso que mostrar.</p>
              </div>
            } @else {
              @for (phase of detail.phases; track phase.phase) {
                <section data-testid="phase-item" class="flex flex-col gap-2">
                  <h3 class="text-[12px] font-semibold uppercase tracking-wide text-dim">{{ phase.phase }}</h3>
                  <ul class="flex flex-col gap-1">
                    @for (stage of phase.stages; track stage.id) {
                      <li
                        data-testid="stage-item"
                        class="flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-2"
                        [class.border-brand]="stage.active"
                        [class.bg-brand-soft]="stage.active"
                        [attr.aria-current]="stage.active ? 'step' : null"
                      >
                        <span class="text-[13px] text-ink truncate">{{ stage.name }}</span>
                        @if (stage.live) {
                          <span class="tag active">En vivo</span>
                        }
                        @if (stage.active) {
                          <span data-testid="stage-active" class="tag active">Etapa activa</span>
                        }
                        <span data-testid="stage-status" class="ml-auto text-[11px] text-dim">
                          {{ statusLabel(stage.status) }}
                        </span>
                      </li>
                    } @empty {
                      <li class="text-[12px] text-dim">Sin etapas en esta fase.</li>
                    }
                  </ul>
                </section>
              }
            }
          </article>
        } @else {
          <div data-testid="detail-idle" class="p-6 text-dim">
            <i class="fa-solid fa-hand-pointer"></i>
            <span> Selecciona un intent para ver su progreso por etapa.</span>
          </div>
        }
      }
    }
  `,
})
export class IntentDetailComponent {
  protected readonly state = inject(ViewerStateService);

  protected statusLabel(status: StageStatus): string {
    return STATUS_LABELS[status];
  }
}
