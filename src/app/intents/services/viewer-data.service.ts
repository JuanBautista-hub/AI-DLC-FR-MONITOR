import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';

import {
  adaptDocument,
  adaptIntentDetail,
  adaptIntentList,
  adaptStageFiles,
  documentKindFromPath,
  isSafeDocumentPath,
  parseProblem,
  type DocumentView,
  type IntentDetail,
  type IntentView,
  type RawDocument,
  type RawIntentDetail,
  type RawOverview,
  type RawStageFiles,
  type StageArtifact,
  type ViewerEvent,
  type ViewerProblem,
} from '../models/intent-view.models';

/**
 * Anti-corruption layer entre la API del backend y la UI.
 * Adapta `/api/overview`, `/api/intent` y `/api/events` a los view models
 * compartidos (contrato C3) y propaga errores tipados (RFC 9457).
 */
@Injectable({ providedIn: 'root' })
export class ViewerDataService {
  private readonly http = inject(HttpClient);

  /** Lista de intents con su estado real reconciliado. */
  getIntents(): Observable<IntentView[]> {
    return this.http.get<RawOverview>('/api/overview').pipe(
      map((overview) => adaptIntentList(overview)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /** Estado reconciliado (etapas + etapa activa real) de un intent. */
  getIntentState(id: string): Observable<IntentDetail> {
    return this.http.get<RawIntentDetail>('/api/intent', { params: { name: id } }).pipe(
      map((raw) => adaptIntentDetail(raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /** Suscripción SSE a `/api/events`; se cierra al cancelar la suscripción. */
  subscribeEvents(): Observable<ViewerEvent> {
    return new Observable<ViewerEvent>((subscriber) => {
      if (typeof EventSource === 'undefined') {
        subscriber.error(
          new ViewerProblemError({ type: 'about:blank', title: 'El navegador no soporta SSE', status: 0 }),
        );
        return;
      }

      const source = new EventSource('/api/events');
      source.onmessage = (message: MessageEvent) => {
        try {
          const data = JSON.parse(String(message.data)) as ViewerEvent;
          if (data && typeof data.type === 'string') subscriber.next(data);
        } catch {
          // Evento malformado: se ignora para no romper la suscripción.
        }
      };
      source.onerror = () => {
        // `EventSource` reintenta por sí mismo; no cerramos el flujo.
      };

      return () => source.close();
    });
  }

  /** Artefactos de una etapa (`GET /api/stage`), ordenados por el backend. */
  getStageFiles(intent: string, phase: string, stage: string): Observable<StageArtifact[]> {
    return this.http.get<RawStageFiles>('/api/stage', { params: { intent, phase, stage } }).pipe(
      map((raw) => adaptStageFiles(raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /**
   * Documento de texto (`GET /api/file`) con tipo inferido. Las rutas fuera de
   * la raíz AI-DLC se rechazan sin llamar a la API (NFR4.3).
   */
  getDocument(path: string): Observable<DocumentView> {
    if (!isSafeDocumentPath(path)) {
      return throwError(
        () =>
          new ViewerProblemError({
            type: 'about:blank',
            title: 'Ruta de documento no permitida',
            status: 400,
          }),
      );
    }

    const kind = documentKindFromPath(path);
    if (kind === 'image' || kind === 'html') {
      return of({ path, content: '', kind });
    }

    return this.http.get<RawDocument>('/api/file', { params: { path } }).pipe(
      map((raw) => adaptDocument(path, raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /** Guarda con el token local y la versión leída para detectar conflictos. */
  saveDocument(path: string, content: string, baseMtime: number): Observable<number> {
    if (!isSafeDocumentPath(path)) {
      return throwError(
        () => new ViewerProblemError({ type: 'about:blank', title: 'Ruta de documento no permitida', status: 400 }),
      );
    }
    return this.http.get<{ token?: string | null }>('/api/overview').pipe(
      switchMap(({ token }) => {
        if (!token)
          return throwError(
            () =>
              new ViewerProblemError({
                type: 'about:blank',
                title: 'No se pudo obtener el token de edición',
                status: 403,
              }),
          );
        return this.http.put<{ mtimeMs: number }>(
          '/api/file',
          { content, baseMtime },
          {
            params: { path },
            headers: { 'x-viewer-token': token },
          },
        );
      }),
      map((result) => result.mtimeMs),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  private readonly drafts = new Map<string, { content: string; baseMtime: number; error?: string }>();

  /** Borrador sin guardar de un documento; sobrevive al cierre del visor. */
  getDraft(path: string): { content: string; baseMtime: number; error?: string } | null {
    return this.drafts.get(path) ?? null;
  }

  /** Conserva el borrador del documento mientras la persona edita. */
  setDraft(path: string, content: string, baseMtime: number): void {
    this.drafts.set(path, { content, baseMtime });
  }

  /** Registra el último fallo de guardado para avisar al reabrir el documento. */
  setDraftError(path: string, error: string): void {
    const draft = this.drafts.get(path);
    if (draft) this.drafts.set(path, { ...draft, error });
  }

  /** Descarta el borrador: guardado correcto o cancelación explícita. */
  clearDraft(path: string): void {
    this.drafts.delete(path);
  }
}

/** Error tipado de la API: envuelve el problema RFC 9457 normalizado. */
export class ViewerProblemError extends Error {
  constructor(readonly problem: ViewerProblem) {
    super(problem.detail || problem.title);
    this.name = 'ViewerProblemError';
  }
}

function toProblemError(error: unknown): ViewerProblemError {
  if (error instanceof ViewerProblemError) return error;
  if (error instanceof HttpErrorResponse) {
    return new ViewerProblemError(parseProblem(error.error, error.status));
  }
  return new ViewerProblemError(parseProblem(null, 0));
}
