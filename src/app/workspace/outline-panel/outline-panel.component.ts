import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

import type { Section } from '../models/workspace.models';

/** Índice jerárquico H1–H6 con estado vacío (US1.1, AC1.1.1/AC1.1.2). */
@Component({
  selector: 'aidlc-outline-panel',
  standalone: true,
  template: `
    <nav
      class="workspace-outline sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-auto border-r border-border bg-panel p-4 text-ink max-[56rem]:static max-[56rem]:max-h-60 max-[56rem]:border-r-0 max-[56rem]:border-b max-[56rem]:border-border"
      aria-label="Índice del documento"
      data-testid="outline"
    >
      <h2 class="m-0 mb-3 text-[11px] font-semibold uppercase tracking-widest text-dim" data-testid="outline-heading">
        Índice
      </h2>
      @if (showFilters) {
        <section
          class="workspace-filters mb-5 grid gap-2 border-b border-border pb-4"
          aria-label="Filtros rápidos"
          data-testid="workspace-filters"
        >
          <p class="invariant-count sr-only" data-testid="invariant-count">
            Invariantes: <span aria-live="polite">{{ invariantCount }}</span>
          </p>
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-panel-2 px-3 py-2 text-left text-[13px] text-ink transition-colors hover:border-brand hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            [attr.aria-pressed]="pendingTasksFilterActive"
            aria-label="Tareas pendientes"
            data-testid="filter-pending-tasks"
            (click)="togglePendingTasks.emit()"
          >
            Tareas pendientes
            <span class="rounded-full bg-panel px-2 text-xs text-dim">{{ pendingTasksCount }}</span>
          </button>
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-panel-2 px-3 py-2 text-left text-[13px] text-ink transition-colors hover:border-brand hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            [attr.aria-pressed]="invariantFilterActive"
            aria-label="Invariantes"
            data-testid="filter-invariants"
            (click)="toggleInvariants.emit()"
          >
            Invariantes
            <span class="rounded-full bg-panel px-2 text-xs text-dim">{{ invariantCount }}</span>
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
        <p class="outline-empty rounded-lg bg-panel-2 p-3 text-sm text-dim" data-testid="outline-empty">
          Sin encabezados en este documento.
        </p>
      } @else {
        <ul class="m-0 grid list-none gap-1 p-0">
          @for (section of sections; track section.id) {
            <li [style.padding-left.px]="(section.level - 1) * 12">
              <button
                class="w-full cursor-pointer rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                [class]="itemClass(section)"
                type="button"
                (click)="select(section)"
                [attr.aria-current]="isActive(section) ? 'true' : null"
                [attr.data-testid]="'outline-item-' + section.id"
              >
                {{ section.title }}
              </button>
            </li>
          }
        </ul>
      }
    </nav>
  `,
})
export class OutlinePanelComponent implements OnChanges {
  @Input() sections: Section[] = [];
  @Input() showFilters = true;
  @Input() invariantCount = 0;
  @Input() pendingTasksCount = 0;
  @Input() pendingTasksFilterActive = false;
  @Input() invariantFilterActive = false;
  @Input() filtersActive = false;
  @Input() filterHasMatches = true;
  @Input() filterMatchesCount = 0;
  /** Id de la sección activa; el índice también la actualiza al saltar. */
  @Input() activeSectionId = '';

  @Output() jumpTo = new EventEmitter<Section>();
  @Output() togglePendingTasks = new EventEmitter<void>();
  @Output() toggleInvariants = new EventEmitter<void>();

  private activeId = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeSectionId']) this.activeId = this.activeSectionId;
  }

  select(section: Section): void {
    this.activeId = section.id;
    this.jumpTo.emit(section);
  }

  isActive(section: Section): boolean {
    return this.activeId !== '' && this.activeId === section.id;
  }

  itemClass(section: Section): string {
    if (this.isActive(section)) return 'bg-brand-soft font-semibold text-brand text-[13px]';
    const base = 'hover:bg-panel-2 ';
    if (section.level === 1) return base + 'font-semibold text-ink text-sm';
    if (section.level === 2) return base + 'text-ink text-[13px]';
    return base + 'text-dim text-[12.5px]';
  }
}
