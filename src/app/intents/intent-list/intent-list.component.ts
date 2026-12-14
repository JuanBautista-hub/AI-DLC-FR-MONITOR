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
        <div class="intent-search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <label class="sr-only" for="intent-search">Buscar intents</label>
          <input
            id="intent-search"
            data-testid="intents-search"
            type="search"
            placeholder="Buscar intents…"
            [value]="query()"
            (input)="onSearch($event)"
          />
        </div>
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

          <ul class="flex-1 min-h-0 overflow-auto p-2 space-y-1.5">
            @for (intent of filtered(); track intent.id) {
              <li>
                <button
                  type="button"
                  data-testid="intent-item"
                  class="intent-card"
                  [class.intent-card-selected]="state.selectedId() === intent.id"
                  [class.opacity-50]="!intent.available"
                  [attr.aria-current]="state.selectedId() === intent.id ? 'true' : null"
                  (click)="state.select(intent.id)"
                >
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-[13px] text-ink truncate flex-1">{{ intent.title }}</span>
                    @if (intent.active) {
                      <span class="tag active">Activo</span>
                    }
                    @if (!intent.available) {
                      <span data-testid="intent-unavailable" class="tag text-red border-red">No disponible</span>
                    }
                  </div>
                  <div class="intent-id mono truncate">
                    <i class="fa-solid fa-folder-tree" aria-hidden="true"></i>
                    <span class="truncate">{{ intent.id }}</span>
                  </div>
                  @if (intent.current) {
                    <div class="intent-current">
                      <i class="fa-solid fa-bolt" aria-hidden="true"></i>
                      <span class="mono truncate">{{ intent.current }}</span>
                    </div>
                  }
                  <div class="mt-2 flex items-center gap-2">
                    <div class="h-1 flex-1 rounded-full bg-panel-2 overflow-hidden">
                      <div
                        class="h-full rounded-full bg-brand transition-[width] duration-300"
                        [style.width.%]="intent.progress.percent"
                      ></div>
                    </div>
                    <span class="text-[10px] font-medium text-dim tabular-nums">{{ intent.progress.percent }}%</span>
                  </div>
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
  styles: [
    `
      .intent-search {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.4rem 0.65rem;
        border: 1px solid var(--color-border);
        border-radius: 0.6rem;
        background: var(--color-panel-2);
        color: var(--color-dim);
        transition:
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .intent-search:focus-within {
        border-color: var(--color-brand);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-brand) 18%, transparent);
      }
      .intent-search i {
        font-size: 0.72rem;
        flex-shrink: 0;
      }
      .intent-search input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: var(--color-ink);
        font: inherit;
        font-size: 0.82rem;
      }
      .intent-search input::placeholder {
        color: var(--color-dim);
      }

      .intent-card {
        position: relative;
        width: 100%;
        text-align: left;
        padding: 0.55rem 0.7rem;
        border: 1px solid transparent;
        border-radius: 0.65rem;
        background: transparent;
        cursor: pointer;
        transition:
          background-color 0.15s ease,
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .intent-card:hover {
        background: var(--color-panel-2);
      }
      .intent-card-selected {
        background: var(--color-brand-soft);
        border-color: color-mix(in srgb, var(--color-brand) 34%, transparent);
        box-shadow: inset 3px 0 0 var(--color-brand);
      }
      .intent-card-selected:hover {
        background: var(--color-brand-soft);
      }
      .intent-id {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        margin-top: 0.15rem;
        font-size: 0.68rem;
        color: var(--color-dim);
      }
      .intent-id i {
        font-size: 0.62rem;
        opacity: 0.7;
        flex-shrink: 0;
      }
      .intent-current {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        max-width: 100%;
        margin-top: 0.35rem;
        padding: 0.1rem 0.45rem;
        border-radius: 999px;
        background: var(--color-yellow-soft);
        color: var(--color-yellow);
        font-size: 0.68rem;
        font-weight: 500;
      }
      .intent-current i {
        font-size: 0.6rem;
      }
    `,
  ],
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
