import { Component, computed, input } from '@angular/core';

import type { UnitStatus, UnitView } from '../../intents/models/intent-view.models';
import {
  boltStatusLabel,
  countUnitsByStatus,
  groupUnitsByBolt,
  stageDisplayName,
  unitStatusLabel,
  type BoltGroup,
} from '../models/pipeline-view.models';

type ColumnStatus = 'pending' | 'running' | 'completed';

interface StatusColumn {
  readonly status: ColumnStatus;
  readonly label: string;
  readonly icon: string;
}

/**
 * Tablero Scrum de Construction: filas por Bolt y columnas por estado de la
 * unidad. Presentacional: recibe las unidades del intent y resalta la que está
 * en vivo según el audit.
 */
@Component({
  selector: 'app-units-bolts',
  standalone: true,
  template: `
    <section
      data-testid="units-bolts-board"
      class="flex min-h-0 flex-col gap-3 rounded-xl border border-border bg-panel p-3 sm:p-4"
      aria-label="Unidades y Bolts"
    >
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="m-0 flex items-center gap-2 text-[0.9rem] font-semibold text-ink">
            <span
              class="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
              aria-hidden="true"
            >
              <i class="fa-solid fa-cubes text-[0.7rem]"></i>
            </span>
            Unidades y Bolts
          </h3>
          <p class="m-0 mt-1 text-[0.72rem] text-dim">Tablero Scrum de Construction: unidades agrupadas por Bolt.</p>
        </div>
        <div class="flex items-center gap-1.5">
          <span
            data-testid="units-count"
            class="inline-flex items-center rounded-full border border-border bg-panel-2 px-2 py-[0.1rem] text-[0.68rem] font-medium text-dim"
          >
            {{ units().length }} {{ units().length === 1 ? 'unidad' : 'unidades' }}
          </span>
          <span
            data-testid="bolts-count"
            class="inline-flex items-center rounded-full border border-border bg-panel-2 px-2 py-[0.1rem] text-[0.68rem] font-medium text-dim"
          >
            {{ bolts().length }} {{ bolts().length === 1 ? 'bolt' : 'bolts' }}
          </span>
        </div>
      </div>

      @if (units().length === 0) {
        <div
          data-testid="units-bolts-empty"
          class="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border bg-panel-2 p-5 text-center text-dim"
        >
          <i class="fa-solid fa-cubes text-xl opacity-45" aria-hidden="true"></i>
          <p class="m-0 text-[0.8rem] font-semibold text-ink">Este intent aún no tiene unidades registradas.</p>
          <p class="m-0 text-[0.72rem]">
            Cuando exista <span class="mono">unit-of-work.md</span> verás aquí sus unidades y bolts.
          </p>
        </div>
      } @else {
        <div class="hidden gap-2 lg:grid lg:grid-cols-[5.5rem_repeat(3,minmax(0,1fr))]" aria-hidden="true">
          <span></span>
          @for (column of columns; track column.status) {
            <span
              class="flex items-center justify-between rounded-lg bg-panel-2 px-2.5 py-1.5 text-[0.7rem] font-semibold text-dim"
            >
              <span class="inline-flex items-center gap-1.5">
                <i [class]="'fa-solid ' + column.icon" aria-hidden="true"></i>
                {{ column.label }}
              </span>
              <span class="rounded-full border border-border bg-panel px-1.5 text-[0.65rem] tabular-nums text-dim">
                {{ counts()[column.status] }}
              </span>
            </span>
          }
        </div>

        <div class="flex flex-col gap-2">
          @for (bolt of bolts(); track bolt.id) {
            <div
              data-testid="bolt-row"
              class="units-bolt-row grid gap-2 rounded-xl bg-panel-2/55 p-2 lg:grid-cols-[5.5rem_repeat(3,minmax(0,1fr))]"
              [attr.data-bolt]="bolt.id"
            >
              <div
                data-testid="bolt-lane"
                class="flex flex-wrap items-center gap-2 lg:flex-col lg:items-start lg:justify-start lg:px-1 lg:py-1"
              >
                <span class="text-[0.78rem] font-bold leading-tight text-ink">{{ bolt.name }}</span>
                <span class="text-[0.65rem] text-dim">
                  {{ bolt.units.length }} {{ bolt.units.length === 1 ? 'unidad' : 'unidades' }}
                </span>
                <span
                  data-testid="bolt-status"
                  class="inline-flex items-center gap-1 rounded-full border px-2 py-[0.1rem] text-[0.64rem] font-semibold"
                  [class.border-brand]="bolt.status === 'running'"
                  [class.bg-brand-soft]="bolt.status === 'running'"
                  [class.text-brand]="bolt.status === 'running'"
                  [class.border-green]="bolt.status === 'completed'"
                  [class.bg-green-soft]="bolt.status === 'completed'"
                  [class.text-green]="bolt.status === 'completed'"
                  [class.border-border]="bolt.status === 'pending'"
                  [class.bg-panel]="bolt.status === 'pending'"
                  [class.text-dim]="bolt.status === 'pending'"
                >
                  <i
                    [class]="
                      'fa-solid ' +
                      (bolt.status === 'completed'
                        ? 'fa-circle-check'
                        : bolt.status === 'running'
                          ? 'fa-circle-half-stroke'
                          : 'fa-circle')
                    "
                    aria-hidden="true"
                  ></i>
                  {{ statusLabel(bolt.status) }}
                </span>
              </div>

              @for (column of columns; track column.status) {
                @let cellUnits = unitsFor(bolt, column.status);
                @if (cellUnits.length > 0) {
                  <div class="flex min-w-0 flex-col gap-1.5" [attr.data-testid]="'bolt-column-' + column.status">
                    @for (unit of cellUnits; track unit.id) {
                      <article
                        data-testid="unit-card"
                        class="unit-card rounded-xl border border-border bg-panel p-2.5"
                        [class.unit-card-active]="isActive(unit)"
                        [attr.data-unit]="unit.id"
                        [attr.title]="unit.responsibilities || unit.dir"
                      >
                        <div class="flex items-start gap-2">
                          <span
                            class="grid size-7 shrink-0 place-items-center rounded-lg"
                            [class.bg-brand-soft]="isActive(unit)"
                            [class.text-brand]="isActive(unit)"
                            [class.bg-panel-2]="!isActive(unit)"
                            [class.text-dim]="!isActive(unit)"
                            aria-hidden="true"
                          >
                            <i class="fa-solid fa-cube text-[0.7rem]"></i>
                          </span>
                          <div class="min-w-0 flex-1">
                            <p class="m-0 truncate text-[0.76rem] font-semibold text-ink">
                              {{ unit.dir || unit.name }}
                            </p>
                            <p class="m-0 mt-0.5 truncate text-[0.65rem] text-dim">{{ meta(unit) }}</p>
                          </div>
                          <span
                            class="inline-flex shrink-0 items-center rounded-full border border-border bg-panel-2 px-1.5 py-[0.08rem] text-[0.62rem] font-semibold text-dim"
                          >
                            {{ unit.id }}
                          </span>
                        </div>

                        <div class="mt-2 flex min-w-0 items-center gap-2">
                          <span class="flex shrink-0 items-center gap-1" aria-hidden="true">
                            @for (stage of unit.stages; track stage.name) {
                              <span
                                class="unit-stage-dot"
                                [class.unit-stage-done]="stage.done"
                                [class.unit-stage-active]="stage.active"
                                [attr.data-stage]="stage.name"
                                [attr.title]="stage.name"
                              ></span>
                            }
                          </span>
                          <span class="min-w-0 flex-1 truncate text-[0.65rem] text-dim">{{ stageSummary(unit) }}</span>
                          @if (isActive(unit)) {
                            <span
                              data-testid="unit-live"
                              class="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand bg-brand-soft px-1.5 py-[0.08rem] text-[0.62rem] font-semibold text-brand"
                            >
                              <i class="fa-solid fa-tower-broadcast text-[0.5rem]" aria-hidden="true"></i>
                              En vivo
                            </span>
                          }
                        </div>

                        <div class="mt-2 h-1 overflow-hidden rounded-full bg-panel-2">
                          <div
                            class="unit-progress h-full rounded-full"
                            [class.unit-progress-active]="unit.status === 'running'"
                            [class.unit-progress-done]="unit.status === 'completed'"
                            [style.width.%]="unit.percent"
                          ></div>
                        </div>
                      </article>
                    }
                  </div>
                } @else {
                  <div
                    class="hidden items-center justify-center rounded-lg border border-dashed border-border/70 text-[0.7rem] text-dim lg:flex"
                    aria-hidden="true"
                  >
                    —
                  </div>
                }
              }
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class UnitsBoltsComponent {
  readonly units = input<readonly UnitView[]>([]);
  readonly activeUnit = input<string>('');

  protected readonly columns: readonly StatusColumn[] = [
    { status: 'pending', label: 'Pendiente', icon: 'fa-circle' },
    { status: 'running', label: 'En curso', icon: 'fa-circle-half-stroke' },
    { status: 'completed', label: 'Completada', icon: 'fa-circle-check' },
  ];

  protected readonly bolts = computed(() => groupUnitsByBolt(this.units()));
  protected readonly counts = computed(() => countUnitsByStatus(this.units()));

  protected unitsFor(bolt: BoltGroup, status: ColumnStatus): readonly UnitView[] {
    return bolt.units.filter((unit) => this.columnFor(unit.status) === status);
  }

  protected statusLabel(status: BoltGroup['status']): string {
    return boltStatusLabel(status);
  }

  protected isActive(unit: UnitView): boolean {
    const active = this.activeUnit().trim().toLowerCase();
    if (!active) return false;
    return active === unit.id.toLowerCase() || active === unit.dir.toLowerCase() || active === unit.name.toLowerCase();
  }

  protected meta(unit: UnitView): string {
    const parts = [unit.kind, unit.complexity].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : unitStatusLabel(unit.status);
  }

  protected stageSummary(unit: UnitView): string {
    const total = unit.stages.length;
    if (total === 0) return unitStatusLabel(unit.status);
    const done = unit.stages.filter((stage) => stage.done).length;
    if (unit.status === 'completed') return `${done}/${total} · Completada`;
    const label = stageDisplayName(unit.currentStage) || unitStatusLabel(unit.status);
    return `${done}/${total} · ${label}`;
  }

  private columnFor(status: UnitStatus): ColumnStatus {
    if (status === 'completed') return 'completed';
    if (status === 'running') return 'running';
    return 'pending';
  }
}
