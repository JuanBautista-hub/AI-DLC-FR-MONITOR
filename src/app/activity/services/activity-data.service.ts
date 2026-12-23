import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import { parseProblem, type ViewerEvent } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import {
  adaptActivity,
  adaptNotifications,
  type ActivityEventList,
  type ActivityFeed,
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

  private spaceParams(): Record<string, string> {
    const service = this.viewer as { activeSpace?: () => string };
    const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
    return space && space !== 'default' ? { space } : {};
  }

  /**
   * Feed del audit servido por `GET /api/activity` (contrato C1): lista plana de
   * `ActivityEventView` con actor y hora. Solo si el backend no está disponible
   * (ruta ausente o servicio sin respuesta) se recurre a `/api/notifications`,
   * que existe desde siempre, para que la vista siga teniendo algo que mostrar.
   */
  getActivity(): Observable<ActivityFeed> {
    return this.http.get<ActivityEventList>('/api/activity', { params: this.spaceParams() }).pipe(
      map((raw) => adaptActivity(raw)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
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
    return this.http.get<RawNotifications>('/api/notifications', { params: this.spaceParams() }).pipe(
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

/**
 * El backend no está disponible: la ruta no existe (backend anterior a C1), el
 * servicio no responde (503) o no hay conexión (0). Cualquier otro fallo es un
 * problema del backend y se propaga como problema RFC 9457.
 */
function isBackendUnavailable(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse)) return false;
  return error.status === 404 || error.status === 503 || error.status === 0;
}
