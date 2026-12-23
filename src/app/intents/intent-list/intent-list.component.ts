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
    <section class="flex h-full min-h-0 flex-col bg-panel" data-testid="intent-list">
      <div class="border-b border-border bg-panel px-3.5 pb-3 pt-3">
        <div class="mb-2.5 flex items-center gap-2">
          <span class="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand" aria-hidden="true">
            <i class="fa-solid fa-diagram-project text-[0.72rem]"></i>
          </span>
          <div class="min-w-0 flex-1">
            <h2 class="m-0 text-[0.84rem] font-semibold leading-tight text-ink">Intents</h2>
            <p class="m-0 mt-0.5 text-[0.68rem] text-dim" data-testid="intents-count">
              {{ filtered().length }} de {{ state.intents().length }}
              {{ state.intents().length === 1 ? 'intent' : 'intents' }}
            </p>
          </div>
          <button
            type="button"
            class="btn shrink-0 px-2!"
            data-testid="intents-refresh"
            aria-label="Actualizar intents"
            title="Actualizar intents"
            (click)="state.refresh()"
          >
            <i
              class="fa-solid"
              [class.fa-rotate]="state.status() !== 'loading'"
              [class.fa-circle-notch]="state.status() === 'loading'"
              [class.fa-spin]="state.status() === 'loading'"
              aria-hidden="true"
            ></i>
          </button>
        </div>
        <div
          class="intent-search flex items-center gap-2 rounded-[0.65rem] border border-border bg-panel-2 px-2.5 py-1.5 text-dim transition-[border-color,box-shadow] duration-150 ease-[ease] focus-within:border-brand focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
        >
          <i class="fa-solid fa-magnifying-glass shrink-0 text-[0.72rem]" aria-hidden="true"></i>
          <label class="sr-only" for="intent-search">Buscar intents</label>
          <input
            id="intent-search"
            class="min-w-0 flex-1 border-0 bg-transparent text-[0.82rem] text-ink outline-0 placeholder:text-dim"
            data-testid="intents-search"
            type="search"
            placeholder="Buscar por título, id o etapa…"
            [value]="query()"
            (input)="onSearch($event)"
          />
          @if (query()) {
            <button
              type="button"
              class="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-dim hover:bg-panel hover:text-ink"
              data-testid="intents-search-clear"
              aria-label="Limpiar búsqueda"
              title="Limpiar búsqueda"
              (click)="clearSearch()"
            >
              <i class="fa-solid fa-xmark text-[0.68rem]" aria-hidden="true"></i>
            </button>
          }
        </div>
      </div>

      @switch (state.status()) {
        @case ('loading') {
          <div data-testid="intents-loading" class="flex items-center gap-2.5 p-5 text-[13px] text-dim">
            <i class="fa-solid fa-circle-notch fa-spin text-brand" aria-hidden="true"></i>
            <span>Cargando intents…</span>
          </div>
        }
        @case ('error') {
          <div data-testid="intents-error" class="p-4">
            <div class="rounded-xl border border-red/40 bg-red-soft p-3">
              <p class="m-0 flex items-start gap-2 text-[13px] text-red">
                <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
                <span>{{ state.error() || 'No se pudieron cargar los intents.' }}</span>
              </p>
              <button data-testid="intents-retry" class="btn mt-3" type="button" (click)="state.refresh()">
                <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
                <span>Reintentar</span>
              </button>
            </div>
          </div>
        }
        @case ('empty') {
          <div data-testid="intents-empty" class="flex flex-col items-center gap-2 p-6 text-center text-dim">
            <i class="fa-regular fa-folder-open text-3xl opacity-45" aria-hidden="true"></i>
            <p class="m-0 text-[13px] font-semibold text-ink">No hay intents</p>
            <p class="m-0 text-[12px]">Este proyecto todavía no tiene intents registrados.</p>
          </div>
        }
        @default {
          @if (state.status() === 'partial') {
            <div
              data-testid="intents-partial"
              class="mx-3 mt-3 flex items-start gap-2 rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
            >
              <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
              <span>Algunos intents no están disponibles.</span>
            </div>
          }

          <ul class="m-0 min-h-0 flex-1 list-none space-y-1.5 overflow-auto p-2" aria-label="Lista de intents">
            @for (intent of filtered(); track intent.id) {
              <li>
                <button
                  type="button"
                  data-testid="intent-item"
                  class="intent-card group relative w-full cursor-pointer rounded-xl border px-2.5 py-2.5 text-left transition-[background-color,border-color,box-shadow] duration-150 ease-[ease] focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2"
                  [class]="
                    state.selectedId() === intent.id
                      ? 'intent-card-selected border-[color-mix(in_srgb,var(--color-brand)_34%,transparent)] bg-brand-soft shadow-[inset_3px_0_0_var(--color-brand)]'
                      : 'border-transparent bg-transparent hover:border-border hover:bg-panel-2'
                  "
                  [class.opacity-50]="!intent.available"
                  [attr.aria-current]="state.selectedId() === intent.id ? 'true' : null"
                  [attr.title]="intent.title + ' · ' + intent.id"
                  (click)="state.select(intent.id)"
                >
                  <div class="flex min-w-0 items-start gap-2">
                    <span
                      class="grid size-7 shrink-0 place-items-center rounded-lg transition-colors"
                      [class]="
                        state.selectedId() === intent.id
                          ? 'bg-brand text-white'
                          : 'bg-panel-2 text-dim group-hover:text-brand'
                      "
                      aria-hidden="true"
                    >
                      <i class="fa-solid fa-diagram-project text-[0.68rem]"></i>
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="flex min-w-0 items-center gap-1.5">
                        <span class="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{{
                          intent.title
                        }}</span>
                        @if (intent.active) {
                          <span class="tag active shrink-0">
                            <i class="fa-solid fa-circle-play text-[0.5rem]" aria-hidden="true"></i>
                            Activo
                          </span>
                        }
                        @if (!intent.available) {
                          <span data-testid="intent-unavailable" class="tag shrink-0 border-red text-red">
                            <i class="fa-solid fa-triangle-exclamation text-[0.55rem]" aria-hidden="true"></i>
                            No disponible
                          </span>
                        }
                      </span>
                      <span
                        class="intent-id mono mt-0.5 flex min-w-0 items-center gap-[0.35rem] text-[0.67rem] text-dim"
                      >
                        <i class="fa-solid fa-folder-tree shrink-0 text-[0.6rem] opacity-70" aria-hidden="true"></i>
                        <span class="truncate">{{ intent.id }}</span>
                      </span>
                    </span>
                  </div>

                  <div class="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
                    @if (intent.scope) {
                      <span
                        class="intent-scope inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-panel px-2 py-[0.1rem] text-[0.66rem] text-dim"
                      >
                        <i class="fa-solid fa-layer-group text-[0.55rem] opacity-75" aria-hidden="true"></i>
                        <span class="truncate">{{ intent.scope }}</span>
                      </span>
                    }
                    @if (intent.current) {
                      <span
                        class="intent-current inline-flex max-w-full items-center gap-[0.3rem] rounded-full bg-yellow-soft px-[0.45rem] py-[0.1rem] text-[0.67rem] font-medium text-yellow"
                      >
                        <i class="fa-solid fa-bolt text-[0.58rem]" aria-hidden="true"></i>
                        <span class="mono truncate">{{ intent.current }}</span>
                      </span>
                    }
                  </div>

                  <div class="mt-2.5 flex items-center gap-2">
                    <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-2">
                      <div
                        class="h-full rounded-full bg-brand transition-[width] duration-300"
                        [style.width.%]="intent.progress.percent"
                      ></div>
                    </div>
                    <span class="text-[10px] font-medium text-dim tabular-nums"
                      >{{ intent.progress.done }}/{{ intent.progress.total }}</span
                    >
                    <span class="text-[10px] font-semibold text-brand tabular-nums"
                      >{{ intent.progress.percent }}%</span
                    >
                  </div>
                </button>
              </li>
            } @empty {
              <li
                data-testid="intents-no-results"
                class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-5 text-center text-[12px] text-dim"
              >
                <i class="fa-solid fa-magnifying-glass text-lg opacity-45" aria-hidden="true"></i>
                <span>Sin resultados.</span>
              </li>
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

  protected clearSearch(): void {
    this.query.set('');
  }
}
