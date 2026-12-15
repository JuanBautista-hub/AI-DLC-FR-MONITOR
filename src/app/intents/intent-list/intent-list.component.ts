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
        <div
          class="intent-search flex items-center gap-2 px-[0.65rem] py-[0.4rem] border border-border rounded-[0.6rem] bg-panel-2 text-dim transition-[border-color,box-shadow] duration-150 ease-[ease] focus-within:border-brand focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
        >
          <i class="fa-solid fa-magnifying-glass text-[0.72rem] shrink-0" aria-hidden="true"></i>
          <label class="sr-only" for="intent-search">Buscar intents</label>
          <input
            id="intent-search"
            class="flex-1 min-w-0 border-0 outline-0 bg-transparent text-ink text-[0.82rem] placeholder:text-dim"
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
                  class="intent-card relative w-full text-left px-[0.7rem] py-[0.55rem] border rounded-[0.65rem] cursor-pointer transition-[background-color,border-color,box-shadow] duration-150 ease-[ease]"
                  [class]="
                    state.selectedId() === intent.id
                      ? 'bg-brand-soft border-[color-mix(in_srgb,var(--color-brand)_34%,transparent)] shadow-[inset_3px_0_0_var(--color-brand)]'
                      : 'bg-transparent border-transparent hover:bg-panel-2'
                  "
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
                  <div
                    class="intent-id mono truncate flex items-center gap-[0.35rem] mt-[0.15rem] text-[0.68rem] text-dim"
                  >
                    <i class="fa-solid fa-folder-tree text-[0.62rem] opacity-70 shrink-0" aria-hidden="true"></i>
                    <span class="truncate">{{ intent.id }}</span>
                  </div>
                  @if (intent.current) {
                    <div
                      class="intent-current inline-flex items-center gap-[0.3rem] max-w-full mt-[0.35rem] px-[0.45rem] py-[0.1rem] rounded-full bg-yellow-soft text-yellow text-[0.68rem] font-medium"
                    >
                      <i class="fa-solid fa-bolt text-[0.6rem]" aria-hidden="true"></i>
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
