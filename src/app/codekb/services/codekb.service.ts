import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import { parseProblem } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import {
  adaptCodekbFile,
  adaptCodekbIndex,
  type CodekbFile,
  type CodekbIndex,
  type RawCodekbFile,
  type RawCodekbIndex,
} from '../models/codekb.models';

/**
 * ACL del CodeKB: lista dinámica de proyectos/documentos del espacio activo y
 * lectura confinada de cada Markdown. Los errores se normalizan a RFC 9457.
 */
@Injectable({ providedIn: 'root' })
export class CodekbService {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerDataService);

  private spaceParams(extra: Record<string, string> = {}): Record<string, string> {
    const service = this.viewer as { activeSpace?: () => string };
    const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  getIndex(): Observable<CodekbIndex> {
    return this.http.get<RawCodekbIndex>('/api/codekb', { params: this.spaceParams() }).pipe(
      map((raw) => adaptCodekbIndex(raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  getFile(project: string, path: string): Observable<CodekbFile> {
    return this.http.get<RawCodekbFile>('/api/codekb/file', { params: this.spaceParams({ project, path }) }).pipe(
      map((raw) => adaptCodekbFile(raw, project, path)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }
}

function toProblemError(error: unknown): ViewerProblemError {
  if (error instanceof ViewerProblemError) return error;
  if (error instanceof HttpErrorResponse) {
    return new ViewerProblemError(parseProblem(error.error, error.status));
  }
  return new ViewerProblemError(parseProblem(null, 0));
}
