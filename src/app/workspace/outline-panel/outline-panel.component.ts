import { Component, EventEmitter, Input, Output } from '@angular/core';

import type { Section } from '../models/workspace.models';

/** Índice jerárquico H1–H6 con estado vacío (US1.1, AC1.1.1/AC1.1.2). */
@Component({
  selector: 'aidlc-outline-panel',
  standalone: true,
  template: `
    <nav class="outline" aria-label="Índice del documento" data-testid="outline">
      @if (showFilters) {
        <section class="workspace-filters" aria-label="Filtros rápidos" data-testid="workspace-filters">
          <p class="invariant-count" data-testid="invariant-count">
            Invariantes: <span aria-live="polite">{{ invariantCount }}</span>
          </p>
          <button
            type="button"
            [attr.aria-pressed]="pendingTasksFilterActive"
            aria-label="Tareas pendientes"
            data-testid="filter-pending-tasks"
            (click)="togglePendingTasks.emit()"
          >
            Tareas pendientes <span>{{ pendingTasksCount }}</span>
          </button>
          <button
            type="button"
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
        <p class="outline-empty" data-testid="outline-empty">Sin encabezados en este documento.</p>
      } @else {
        <ul>
          @for (section of sections; track section.id) {
            <li [style.padding-left.px]="(section.level - 1) * 12">
              <button type="button" (click)="jumpTo.emit(section)" [attr.data-testid]="'outline-item-' + section.id">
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
