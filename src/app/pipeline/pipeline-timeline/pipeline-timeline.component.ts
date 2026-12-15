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

        <section data-testid="pipeline-timing-summary" class="timing-summary" aria-label="Tiempos del pipeline">
          <div class="timing-head">
            <span class="timing-icon" aria-hidden="true"><i class="fa-solid fa-stopwatch"></i></span>
            <div class="timing-copy">
              <span class="timing-label">Tiempo transcurrido total</span>
              @if (metrics()?.workflow?.status === 'running' || metrics()?.workflow?.status === 'complete') {
                <span data-testid="pipeline-total-duration" class="timing-value">
                  {{ formatDuration(metrics()?.workflow?.elapsedMs ?? null) }}
                </span>
              } @else {
                <span data-testid="pipeline-total-unavailable" class="timing-value muted">No disponible</span>
              }
            </div>
            @if (metrics()?.workflow?.status === 'running' || metrics()?.workflow?.status === 'complete') {
              <span class="timing-chip">incluye esperas</span>
            }
          </div>
          <p data-testid="pipeline-active-time-unavailable" class="timing-note">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
            Tiempo activo: no disponible con los eventos actuales.
          </p>
          @if (metrics()?.activeFile; as activeFile) {
            <p data-testid="pipeline-current-file" class="timing-file">
              <i class="fa-solid fa-file-arrow-up" aria-hidden="true"></i>
              Archivo en curso: <span class="mono">{{ activeFile.path }}</span>
            </p>
          } @else if (metrics()?.latestFile; as latestFile) {
            <p data-testid="pipeline-last-file" class="timing-file">
              <i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>
              Último archivo registrado: <span class="mono">{{ latestFile.path }}</span>
              <span class="text-dim">· {{ latestFile.time }}</span>
              @if (latestFile.phase || latestFile.stage || latestFile.unit) {
                <span class="timing-file-meta">
                  {{ latestFile.phase }}{{ latestFile.stage ? ':' + latestFile.stage : ''
                  }}{{ latestFile.unit ? ' · ' + latestFile.unit : '' }}
                </span>
              }
            </p>
          } @else {
            <p data-testid="pipeline-no-file" class="timing-note">
              <i class="fa-solid fa-circle-minus" aria-hidden="true"></i>
              No hay un archivo registrado en la actividad.
            </p>
          }
        </section>

        <div class="phase-list flex flex-col gap-[0.55rem]" (keydown)="onKeydown($event)">
          @for (group of groups(); track group.phase) {
            <section
              data-testid="pipeline-phase"
              class="phase-card border rounded-[0.85rem] bg-panel overflow-hidden transition-[border-color,box-shadow] duration-150 ease-[ease] hover:border-[color-mix(in_srgb,var(--color-brand)_24%,var(--color-border))]"
              [class]="
                group.active
                  ? 'border-[color-mix(in_srgb,var(--color-brand)_55%,var(--color-border))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-brand)_16%,transparent),0_12px_26px_-22px_color-mix(in_srgb,var(--color-brand)_80%,transparent)]'
                  : 'border-border'
              "
              [class.phase-active]="group.active"
            >
              <button
                type="button"
                class="phase-toggle flex items-center gap-[0.7rem] w-full px-[0.8rem] py-[0.7rem] text-left cursor-pointer border-0 bg-transparent text-inherit hover:bg-[color-mix(in_srgb,var(--color-panel-2)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2"
                data-testid="pipeline-phase-toggle"
                [attr.aria-expanded]="isExpanded(group.phase, group.active)"
                (click)="togglePhase(group.phase, group.active)"
              >
                <span
                  class="phase-icon grid place-items-center size-[1.9rem] rounded-[0.55rem] bg-brand-soft text-brand text-[0.7rem] shrink-0"
                  ><i
                    class="fa-solid"
                    [class.fa-chevron-down]="isExpanded(group.phase, group.active)"
                    [class.fa-chevron-right]="!isExpanded(group.phase, group.active)"
                    aria-hidden="true"
                  ></i
                ></span>
                <span class="phase-text flex-1 min-w-0 flex flex-col leading-[1.25]">
                  <span class="phase-title text-[0.84rem] font-[650] text-ink">{{ group.label }}</span>
                  <span class="phase-sub text-[0.68rem] font-normal text-dim"
                    >{{ group.stages.length }} etapas · {{ group.done }} completadas</span
                  >
                </span>
                @if (group.active) {
                  <span
                    class="phase-live inline-flex items-center gap-[0.3rem] rounded-full px-2 py-[0.12rem] bg-brand-soft text-brand text-[0.66rem] font-semibold"
                    ><i class="fa-solid fa-circle-notch fa-spin text-[0.55rem]" aria-hidden="true"></i> En curso</span
                  >
                }
                <span
                  class="phase-progress rounded-full px-2 py-[0.1rem] border border-border bg-panel-2 text-dim text-[0.7rem] font-semibold tabular-nums"
                  [attr.aria-label]="group.done + ' de ' + group.total + ' etapas completadas'"
                  >{{ group.done }}/{{ group.total }}</span
                >
              </button>
              @if (isExpanded(group.phase, group.active)) {
                <ul class="phase-stages px-[0.55rem] pt-0 pb-[0.6rem] flex flex-col gap-[0.15rem]" role="list">
                  @for (stage of group.stages; track stage.id) {
                    <li>
                      <button
                        type="button"
                        data-testid="pipeline-stage"
                        class="stage-row w-full text-left flex items-center gap-[0.55rem] border rounded-[0.55rem] px-[0.6rem] py-[0.42rem] cursor-pointer transition-[background-color,border-color] duration-150 ease-[ease] hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2"
                        [class]="
                          isActive(stage)
                            ? 'bg-brand-soft border-[color-mix(in_srgb,var(--color-brand)_32%,transparent)] shadow-[inset_3px_0_0_var(--color-brand)]'
                            : 'bg-transparent border-transparent'
                        "
                        [class.stage-row-active]="isActive(stage)"
                        [class.opacity-50]="stage.status === 'skipped'"
                        [attr.aria-current]="isActive(stage) ? 'step' : null"
                        (click)="select(stage)"
                      >
                        <span
                          class="stage-dot size-2 rounded-full shrink-0 bg-border data-[status=completed]:bg-green data-[status=running]:bg-brand data-[status=awaiting]:bg-brand data-[status=revising]:bg-yellow data-[status=unknown]:bg-yellow data-[status=running]:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
                          [attr.data-status]="stage.status"
                          aria-hidden="true"
                        ></span>
                        <span
                          class="stage-name truncate text-[0.8rem] min-w-0"
                          [class]="isActive(stage) ? 'text-brand font-semibold' : 'text-ink'"
                          >{{ stage.name }}</span
                        >
                        @if (stage.live) {
                          <span
                            class="stage-live inline-flex items-center gap-[0.3rem] px-[0.4rem] py-[0.05rem] rounded-full bg-brand-soft text-brand text-[0.62rem] font-semibold whitespace-nowrap"
                            ><i class="fa-solid fa-tower-broadcast text-[0.55rem]" aria-hidden="true"></i> En vivo</span
                          >
                        }
                        @if (stage.status === 'unknown') {
                          <span data-testid="pipeline-stage-unknown" class="tag text-yellow border-yellow">
                            Estado desconocido
                          </span>
                        }
                        <span
                          data-testid="pipeline-stage-status"
                          class="stage-status ml-auto text-[0.7rem] text-dim whitespace-nowrap"
                        >
                          {{ statusLabel(stage.status) }}
                        </span>
                      </button>
                      @let timing = metrics()?.stages?.[stage.id];
                      @if (timing?.status === 'running' || timing?.status === 'complete') {
                        <p
                          data-testid="pipeline-stage-duration"
                          class="stage-duration pt-[0.15rem] pb-[0.2rem] pl-[1.65rem] text-[0.68rem] text-dim"
                        >
                          Tiempo transcurrido: {{ formatDuration(timing?.elapsedMs ?? null) }}
                          @if (timing?.status === 'running') {
                            <span>(incluye esperas)</span>
                          }
                        </p>
                      } @else if (showUnavailableDuration(stage, timing?.status)) {
                        <p
                          data-testid="pipeline-stage-duration-unavailable"
                          class="stage-duration pt-[0.15rem] pb-[0.2rem] pl-[1.65rem] text-[0.68rem] text-dim"
                        >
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
