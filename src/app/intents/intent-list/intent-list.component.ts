import { Component, computed, inject, signal } from '@angular/core';

import { filterIntents } from '../models/intent-view.models';
import { ViewerStateService } from '../services/viewer-state.service';

/**
 * Lista buscable de intents. Es presentacional: lee las señales del estado y
 * despacha la selección; renderiza los cinco estados de la vista (vacío,
 * carga, éxito, error y parcial).
 */
@Component({
  selector: 'app-intent-list',
  standalone: true,
  template: `
    <section class="h-full flex flex-col min-h-0 bg-panel" data-testid="intent-list">
      <div class="p-3 border-b border-border">
        <label class="sr-only" for="intent-search">Buscar intents</label>
        <input
          id="intent-search"
          data-testid="intents-search"
          type="search"
          placeholder="Buscar intents…"
          class="w-full rounded-lg border border-border bg-panel px-3 py-1.5 text-[13px] text-ink placeholder:text-dim focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          [value]="query()"
          (input)="onSearch($event)"
        />
      </div>

      @switch (state.status()) {
        @case ('loading') {
          <div data-testid="intents-loading" class="flex items-center gap-2 p-4 text-dim">
            <i class="fa-solid fa-circle-notch fa-spin"></i>
            <span>Cargando intents…</span>
          </div>
        }
        @case ('error') {
          <div data-testid="intents-error" class="p-4">
            <p class="text-red text-[13px]">{{ state.error() || 'No se pudieron cargar los intents.' }}</p>
            <button data-testid="intents-retry" class="btn mt-2" type="button" (click)="state.refresh()">
              <i class="fa-solid fa-rotate-right"></i>
              <span>Reintentar</span>
            </button>
          </div>
        }
        @case ('empty') {
          <div data-testid="intents-empty" class="p-4 text-dim">
            <p class="font-semibold text-ink">No hay intents</p>
            <p class="text-[13px]">Este proyecto todavía no tiene intents registrados.</p>
          </div>
        }
        @default {
          @if (state.status() === 'partial') {
            <div
              data-testid="intents-partial"
              class="mx-3 mt-3 rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
            >
              <i class="fa-solid fa-triangle-exclamation"></i>
              <span> Algunos intents no están disponibles.</span>
            </div>
          }

          <ul class="flex-1 min-h-0 overflow-auto p-2 space-y-1">
            @for (intent of filtered(); track intent.id) {
              <li>
                <button
                  type="button"
                  data-testid="intent-item"
                  class="w-full text-left rounded-lg border border-transparent px-3 py-2 hover:bg-panel-2 transition-colors"
                  [class.opacity-50]="!intent.available"
                  [attr.aria-current]="state.selectedId() === intent.id ? 'true' : null"
                  (click)="state.select(intent.id)"
                >
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-[13px] text-ink truncate">{{ intent.title }}</span>
                    @if (intent.active) {
                      <span class="tag active">activo</span>
                    }
                    @if (!intent.available) {
                      <span data-testid="intent-unavailable" class="tag text-red border-red">No disponible</span>
                    }
                  </div>
                  <div class="text-[11px] text-dim mono truncate">{{ intent.id }}</div>
                  @if (intent.current) {
                    <div class="text-[12px] text-yellow">▶ {{ intent.current }}</div>
                  }
                  <div class="mt-1 h-1.5 rounded bg-panel-2 overflow-hidden">
                    <div class="h-full bg-brand" [style.width.%]="intent.progress.percent"></div>
                  </div>
                  <div class="text-[11px] text-dim">{{ intent.progress.percent }}%</div>
                </button>
              </li>
            } @empty {
              <li data-testid="intents-no-results" class="p-4 text-dim">Sin resultados.</li>
            }
          </ul>
        }
      }
    </section>
  `,
})
export class IntentListComponent {
  protected readonly state = inject(ViewerStateService);
  protected readonly query = signal('');
  protected readonly filtered = computed(() => filterIntents(this.state.intents(), this.query()));

  protected onSearch(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.query.set(target?.value ?? '');
  }
}
