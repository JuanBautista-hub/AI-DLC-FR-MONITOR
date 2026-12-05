import { Component, computed, input, output } from '@angular/core';

import type { StageView, ViewStatus } from '../../intents/models/intent-view.models';
import {
  groupStagesByPhase,
  isStageActive,
  stageStatusLabel,
} from '../models/pipeline-view.models';

/**
 * Timeline de etapas con el estado real (US2.1). Presentacional: recibe las
 * etapas y los cinco estados de la vista; etiqueta los estados desconocidos y
 * permite moverse con el teclado (flechas) y seleccionar con Enter.
 */
@Component({
  selector: 'app-pipeline-timeline',
  standalone: true,
  template: `
    <section
      data-testid="pipeline-timeline"
      class="flex flex-col gap-3 min-h-0"
      aria-label="Timeline de etapas"
    >
      @if (status() === 'loading' || status() === 'idle') {
        <div data-testid="pipeline-timeline-loading" class="flex items-center gap-2 p-4 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando pipeline…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="pipeline-timeline-error" class="p-4">
          <p class="text-red text-[13px]">{{ error() || 'No se pudo cargar el pipeline.' }}</p>
          <button data-testid="pipeline-timeline-retry" class="btn mt-2" type="button" (click)="retry.emit()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div data-testid="pipeline-timeline-empty" class="rounded-lg border border-border bg-panel-2 p-4 text-dim">
          <p class="font-semibold text-ink">Este intent no tiene etapas registradas.</p>
          <p class="text-[13px]">Todavía no hay avance que mostrar en el pipeline.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="pipeline-partial"
            class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span> Algunas etapas tienen un estado desconocido.</span>
          </div>
        }

        <div class="flex flex-col gap-3" (keydown)="onKeydown($event)">
          @for (group of groups(); track group.phase) {
            <section
              data-testid="pipeline-phase"
              class="rounded-xl border border-border bg-panel p-3"
              [class.border-brand]="group.active"
            >
              <h3 class="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-dim">
                <span>{{ group.label }}</span>
                <span class="ml-auto text-[10px] normal-case tracking-normal">{{ group.done }}/{{ group.total }}</span>
              </h3>
              <ul class="flex flex-col gap-1" role="list">
                @for (stage of group.stages; track stage.id) {
                  <li>
                    <button
                      type="button"
                      data-testid="pipeline-stage"
                      class="w-full text-left flex items-center gap-2 rounded-lg border px-3 py-2 transition-colors"
                      [class.border-brand]="isActive(stage)"
                      [class.bg-brand-soft]="isActive(stage)"
                      [class.opacity-60]="stage.status === 'skipped'"
                      [class.border-border]="!isActive(stage)"
                      [attr.aria-current]="isActive(stage) ? 'step' : null"
                      (click)="select(stage)"
                    >
                      <span class="text-[13px] text-ink truncate">{{ stage.name }}</span>
                      @if (stage.live) {
                        <span class="tag active">En vivo</span>
                      }
                      @if (isActive(stage)) {
                        <span class="tag active">Etapa activa</span>
                      }
                      @if (stage.status === 'unknown') {
                        <span
                          data-testid="pipeline-stage-unknown"
                          class="tag text-yellow border-yellow"
                        >
                          Estado desconocido
                        </span>
                      }
                      <span
                        data-testid="pipeline-stage-status"
                        class="ml-auto text-[11px] text-dim"
                      >
                        {{ statusLabel(stage.status) }}
                      </span>
                    </button>
                  </li>
                }
              </ul>
            </section>
          }
        </div>
      }
    </section>
  `,
})
export class PipelineTimelineComponent {
  readonly stages = input<readonly StageView[]>([]);
  readonly status = input<ViewStatus>('idle');
  readonly activeStage = input<string>('');
  readonly error = input<string | null>(null);

  readonly stageSelected = output<StageView>();
  readonly retry = output<void>();

  protected readonly groups = computed(() => groupStagesByPhase(this.stages()));

  protected statusLabel(status: StageView['status']): string {
    return stageStatusLabel(status);
  }

  protected isActive(stage: StageView): boolean {
    return isStageActive(stage, this.activeStage());
  }

  protected select(stage: StageView): void {
    this.stageSelected.emit(stage);
  }

  /** Flechas/Home/End mueven el foco entre las etapas; Enter lo activa nativamente. */
  protected onKeydown(event: KeyboardEvent): void {
    const container = event.currentTarget as HTMLElement | null;
    const buttons = Array.from(
      container?.querySelectorAll<HTMLButtonElement>('[data-testid="pipeline-stage"]') ?? [],
    );
    if (buttons.length === 0) return;

    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = current;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(buttons.length - 1, current + 1);
        break;
      case 'ArrowUp':
        next = Math.max(0, current - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = buttons.length - 1;
        break;
      default:
        return;
    }

    if (next !== current) {
      event.preventDefault();
      buttons[next].focus();
    }
  }
}
