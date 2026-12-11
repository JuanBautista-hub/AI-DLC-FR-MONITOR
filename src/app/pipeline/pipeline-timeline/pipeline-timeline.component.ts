import { Component, computed, input, output, signal } from '@angular/core';

import type { StageView, ViewStatus } from '../../intents/models/intent-view.models';
import { formatElapsedDuration, type PipelineMetrics } from '../models/pipeline-timing.models';
import { groupStagesByPhase, isStageActive, stageStatusLabel } from '../models/pipeline-view.models';

/**
 * Timeline de etapas con el estado real (US2.1). Presentacional: recibe las
 * etapas y los cinco estados de la vista; etiqueta los estados desconocidos y
 * permite moverse con el teclado (flechas) y seleccionar con Enter.
 */
@Component({
  selector: 'app-pipeline-timeline',
  standalone: true,
  template: `
    <section data-testid="pipeline-timeline" class="flex flex-col gap-3 min-h-0" aria-label="Timeline de etapas">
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

        <section
          data-testid="pipeline-timing-summary"
          class="rounded-xl border border-border bg-panel px-3 py-2 text-[12px]"
          aria-label="Tiempos del pipeline"
        >
          <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span class="font-semibold text-ink">Tiempo transcurrido total</span>
            @if (metrics()?.workflow?.status === 'running' || metrics()?.workflow?.status === 'complete') {
              <span data-testid="pipeline-total-duration" class="text-brand">
                {{ formatDuration(metrics()?.workflow?.elapsedMs ?? null) }}
              </span>
              <span class="text-dim">(incluye esperas)</span>
            } @else {
              <span data-testid="pipeline-total-unavailable" class="text-dim">No disponible</span>
            }
          </div>
          <p data-testid="pipeline-active-time-unavailable" class="mt-1 text-[11px] text-dim">
            Tiempo activo: no disponible con los eventos actuales.
          </p>
          @if (metrics()?.activeFile; as activeFile) {
            <p data-testid="pipeline-current-file" class="mt-2 break-all text-ink">
              Archivo en curso: {{ activeFile.path }}
            </p>
          } @else if (metrics()?.latestFile; as latestFile) {
            <p data-testid="pipeline-last-file" class="mt-2 break-all text-ink">
              Último archivo registrado: {{ latestFile.path }}
              <span class="text-dim">· {{ latestFile.time }}</span>
              @if (latestFile.phase || latestFile.stage || latestFile.unit) {
                <span class="block text-[11px] text-dim">
                  {{ latestFile.phase }}{{ latestFile.stage ? ':' + latestFile.stage : ''
                  }}{{ latestFile.unit ? ' · ' + latestFile.unit : '' }}
                </span>
              }
            </p>
          } @else {
            <p data-testid="pipeline-no-file" class="mt-2 text-dim">No hay un archivo registrado en la actividad.</p>
          }
        </section>

        <div class="phase-list" (keydown)="onKeydown($event)">
          @for (group of groups(); track group.phase) {
            <section data-testid="pipeline-phase" class="phase-card" [class.phase-active]="group.active">
              <button
                type="button"
                class="phase-toggle"
                data-testid="pipeline-phase-toggle"
                [attr.aria-expanded]="isExpanded(group.phase, group.active)"
                (click)="togglePhase(group.phase, group.active)"
              >
                <span class="phase-icon"
                  ><i
                    class="fa-solid"
                    [class.fa-chevron-down]="isExpanded(group.phase, group.active)"
                    [class.fa-chevron-right]="!isExpanded(group.phase, group.active)"
                    aria-hidden="true"
                  ></i
                ></span>
                <span class="phase-title"
                  >{{ group.label }}<small>{{ group.stages.length }} etapas</small></span
                >
                @if (group.active) {
                  <span class="phase-live">En curso</span>
                }
                <span
                  class="phase-progress"
                  [attr.aria-label]="group.done + ' de ' + group.total + ' etapas completadas'"
                  >{{ group.done }}/{{ group.total }}</span
                >
              </button>
              @if (isExpanded(group.phase, group.active)) {
                <ul class="phase-stages" role="list">
                  @for (stage of group.stages; track stage.id) {
                    <li>
                      <button
                        type="button"
                        data-testid="pipeline-stage"
                        class="stage-row"
                        [class.border-brand]="isActive(stage)"
                        [class.bg-brand-soft]="isActive(stage)"
                        [class.opacity-60]="stage.status === 'skipped'"
                        [class.border-border]="!isActive(stage)"
                        [attr.aria-current]="isActive(stage) ? 'step' : null"
                        (click)="select(stage)"
                      >
                        <span class="stage-dot" [attr.data-status]="stage.status" aria-hidden="true"></span>
                        <span class="text-[13px] text-ink truncate">{{ stage.name }}</span>
                        @if (stage.live) {
                          <span class="tag active">En vivo</span>
                        }
                        @if (isActive(stage)) {
                          <span class="tag active">Etapa activa</span>
                        }
                        @if (stage.status === 'unknown') {
                          <span data-testid="pipeline-stage-unknown" class="tag text-yellow border-yellow">
                            Estado desconocido
                          </span>
                        }
                        <span data-testid="pipeline-stage-status" class="ml-auto text-[11px] text-dim">
                          {{ statusLabel(stage.status) }}
                        </span>
                      </button>
                      @let timing = metrics()?.stages?.[stage.id];
                      @if (timing?.status === 'running' || timing?.status === 'complete') {
                        <p data-testid="pipeline-stage-duration" class="pl-3 pt-1 text-[11px] text-dim">
                          Tiempo transcurrido: {{ formatDuration(timing?.elapsedMs ?? null) }}
                          @if (timing?.status === 'running') {
                            <span>(incluye esperas)</span>
                          }
                        </p>
                      } @else if (showUnavailableDuration(stage, timing?.status)) {
                        <p data-testid="pipeline-stage-duration-unavailable" class="pl-3 pt-1 text-[11px] text-dim">
                          Tiempo transcurrido: No disponible (faltan marcas inequívocas)
                        </p>
                      }
                    </li>
                  }
                </ul>
              }
            </section>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .phase-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .phase-card {
        border: 1px solid #e2e8f0;
        border-radius: 0.75rem;
        background: var(--color-panel, #fff);
        overflow: hidden;
      }
      .phase-active {
        border-color: #93c5fd;
      }
      .phase-toggle {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        width: 100%;
        padding: 0.65rem 0.8rem;
        text-align: left;
        cursor: pointer;
      }
      .phase-toggle:hover {
        background: rgba(148, 163, 184, 0.1);
      }
      .phase-toggle:focus-visible,
      .stage-row:focus-visible {
        outline: 2px solid #3b82f6;
        outline-offset: -2px;
      }
      .phase-icon {
        display: grid;
        place-items: center;
        width: 1.8rem;
        height: 1.8rem;
        border-radius: 0.5rem;
        background: rgba(59, 130, 246, 0.1);
        color: #3b82f6;
        font-size: 0.7rem;
      }
      .phase-title {
        flex: 1;
        min-width: 0;
        font-size: 0.82rem;
        font-weight: 650;
      }
      .phase-title small {
        display: block;
        color: #64748b;
        font-size: 0.68rem;
        font-weight: 400;
      }
      .phase-progress,
      .phase-live {
        border-radius: 999px;
        padding: 0.15rem 0.45rem;
        font-size: 0.68rem;
        font-weight: 600;
        background: rgba(148, 163, 184, 0.13);
        color: #64748b;
      }
      .phase-live {
        background: rgba(59, 130, 246, 0.12);
        color: #2563eb;
      }
      .phase-stages {
        padding: 0.2rem 0.65rem 0.65rem;
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
      }
      .stage-row {
        width: 100%;
        text-align: left;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        border: 1px solid transparent;
        border-radius: 0.5rem;
        padding: 0.4rem 0.6rem;
        cursor: pointer;
      }
      .stage-row:hover {
        background: rgba(148, 163, 184, 0.1);
      }
      .stage-dot {
        width: 0.45rem;
        height: 0.45rem;
        border-radius: 50%;
        flex-shrink: 0;
        background: #94a3b8;
      }
      .stage-dot[data-status='completed'] {
        background: #22c55e;
      }
      .stage-dot[data-status='running'],
      .stage-dot[data-status='awaiting'] {
        background: #3b82f6;
      }
      .stage-dot[data-status='revising'],
      .stage-dot[data-status='unknown'] {
        background: #eab308;
      }
    `,
  ],
})
export class PipelineTimelineComponent {
  readonly stages = input<readonly StageView[]>([]);
  readonly status = input<ViewStatus>('idle');
  readonly activeStage = input<string>('');
  readonly metrics = input<PipelineMetrics | null>(null);
  readonly error = input<string | null>(null);

  readonly stageSelected = output<StageView>();
  readonly retry = output<void>();

  private readonly phaseOverrides = signal<Readonly<Record<string, boolean>>>({});

  protected readonly groups = computed(() => groupStagesByPhase(this.stages()));

  protected isExpanded(phase: string, active: boolean): boolean {
    return this.phaseOverrides()[phase] ?? active;
  }

  protected togglePhase(phase: string, active: boolean): void {
    this.phaseOverrides.update((current) => ({ ...current, [phase]: !this.isExpanded(phase, active) }));
  }

  protected statusLabel(status: StageView['status']): string {
    return stageStatusLabel(status);
  }

  protected formatDuration(milliseconds: number | null): string {
    return formatElapsedDuration(milliseconds);
  }

  protected showUnavailableDuration(stage: StageView, timingStatus?: string): boolean {
    if (timingStatus === 'unavailable') return true;
    return (
      timingStatus === 'not-started' &&
      (stage.active || ['running', 'completed', 'awaiting', 'revising'].includes(stage.status))
    );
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
    const buttons = Array.from(container?.querySelectorAll<HTMLButtonElement>('[data-testid="pipeline-stage"]') ?? []);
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
