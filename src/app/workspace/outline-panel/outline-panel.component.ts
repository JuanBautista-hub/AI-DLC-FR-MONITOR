import { Component, EventEmitter, Input, Output } from '@angular/core';

import type { Section } from '../models/workspace.models';

/** Índice jerárquico H1–H6 con estado vacío (US1.1, AC1.1.1/AC1.1.2). */
@Component({
  selector: 'aidlc-outline-panel',
  standalone: true,
  styles: `
    @media (max-width: 56rem) {
      .outline { position: static; max-height: 15rem; border-right: 0; border-bottom: 1px solid var(--color-border); }
    }
  `,
  template: `
    <nav class="outline sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-auto border-r border-border bg-panel p-4 text-ink" aria-label="Índice del documento" data-testid="outline">
      @if (showFilters) {
        <section class="workspace-filters mb-5 grid gap-2 border-b border-border pb-4" aria-label="Filtros rápidos" data-testid="workspace-filters">
          <p class="invariant-count m-0 pb-1 text-xs font-medium text-dim" data-testid="invariant-count">
            Invariantes: <span aria-live="polite">{{ invariantCount }}</span>
          </p>
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-lg border border-border bg-panel-2 px-3 py-2 text-left text-sm text-ink transition-colors hover:border-brand hover:bg-brand-soft"
            [attr.aria-pressed]="pendingTasksFilterActive"
            aria-label="Tareas pendientes"
            data-testid="filter-pending-tasks"
            (click)="togglePendingTasks.emit()"
          >
            Tareas pendientes <span>{{ pendingTasksCount }}</span>
          </button>
          <button
            type="button"
            class="flex w-full items-center rounded-lg border border-border bg-panel-2 px-3 py-2 text-left text-sm text-ink transition-colors hover:border-brand hover:bg-brand-soft"
            [attr.aria-pressed]="invariantFilterActive"
            aria-label="Invariantes"
            data-testid="filter-invariants"
            (click)="toggleInvariants.emit()"
          >
            Invariantes
          </button>
          @if (filtersActive) {
            @if (filterHasMatches) {
              <p role="status" aria-live="polite" data-testid="filter-results">
                Coincidencias: {{ filterMatchesCount }}
              </p>
            } @else {
              <p role="status" aria-live="polite" data-testid="filter-empty">
                Sin coincidencias con los filtros activos.
              </p>
            }
          }
        </section>
      }

      @if (sections.length === 0) {
        <p class="outline-empty rounded-lg bg-panel-2 p-3 text-sm text-dim" data-testid="outline-empty">Sin encabezados en este documento.</p>
      } @else {
        <ul class="m-0 grid list-none gap-1 p-0">
          @for (section of sections; track section.id) {
            <li [style.padding-left.px]="(section.level - 1) * 12">
              <button class="w-full rounded-md px-2 py-1.5 text-left text-sm text-ink transition-colors hover:bg-panel-2" type="button" (click)="jumpTo.emit(section)" [attr.data-testid]="'outline-item-' + section.id">
                {{ section.title }}
              </button>
            </li>
          }
        </ul>
      }
    </nav>
  `,
})
export class OutlinePanelComponent {
  @Input() sections: Section[] = [];
  @Input() showFilters = true;
  @Input() invariantCount = 0;
  @Input() pendingTasksCount = 0;
  @Input() pendingTasksFilterActive = false;
  @Input() invariantFilterActive = false;
  @Input() filtersActive = false;
  @Input() filterHasMatches = true;
  @Input() filterMatchesCount = 0;

  @Output() jumpTo = new EventEmitter<Section>();
  @Output() togglePendingTasks = new EventEmitter<void>();
  @Output() toggleInvariants = new EventEmitter<void>();
}
