import { Component, input, output } from '@angular/core';

import type { ViewStatus } from '../../intents/models/intent-view.models';
import {
  eventLabel,
  formatActivityTime,
  type ActivityEventView,
} from '../models/activity-view.models';

/**
 * Feed de actividad real (US4.1). Presentacional: recibe los eventos y los
 * estados vacío/carga/éxito/error/parcial, muestra actor y hora, y anuncia los
 * cambios con `aria-live="polite"`. Un evento ilegible ya se ha omitido en la
 * capa de modelo, por lo que el feed sigue funcionando.
 */
@Component({
  selector: 'app-activity-feed',
  standalone: true,
  template: `
    <section
      data-testid="activity-feed"
      class="flex flex-col gap-3 min-h-0"
      aria-label="Feed de actividad"
      aria-live="polite"
    >
      @if (status() === 'loading' || status() === 'idle') {
        <div data-testid="activity-feed-loading" class="flex items-center gap-2 p-4 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando actividad…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="activity-feed-error" class="p-4">
          <p class="text-red text-[13px]">{{ error() || 'No se pudo cargar la actividad.' }}</p>
          <button data-testid="activity-feed-retry" class="btn mt-2" type="button" (click)="retry.emit()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div data-testid="activity-feed-empty" class="rounded-lg border border-border bg-panel-2 p-4 text-dim">
          <p class="font-semibold text-ink">Sin actividad registrada.</p>
          <p class="text-[13px]">El audit todavía no registra eventos que mostrar.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="activity-feed-partial"
            class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span> Algunos eventos del audit no se pudieron leer y se han omitido.</span>
          </div>
        }

        <ol class="actfeed" role="list">
          @for (item of events(); track item.id) {
            <li data-testid="activity-feed-event" class="act">
              <span class="act-ic"><i class="fa-solid fa-bolt"></i></span>
              <div class="act-body">
                <div class="act-top">
                  <span data-testid="activity-event-name" class="act-title">{{ labelFor(item.event) }}</span>
                  <span data-testid="activity-event-time" class="act-time">{{ timeLabel(item.timestamp) }}</span>
                </div>
                <div class="act-meta">
                  <span data-testid="activity-event-actor" class="actor agent">
                    <i class="fa-solid fa-user-astronaut"></i>
                    <span class="actor-label">Actor</span>
                    <b>{{ actorLabel(item.actor) }}</b>
                  </span>
                  @if (item.stage) {
                    <span class="tag">{{ item.stage }}</span>
                  }
                  <span class="mono text-[10px] text-dim">{{ item.event }}</span>
                </div>
              </div>
            </li>
          } @empty {
            <li class="p-2 text-[12px] text-dim">Sin actividad.</li>
          }
        </ol>
      }
    </section>
  `,
})
export class ActivityFeedComponent {
  readonly events = input<readonly ActivityEventView[]>([]);
  readonly status = input<ViewStatus>('idle');
  readonly error = input<string | null>(null);

  readonly retry = output<void>();

  protected labelFor(eventName: string): string {
    return eventLabel(eventName);
  }

  protected timeLabel(timestamp: string): string {
    return formatActivityTime(timestamp);
  }

  protected actorLabel(actor: string): string {
    return actor.trim() || 'sistema';
  }
}
