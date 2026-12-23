import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import { parseProblem, type ViewerEvent } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import {
  adaptApprovalHistory,
  adaptApprovalList,
  type ApprovalHistory,
  type ApprovalView,
  type RawApproval,
  type RawApprovalHistory,
  type RawApprovalList,
} from '../models/approval-view.models';

/**
 * ACL de la vista de aprobaciones (U3). Lee las pendientes de
 * `GET /api/approvals` y el historial de `GET /api/approvals/history`
 * (contrato C1), y reutiliza la suscripción SSE de `ViewerDataService`
 * (contrato C2) para refrescar sin recargar la página. Los errores de la API
 * se propagan tipados según RFC 9457, como en U1.
 */
@Injectable({ providedIn: 'root' })
export class ApprovalsDataService {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerDataService);

  private spaceParams(extra: Record<string, string> = {}): Record<string, string> {
    const service = this.viewer as { activeSpace?: () => string };
    const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  /** Aprobaciones pendientes: las que siguen sin decidir. */
  getPendingApprovals(): Observable<ApprovalView[]> {
    return this.http.get<RawApprovalList>('/api/approvals', { params: this.spaceParams() }).pipe(
      map((raw) => adaptApprovalList({ approvals: pendingOnly(raw) })),
      catchError((error: unknown) => throwError(() => toApprovalsError(error))),
    );
  }

  /** Tramo del historial de decisiones (`limit`/`offset`), con el total pendiente. */
  getApprovalHistory(limit: number, offset: number): Observable<ApprovalHistory> {
    return this.http
      .get<RawApprovalHistory>('/api/approvals/history', {
        params: this.spaceParams({ limit: String(limit), offset: String(offset) }),
      })
      .pipe(
        map((raw) => adaptApprovalHistory(raw)),
        catchError((error: unknown) => throwError(() => toApprovalsError(error))),
      );
  }

  /** Eventos SSE del visor (C2), reutilizando la conexión de U1. */
  subscribeEvents(): Observable<ViewerEvent> {
    return this.viewer.subscribeEvents();
  }
}

/** Solo las aprobaciones con `status === 'pending'` de la respuesta cruda. */
function pendingOnly(raw: RawApprovalList | null | undefined): RawApproval[] {
  const items = raw?.approvals;
  if (!Array.isArray(items)) return [];
  return items.filter((item): item is RawApproval => item !== null && item !== undefined && item.status === 'pending');
}

function toApprovalsError(error: unknown): ViewerProblemError {
  if (error instanceof ViewerProblemError) return error;
  if (error instanceof HttpErrorResponse) {
    return new ViewerProblemError(parseProblem(error.error, error.status));
  }
  return new ViewerProblemError(parseProblem(null, 0));
}
