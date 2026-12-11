import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ViewerStateService } from '../services/viewer-state.service';

/**
 * Resumen del intent seleccionado. Las fases y etapas se muestran dentro de
 * Intents, junto a la lista; la vista de Intents ya no renderiza este
 * componente, que se conserva sin uso.
 */
@Component({
  selector: 'app-intent-detail',
  standalone: true,
  imports: [RouterLink],
  template: `
    @switch (state.detailStatus()) {
      @case ('loading') {
        <div data-testid="detail-loading" class="flex items-center gap-2 p-6 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando detalle del intent…</span>
        </div>
      }
      @case ('error') {
        <div data-testid="detail-error" class="p-6">
          <p class="text-red text-[13px]">{{ state.detailError() || 'No se pudo cargar el intent.' }}</p>
          <button data-testid="detail-retry" class="btn mt-2" type="button" (click)="state.refresh()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      }
      @default {
        @if (state.selected(); as detail) {
          <article data-testid="intent-detail" class="flex flex-col gap-4 p-6 min-h-0">
            <header class="flex flex-col gap-1">
              <h2 data-testid="detail-title" class="text-lg font-semibold text-ink">{{ detail.title }}</h2>
              <div class="text-[11px] text-dim mono truncate">{{ detail.id }}</div>
              @if (detail.current) {
                <div data-testid="detail-current" class="text-[12px] text-yellow">
                  Etapa actual: <span class="mono">{{ detail.current }}</span>
                </div>
              }
              <div class="flex items-center gap-2 mt-1">
                <div class="flex-1 h-1.5 rounded bg-panel-2 overflow-hidden">
                  <div class="h-full bg-brand" [style.width.%]="detail.progress.percent"></div>
                </div>
                <span data-testid="detail-progress" class="text-[11px] text-dim"> {{ detail.progress.percent }}% </span>
              </div>
            </header>

            <p class="text-[13px] text-dim">Las fases y etapas de este intent se muestran dentro de Intents.</p>
            <a data-testid="intent-open-intents" class="btn self-start" routerLink="/intents">
              <i class="fa-solid fa-bars-staggered"></i>
              <span>Ver fases en Intents</span>
            </a>
          </article>
        } @else {
          <div data-testid="detail-idle" class="p-6 text-dim">
            <i class="fa-solid fa-hand-pointer"></i>
            <span> Selecciona un intent para consultar su resumen y sus fases en Intents.</span>
          </div>
        }
      }
    }
  `,
})
export class IntentDetailComponent {
  protected readonly state = inject(ViewerStateService);
}
