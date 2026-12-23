import { Component, computed, input, output, signal } from '@angular/core';

import type { StageView, ViewStatus } from '../../intents/models/intent-view.models';
import { formatElapsedDuration, type PipelineMetrics } from '../models/pipeline-timing.models';
import { groupStagesByPhase, isStageActive, stageStatusLabel, type PhaseGroup } from '../models/pipeline-view.models';

type PipelineViewMode = 'board' | 'list';

/**
 * Pipeline de etapas con el estado real (US2.1). Presentacional: recibe las
 * etapas y los cinco estados de la vista; el modo Tablero (Kanban por fase) es
 * el principal y el modo Lista conserva la timeline plegable como alternativa.
 */
@Component({
  selector: 'app-pipeline-timeline',
  standalone: true,
  template: `
    <section
      data-testid="pipeline-timeline"
      class="flex min-h-0 flex-col gap-3"
      aria-label="Pipeline de etapas"
      (keydown)="onKeydown($event)"
    >
      @if (status() === 'loading' || status() === 'idle') {
        <div
          data-testid="pipeline-timeline-loading"
          class="flex items-center gap-2.5 rounded-xl border border-border bg-panel p-4 text-[13px] text-dim"
        >
          <i class="fa-solid fa-circle-notch fa-spin text-brand" aria-hidden="true"></i>
          <span>Cargando pipeline…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="pipeline-timeline-error" class="rounded-xl border border-red/40 bg-red-soft p-4">
          <p class="m-0 flex items-start gap-2 text-[13px] text-red">
            <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
            <span>{{ error() || 'No se pudo cargar el pipeline.' }}</span>
          </p>
          <button data-testid="pipeline-timeline-retry" class="btn mt-3" type="button" (click)="retry.emit()">
            <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div
          data-testid="pipeline-timeline-empty"
          class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-panel-2 p-5 text-center text-dim"
        >
          <i class="fa-solid fa-list-check text-2xl opacity-45" aria-hidden="true"></i>
          <p class="m-0 text-[13px] font-semibold text-ink">Este intent no tiene etapas registradas.</p>
          <p class="m-0 text-[12px]">Todavía no hay avance que mostrar en el pipeline.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="pipeline-partial"
            class="flex items-start gap-2 rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke mt-0.5 shrink-0" aria-hidden="true"></i>
            <span>Algunas etapas tienen un estado desconocido.</span>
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
        </section>

        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div class="min-w-0">
            <h3 class="m-0 text-[0.9rem] font-semibold text-ink">Pipeline del intent</h3>
            <p class="m-0 mt-0.5 text-[0.7rem] text-dim">
              {{ viewMode() === 'board' ? 'Tablero Kanban por fase' : 'Lista de etapas por fase' }}
            </p>
          </div>
          <span class="ml-auto hidden items-center gap-3 text-[0.66rem] text-dim sm:inline-flex" aria-hidden="true">
            <span class="inline-flex items-center gap-1"
              ><i class="fa-solid fa-circle text-[0.4rem] text-green"></i> Completada</span
            >
            <span class="inline-flex items-center gap-1"
              ><i class="fa-solid fa-circle text-[0.4rem] text-brand"></i> En curso</span
            >
            <span class="inline-flex items-center gap-1"
              ><i class="fa-regular fa-circle text-[0.45rem] text-dim"></i> Pendiente</span
            >
          </span>
          <div
            class="inline-flex shrink-0 items-center gap-0.5 rounded-[0.6rem] border border-border bg-panel p-0.5"
            role="group"
            aria-label="Vista del pipeline"
          >
            <button
              type="button"
              data-testid="pipeline-view-board"
              class="inline-flex cursor-pointer items-center gap-1 rounded-[0.45rem] border-0 px-2.5 py-1 text-[0.7rem] font-semibold transition-colors"
              [class.bg-brand-soft]="viewMode() === 'board'"
              [class.text-brand]="viewMode() === 'board'"
              [class.bg-transparent]="viewMode() !== 'board'"
              [class.text-dim]="viewMode() !== 'board'"
              [attr.aria-pressed]="viewMode() === 'board'"
              (click)="setViewMode('board')"
            >
              <i class="fa-solid fa-table-columns text-[0.62rem]" aria-hidden="true"></i>
              Tablero
            </button>
            <button
              type="button"
              data-testid="pipeline-view-list"
              class="inline-flex cursor-pointer items-center gap-1 rounded-[0.45rem] border-0 px-2.5 py-1 text-[0.7rem] font-semibold transition-colors"
              [class.bg-brand-soft]="viewMode() === 'list'"
              [class.text-brand]="viewMode() === 'list'"
              [class.bg-transparent]="viewMode() !== 'list'"
              [class.text-dim]="viewMode() !== 'list'"
              [attr.aria-pressed]="viewMode() === 'list'"
              (click)="setViewMode('list')"
            >
              <i class="fa-solid fa-list text-[0.62rem]" aria-hidden="true"></i>
              Lista
            </button>
          </div>
        </div>

        @if (viewMode() === 'board') {
          <div
            data-testid="pipeline-board"
            class="pipeline-board grid auto-cols-[minmax(11.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-1"
          >
            @for (group of groups(); track group.phase) {
              <section
                data-testid="pipeline-phase"
                class="phase-column flex min-w-0 snap-start flex-col gap-2 rounded-[0.85rem] border p-2.5"
                [class.phase-column-active]="group.active"
                [class.phase-active]="group.active"
                [attr.data-phase]="group.phase"
                [attr.aria-label]="group.label"
              >
                <div class="flex items-start gap-2">
                  <span
                    class="grid size-7 shrink-0 place-items-center rounded-lg bg-panel text-[0.72rem] text-dim"
                    [class.text-brand]="group.active"
                    [class.bg-brand-soft]="group.active"
                    aria-hidden="true"
                  >
                    <i [class]="'fa-solid ' + phaseIcon(group.phase)"></i>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[0.8rem] font-semibold text-ink">{{ group.label }}</span>
                    <span class="block text-[0.66rem] text-dim"> {{ group.done }}/{{ group.total }} completadas </span>
                  </span>
                  <span
                    class="inline-flex shrink-0 items-center rounded-full border border-border bg-panel px-1.5 py-[0.08rem] text-[0.64rem] font-semibold tabular-nums text-dim"
                    [attr.aria-label]="group.done + ' de ' + group.total + ' etapas completadas'"
                  >
                    {{ group.done }}/{{ group.total }}
                  </span>
                </div>

                <div class="flex min-w-0 flex-col gap-1.5">
                  @for (stage of boardStages(group); track stage.id) {
                    <button
                      type="button"
                      data-testid="pipeline-stage"
                      class="stage-card flex w-full cursor-pointer flex-col gap-1 rounded-[0.55rem] border px-2.5 py-2 text-left transition-[background-color,border-color,box-shadow] duration-150 ease-[ease]"
                      [class.stage-card-active]="isActive(stage)"
                      [class.phase-card-active]="isActive(stage)"
                      [attr.aria-current]="isActive(stage) ? 'step' : null"
                      [attr.aria-label]="stage.name + ' · ' + statusLabel(stage.status)"
                      (click)="select(stage)"
                    >
                      <span class="flex min-w-0 items-center gap-2">
                        <span
                          class="stage-dot grid size-6 shrink-0 place-items-center rounded-lg text-[0.62rem]"
                          [attr.data-status]="stage.status"
                          aria-hidden="true"
                        >
                          <i
                            [class]="
                              'fa-solid ' + statusIcon(stage.status) + (stage.status === 'running' ? ' fa-spin' : '')
                            "
                          ></i>
                        </span>
                        <span
                          class="min-w-0 flex-1 truncate text-[0.76rem] font-medium"
                          [class.text-brand]="isActive(stage)"
                          [class.font-semibold]="isActive(stage)"
                          >{{ stage.name }}</span
                        >
                        @if (stage.live) {
                          <span
                            class="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-1.5 py-[0.06rem] text-[0.58rem] font-semibold text-brand"
                          >
                            <i class="fa-solid fa-tower-broadcast text-[0.5rem]" aria-hidden="true"></i>
                            En vivo
                          </span>
                        }
                      </span>

                      <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 pl-8 text-[0.64rem] text-dim">
                        <span data-testid="pipeline-stage-status" [class]="statusTextClass(stage.status)">{{
                          statusLabel(stage.status)
                        }}</span>
                        @if (stage.status === 'unknown') {
                          <span data-testid="pipeline-stage-unknown" class="font-medium text-yellow">Desconocida</span>
                        }
                        @let timing = metrics()?.stages?.[stage.id];
                        @if (timing?.status === 'running' || timing?.status === 'complete') {
                          <span data-testid="pipeline-stage-duration" class="inline-flex items-center gap-1">
                            <i class="fa-regular fa-clock" aria-hidden="true"></i>
                            {{ formatDuration(timing?.elapsedMs ?? null) }}
                          </span>
                        } @else if (showUnavailableDuration(stage, timing?.status)) {
                          <span
                            data-testid="pipeline-stage-duration-unavailable"
                            class="inline-flex items-center gap-1"
                          >
                            <i class="fa-regular fa-clock" aria-hidden="true"></i>
                            No disponible
                          </span>
                        }
                      </span>

                      @if (isActive(stage) && activeContext()) {
                        <span class="pl-8 text-[0.62rem] font-medium text-brand">{{ activeContext() }}</span>
                      }
                    </button>
                  } @empty {
                    <div
                      class="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border bg-panel/65 p-3 text-center text-dim"
                    >
                      <i class="fa-solid fa-circle-slash text-sm opacity-50" aria-hidden="true"></i>
                      <p class="m-0 text-[0.7rem] font-semibold text-ink">Fase omitida</p>
                      <p class="m-0 text-[0.64rem]">
                        {{ group.stages.length }} {{ group.stages.length === 1 ? 'etapa fuera' : 'etapas fuera' }} del
                        alcance de este intent.
                      </p>
                    </div>
                  }

                  @if (skippedCount(group) > 0 && boardStages(group).length > 0) {
                    <p class="m-0 flex items-center gap-1.5 px-1 pt-0.5 text-[0.64rem] text-dim">
                      <i class="fa-solid fa-ban text-[0.58rem] opacity-70" aria-hidden="true"></i>
                      {{ skippedCount(group) }}
                      {{ skippedCount(group) === 1 ? 'etapa omitida' : 'etapas omitidas' }} en este scope
                    </p>
                  }
                </div>
              </section>
            }
          </div>
        } @else {
          <div class="phase-list flex flex-col gap-[0.55rem]">
            @for (group of groups(); track group.phase) {
              <section
                data-testid="pipeline-phase"
                class="phase-card overflow-hidden rounded-[0.85rem] border border-border bg-panel transition-[border-color,box-shadow] duration-150 ease-[ease] hover:border-[color-mix(in_srgb,var(--color-brand)_24%,var(--color-border))]"
                [class]="
                  group.active
                    ? 'border-[color-mix(in_srgb,var(--color-brand)_55%,var(--color-border))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-brand)_16%,transparent),0_12px_26px_-22px_color-mix(in_srgb,var(--color-brand)_80%,transparent)]'
                    : 'border-border'
                "
                [class.phase-active]="group.active"
              >
                <button
                  type="button"
                  class="phase-toggle flex w-full cursor-pointer items-center gap-[0.7rem] border-0 bg-transparent px-[0.8rem] py-[0.7rem] text-left text-inherit hover:bg-[color-mix(in_srgb,var(--color-panel-2)_70%,transparent)] focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand"
                  data-testid="pipeline-phase-toggle"
                  [attr.aria-expanded]="isExpanded(group.phase, group.active)"
                  (click)="togglePhase(group.phase, group.active)"
                >
                  <span
                    class="phase-icon grid size-[2rem] shrink-0 place-items-center rounded-[0.55rem] bg-brand-soft text-[0.78rem] text-brand"
                    aria-hidden="true"
                  >
                    <i [class]="'fa-solid ' + phaseIcon(group.phase)"></i>
                  </span>
                  <span class="phase-text flex min-w-0 flex-1 flex-col leading-[1.25]">
                    <span class="phase-title text-[0.84rem] font-[650] text-ink">{{ group.label }}</span>
                    <span class="phase-sub text-[0.68rem] font-normal text-dim"
                      >{{ group.stages.length }} etapas · {{ group.done }} completadas</span
                    >
                  </span>
                  @if (group.active) {
                    <span
                      class="phase-live inline-flex items-center gap-[0.3rem] rounded-full bg-brand-soft px-2 py-[0.12rem] text-[0.66rem] font-semibold text-brand"
                      ><i class="fa-solid fa-circle-notch fa-spin text-[0.55rem]" aria-hidden="true"></i> En curso</span
                    >
                  }
                  <span
                    class="phase-progress rounded-full border border-border bg-panel-2 px-2 py-[0.1rem] text-[0.7rem] font-semibold tabular-nums text-dim"
                    [attr.aria-label]="group.done + ' de ' + group.total + ' etapas completadas'"
                    >{{ group.done }}/{{ group.total }}</span
                  >
                  <i
                    class="fa-solid shrink-0 text-[0.65rem] text-dim"
                    [class.fa-chevron-down]="isExpanded(group.phase, group.active)"
                    [class.fa-chevron-right]="!isExpanded(group.phase, group.active)"
                    aria-hidden="true"
                  ></i>
                </button>
                @if (isExpanded(group.phase, group.active)) {
                  <ul class="phase-stages flex flex-col gap-[0.15rem] px-[0.55rem] pb-[0.6rem] pt-0" role="list">
                    @for (stage of group.stages; track stage.id) {
                      <li>
                        <button
                          type="button"
                          data-testid="pipeline-stage"
                          class="stage-row flex w-full cursor-pointer items-center gap-[0.55rem] rounded-[0.55rem] border px-[0.6rem] py-[0.42rem] text-left transition-[background-color,border-color] duration-150 ease-[ease] hover:bg-panel-2 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand"
                          [class]="
                            isActive(stage)
                              ? 'border-[color-mix(in_srgb,var(--color-brand)_32%,transparent)] bg-brand-soft shadow-[inset_3px_0_0_var(--color-brand)]'
                              : 'border-transparent bg-transparent'
                          "
                          [class.stage-row-active]="isActive(stage)"
                          [class.opacity-50]="stage.status === 'skipped'"
                          [attr.aria-current]="isActive(stage) ? 'step' : null"
                          (click)="select(stage)"
                        >
                          <span
                            class="stage-dot grid size-6 shrink-0 place-items-center rounded-lg bg-panel-2 text-[0.65rem] text-dim data-[status=completed]:bg-green-soft data-[status=completed]:text-green data-[status=running]:bg-brand-soft data-[status=running]:text-brand data-[status=awaiting]:bg-brand-soft data-[status=awaiting]:text-brand data-[status=revising]:bg-yellow-soft data-[status=revising]:text-yellow data-[status=unknown]:bg-yellow-soft data-[status=unknown]:text-yellow"
                            [attr.data-status]="stage.status"
                            aria-hidden="true"
                          >
                            <i
                              [class]="
                                'fa-solid ' + statusIcon(stage.status) + (stage.status === 'running' ? ' fa-spin' : '')
                              "
                            ></i>
                          </span>
                          <span
                            class="stage-name min-w-0 truncate text-[0.8rem]"
                            [class]="isActive(stage) ? 'font-semibold text-brand' : 'text-ink'"
                            >{{ stage.name }}</span
                          >
                          @if (stage.live) {
                            <span
                              class="stage-live inline-flex items-center gap-[0.3rem] whitespace-nowrap rounded-full bg-brand-soft px-[0.4rem] py-[0.05rem] text-[0.62rem] font-semibold text-brand"
                              ><i class="fa-solid fa-tower-broadcast text-[0.55rem]" aria-hidden="true"></i> En
                              vivo</span
                            >
                          }
                          @if (stage.status === 'unknown') {
                            <span data-testid="pipeline-stage-unknown" class="tag border-yellow text-yellow">
                              Estado desconocido
                            </span>
                          }
                          <span
                            data-testid="pipeline-stage-status"
                            class="stage-status ml-auto whitespace-nowrap rounded-full px-1.5 py-[0.08rem] text-[0.68rem] font-medium"
                            [class]="statusTextClass(stage.status)"
                            >{{ statusLabel(stage.status) }}</span
                          >
                        </button>
                        @let timing = metrics()?.stages?.[stage.id];
                        @if (timing?.status === 'running' || timing?.status === 'complete') {
                          <p
                            data-testid="pipeline-stage-duration"
                            class="stage-duration flex items-center gap-1.5 pb-[0.2rem] pl-[1.65rem] pt-[0.15rem] text-[0.68rem] text-dim"
                          >
                            <i class="fa-regular fa-clock" aria-hidden="true"></i>
                            Tiempo transcurrido: {{ formatDuration(timing?.elapsedMs ?? null) }}
                            @if (timing?.status === 'running') {
                              <span>(incluye esperas)</span>
                            }
                          </p>
                        } @else if (showUnavailableDuration(stage, timing?.status)) {
                          <p
                            data-testid="pipeline-stage-duration-unavailable"
                            class="stage-duration flex items-center gap-1.5 pb-[0.2rem] pl-[1.65rem] pt-[0.15rem] text-[0.68rem] text-dim"
                          >
                            <i class="fa-regular fa-clock" aria-hidden="true"></i>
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
  readonly activeContext = input<string>('');

  readonly stageSelected = output<StageView>();
  readonly retry = output<void>();

  protected readonly viewMode = signal<PipelineViewMode>('board');
  private readonly phaseOverrides = signal<Readonly<Record<string, boolean>>>({});

  protected readonly groups = computed(() => groupStagesByPhase(this.stages()));

  protected setViewMode(mode: PipelineViewMode): void {
    this.viewMode.set(mode);
  }

  protected boardStages(group: PhaseGroup): readonly StageView[] {
    return group.stages.filter((stage) => stage.status !== 'skipped');
  }

  protected skippedCount(group: PhaseGroup): number {
    return group.stages.filter((stage) => stage.status === 'skipped').length;
  }

  protected phaseIcon(phase: string): string {
    const icons: Readonly<Record<string, string>> = {
      initialization: 'fa-seedling',
      ideation: 'fa-lightbulb',
      inception: 'fa-compass-drafting',
      construction: 'fa-hammer',
      operation: 'fa-rocket',
    };
    return icons[phase] ?? 'fa-layer-group';
  }

  protected statusIcon(status: StageView['status']): string {
    const icons: Readonly<Record<string, string>> = {
      completed: 'fa-circle-check',
      running: 'fa-circle-notch',
      awaiting: 'fa-hourglass-half',
      revising: 'fa-pen-to-square',
      pending: 'fa-circle',
      skipped: 'fa-ban',
      unknown: 'fa-circle-question',
      declared: 'fa-flag',
    };
    return icons[status] ?? 'fa-circle-question';
  }

  protected statusTextClass(status: StageView['status']): string {
    const base = 'inline-flex items-center rounded-full px-1.5 py-[0.04rem] text-[0.62rem] font-semibold';
    const classes: Readonly<Record<string, string>> = {
      completed: 'bg-green-soft text-green',
      running: 'bg-brand-soft text-brand',
      awaiting: 'bg-brand-soft text-brand',
      revising: 'bg-yellow-soft text-yellow',
      pending: 'text-dim',
      skipped: 'text-dim',
      unknown: 'bg-yellow-soft text-yellow',
      declared: 'bg-panel-2 text-dim',
    };
    return `${base} ${classes[status] ?? 'text-dim'}`;
  }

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
