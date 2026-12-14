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
                <span class="phase-text">
                  <span class="phase-title">{{ group.label }}</span>
                  <span class="phase-sub">{{ group.stages.length }} etapas · {{ group.done }} completadas</span>
                </span>
                @if (group.active) {
                  <span class="phase-live"
                    ><i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> En curso</span
                  >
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
                        [class.stage-row-active]="isActive(stage)"
                        [class.opacity-50]="stage.status === 'skipped'"
                        [attr.aria-current]="isActive(stage) ? 'step' : null"
                        (click)="select(stage)"
                      >
                        <span class="stage-dot" [attr.data-status]="stage.status" aria-hidden="true"></span>
                        <span class="stage-name truncate">{{ stage.name }}</span>
                        @if (stage.live) {
                          <span class="stage-live"
                            ><i class="fa-solid fa-tower-broadcast" aria-hidden="true"></i> En vivo</span
                          >
                        }
                        @if (stage.status === 'unknown') {
                          <span data-testid="pipeline-stage-unknown" class="tag text-yellow border-yellow">
                            Estado desconocido
                          </span>
                        }
                        <span data-testid="pipeline-stage-status" class="stage-status">
                          {{ statusLabel(stage.status) }}
                        </span>
                      </button>
                      @let timing = metrics()?.stages?.[stage.id];
                      @if (timing?.status === 'running' || timing?.status === 'complete') {
                        <p data-testid="pipeline-stage-duration" class="stage-duration">
                          Tiempo transcurrido: {{ formatDuration(timing?.elapsedMs ?? null) }}
                          @if (timing?.status === 'running') {
                            <span>(incluye esperas)</span>
                          }
                        </p>
                      } @else if (showUnavailableDuration(stage, timing?.status)) {
                        <p data-testid="pipeline-stage-duration-unavailable" class="stage-duration">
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
        gap: 0.55rem;
      }
      .phase-card {
        border: 1px solid var(--color-border);
        border-radius: 0.85rem;
        background: var(--color-panel);
        overflow: hidden;
        transition:
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .phase-card:hover {
        border-color: color-mix(in srgb, var(--color-brand) 24%, var(--color-border));
      }
      .phase-active {
        border-color: color-mix(in srgb, var(--color-brand) 55%, var(--color-border));
        box-shadow:
          0 0 0 1px color-mix(in srgb, var(--color-brand) 16%, transparent),
          0 12px 26px -22px color-mix(in srgb, var(--color-brand) 80%, transparent);
      }
      .phase-toggle {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        width: 100%;
        padding: 0.7rem 0.8rem;
        text-align: left;
        cursor: pointer;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
      }
      .phase-toggle:hover {
        background: color-mix(in srgb, var(--color-panel-2) 70%, transparent);
      }
      .phase-toggle:focus-visible,
      .stage-row:focus-visible {
        outline: 2px solid var(--color-brand);
        outline-offset: -2px;
      }
      .phase-icon {
        display: grid;
        place-items: center;
        width: 1.9rem;
        height: 1.9rem;
        border-radius: 0.55rem;
        background: var(--color-brand-soft);
        color: var(--color-brand);
        font-size: 0.7rem;
        flex-shrink: 0;
      }
      .phase-text {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }
      .phase-title {
        font-size: 0.84rem;
        font-weight: 650;
        color: var(--color-ink);
      }
      .phase-sub {
        font-size: 0.68rem;
        font-weight: 400;
        color: var(--color-dim);
      }
      .phase-progress {
        border-radius: 999px;
        padding: 0.1rem 0.5rem;
        border: 1px solid var(--color-border);
        background: var(--color-panel-2);
        color: var(--color-dim);
        font-size: 0.7rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .phase-live {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        border-radius: 999px;
        padding: 0.12rem 0.5rem;
        background: var(--color-brand-soft);
        color: var(--color-brand);
        font-size: 0.66rem;
        font-weight: 600;
      }
      .phase-live i {
        font-size: 0.55rem;
      }
      .phase-stages {
        padding: 0 0.55rem 0.6rem;
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
      }
      .stage-row {
        width: 100%;
        text-align: left;
        display: flex;
        align-items: center;
        gap: 0.55rem;
        border: 1px solid transparent;
        border-radius: 0.55rem;
        padding: 0.42rem 0.6rem;
        cursor: pointer;
        background: transparent;
        color: inherit;
        font: inherit;
        transition:
          background-color 0.15s ease,
          border-color 0.15s ease;
      }
      .stage-row:hover {
        background: var(--color-panel-2);
      }
      .stage-row-active {
        background: var(--color-brand-soft);
        border-color: color-mix(in srgb, var(--color-brand) 32%, transparent);
        box-shadow: inset 3px 0 0 var(--color-brand);
      }
      .stage-name {
        font-size: 0.8rem;
        color: var(--color-ink);
        min-width: 0;
      }
      .stage-row-active .stage-name {
        color: var(--color-brand);
        font-weight: 600;
      }
      .stage-status {
        margin-left: auto;
        font-size: 0.7rem;
        color: var(--color-dim);
        white-space: nowrap;
      }
      .stage-live {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.05rem 0.4rem;
        border-radius: 999px;
        background: var(--color-brand-soft);
        color: var(--color-brand);
        font-size: 0.62rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .stage-live i {
        font-size: 0.55rem;
      }
      .stage-dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        flex-shrink: 0;
        background: var(--color-border);
      }
      .stage-dot[data-status='completed'] {
        background: var(--color-green);
      }
      .stage-dot[data-status='running'],
      .stage-dot[data-status='awaiting'] {
        background: var(--color-brand);
      }
      .stage-dot[data-status='running'] {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-brand) 18%, transparent);
      }
      .stage-dot[data-status='revising'],
      .stage-dot[data-status='unknown'] {
        background: var(--color-yellow);
      }
      .stage-duration {
        padding: 0.15rem 0 0.2rem 1.65rem;
        font-size: 0.68rem;
        color: var(--color-dim);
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
