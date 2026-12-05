import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import {
  eventTriggersRefresh,
  type ViewerEvent,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { ViewerProblemError } from '../../intents/services/viewer-data.service';
import { ToastService } from '../../shared/toast/toast.service';
import { ActivityFeedComponent } from '../activity-feed/activity-feed.component';
import {
  activityFromViewerEvent,
  activityViewStatus,
  prependActivity,
  toastFromViewerEvent,
  type ActivityEventView,
} from '../models/activity-view.models';
import { ActivityDataService } from '../services/activity-data.service';

/**
 * Vista de actividad (ruta `/activity`, US4.1). Carga el feed del audit y lo
 * mantiene al día con los eventos SSE; los eventos notables disparan un toast
 * (US5.1). Un evento ilegible se omite sin romper el resto del feed.
 */
@Component({
  selector: 'app-activity-view',
  standalone: true,
  imports: [ActivityFeedComponent],
  template: `
    <div class="h-full min-h-0 overflow-auto p-4">
      <app-activity-feed
        [events]="events()"
        [status]="status()"
        [error]="error()"
        (retry)="load()"
      />
    </div>
  `,
})
export class ActivityViewComponent implements OnInit, OnDestroy {
  private readonly data = inject(ActivityDataService);
  private readonly toasts = inject(ToastService);

  private readonly _events = signal<readonly ActivityEventView[]>([]);
  private readonly _status = signal<ViewStatus>('loading');
  private readonly _error = signal<string | null>(null);

  readonly events = this._events.asReadonly();
  readonly status = this._status.asReadonly();
  readonly error = this._error.asReadonly();

  private feedSubscription: Subscription | null = null;
  private eventsSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.load();
    this.connectEvents();
  }

  ngOnDestroy(): void {
    this.feedSubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();
  }

  /** Carga el feed; `background` conserva lo visible en los refrescos por SSE. */
  protected load(background = false): void {
    if (!background) this._status.set('loading');
    this._error.set(null);
    this.feedSubscription?.unsubscribe();
    this.feedSubscription = this.data.getActivity().subscribe({
      next: (feed) => {
        this._events.set(feed.events);
        this._status.set(activityViewStatus(feed));
      },
      error: (failure: unknown) => {
        // Un refresco de fondo que falla no debe borrar el feed ya visible.
        if (background && this._events().length > 0) return;
        this._status.set('error');
        this._error.set(activityError(failure));
      },
    });
  }

  private connectEvents(): void {
    if (this.eventsSubscription) return;
    this.eventsSubscription = this.data.subscribeEvents().subscribe({
      next: (event) => this.handleEvent(event),
      error: () => {
        // `EventSource` reconecta por sí mismo; el feed mantiene lo ya cargado.
      },
    });
  }

  private handleEvent(event: ViewerEvent): void {
    const toast = toastFromViewerEvent(event);
    if (toast) this.toasts.show(toast.level, toast.message);

    // Un cambio en disco recarga el feed real; el resto de eventos se inserta
    // de forma incremental para que aparezca sin recargar la página.
    if (eventTriggersRefresh(event)) {
      this.load(true);
      return;
    }

    const activity = activityFromViewerEvent(event);
    if (activity) {
      this._events.update((events) => prependActivity(events, activity));
      this._status.update((current) =>
        current === 'empty' || current === 'error' || current === 'idle' ? 'success' : current,
      );
      this._error.set(null);
    }
  }
}

function activityError(failure: unknown): string {
  if (failure instanceof ViewerProblemError) {
    return failure.problem.title || 'No se pudo cargar la actividad.';
  }
  if (failure instanceof Error) {
    return failure.message;
  }
  return 'No se pudo cargar la actividad.';
}
