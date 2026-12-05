import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import { parseProblem, type ViewerEvent } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import {
  adaptActivity,
  adaptNotifications,
  type ActivityFeed,
  type RawActivityEvent,
  type RawNotifications,
} from '../models/activity-view.models';

/**
 * ACL de la vista de actividad (U4). Lee el feed del audit por
 * `GET /api/activity` (contrato C1) y reutiliza la suscripción SSE de
 * `ViewerDataService` (contrato C2) para actualizarlo sin recargar.
 */
@Injectable({ providedIn: 'root' })
export class ActivityDataService {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerDataService);

  /**
   * Feed inicial del audit adaptado al view model de actividad. Si el backend
   * todavía no expone `/api/activity` (C1), se alinea con el endpoint existente
   * `/api/notifications` para que el walking skeleton funcione de verdad.
   */
  getActivity(): Observable<ActivityFeed> {
    return this.http.get<readonly (RawActivityEvent | null)[]>('/api/activity').pipe(
      map((raw) => adaptActivity(raw)),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          return this.getNotifications();
        }
        return throwError(() => toActivityError(error));
      }),
    );
  }

  /** Eventos SSE del visor (C2), reutilizando la conexión de U1. */
  subscribeEvents(): Observable<ViewerEvent> {
    return this.viewer.subscribeEvents();
  }

  private getNotifications(): Observable<ActivityFeed> {
    return this.http.get<RawNotifications>('/api/notifications').pipe(
      map((raw) => adaptNotifications(raw)),
      catchError((error: unknown) => throwError(() => toActivityError(error))),
    );
  }
}

function toActivityError(error: unknown): ViewerProblemError {
  if (error instanceof ViewerProblemError) return error;
  if (error instanceof HttpErrorResponse) {
    return new ViewerProblemError(parseProblem(error.error, error.status));
  }
  return new ViewerProblemError(parseProblem(null, 0));
}
