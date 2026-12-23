import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';

import {
  adaptDocument,
  adaptIntentDetail,
  adaptIntentList,
  adaptSpaces,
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
  type RawSpaces,
  type RawStageFiles,
  type SpaceView,
  type StageArtifact,
  type ViewerEvent,
  type ViewerProblem,
} from '../models/intent-view.models';

export const DEFAULT_SPACE = 'default';
export const ACTIVE_SPACE_STORAGE_KEY = 'aidlc-viewer.space';

function normalizeSpace(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : '';
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(text) && !text.includes('..') ? text : DEFAULT_SPACE;
}

function initialSpace(): string {
  try {
    return normalizeSpace(globalThis.localStorage?.getItem(ACTIVE_SPACE_STORAGE_KEY));
  } catch {
    return DEFAULT_SPACE;
  }
}

function pathSpace(path: string): string {
  const normalized = path.replace(/\\/g, '/').replace(/^\/+/, '');
  const pattern = /(?:^|\/)spaces\/([^/]+)\//;
  const match = pattern.exec(normalized);
  return match ? match[1] : '';
}

/**
 * Anti-corruption layer entre la API del backend y la UI.
 * Adapta `/api/overview`, `/api/intent` y `/api/events` a los view models
 * compartidos (contrato C3) y propaga errores tipados (RFC 9457).
 */
@Injectable({ providedIn: 'root' })
export class ViewerDataService {
  private readonly http = inject(HttpClient);
  private readonly _activeSpace = signal<string>(initialSpace());
  private readonly spaceListeners = new Set<(space: string) => void>();

  readonly activeSpace = this._activeSpace.asReadonly();

  /** Lista de spaces disponibles bajo aidlc/spaces/. */
  getSpaces(): Observable<SpaceView[]> {
    return this.http.get<RawSpaces>('/api/spaces').pipe(
      map((raw) => adaptSpaces(raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /** Cambia el space activo y lo persiste para recargas páginas. */
  setActiveSpace(space: string): void {
    const value = normalizeSpace(space);
    const changed = value !== this._activeSpace();
    this._activeSpace.set(value);
    try {
      globalThis.localStorage?.setItem(ACTIVE_SPACE_STORAGE_KEY, value);
    } catch {
      /* localStorage no disponible */
    }
    if (changed) {
      for (const listener of [...this.spaceListeners]) listener(value);
    }
  }

  /** Notifica cambios de space sin depender del scheduler de Angular. */
  onSpaceChange(listener: (space: string) => void): () => void {
    this.spaceListeners.add(listener);
    return () => this.spaceListeners.delete(listener);
  }

  /** Parámetros comunes: incluye `space` cuando no es el default histórico. */
  private withSpace(extra: Record<string, string> = {}): Record<string, string> {
    const space = this._activeSpace();
    return space && space !== DEFAULT_SPACE ? { ...extra, space } : extra;
  }

  /** Lista de intents con su estado real reconciliado. */
  getIntents(): Observable<IntentView[]> {
    return this.http.get<RawOverview>('/api/overview', { params: this.withSpace() }).pipe(
      map((overview) => adaptIntentList(overview)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /** Estado reconciliado (etapas + etapa activa real) de un intent. */
  getIntentState(id: string): Observable<IntentDetail> {
    return this.http.get<RawIntentDetail>('/api/intent', { params: this.withSpace({ name: id }) }).pipe(
      map((raw) => adaptIntentDetail(raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  /** Suscripción SSE a `/api/events`; reconecta automáticamente al cambiar de space. */
  subscribeEvents(): Observable<ViewerEvent> {
    return new Observable<ViewerEvent>((subscriber) => {
      if (typeof EventSource === 'undefined') {
        subscriber.error(
          new ViewerProblemError({ type: 'about:blank', title: 'El navegador no soporta SSE', status: 0 }),
        );
        return;
      }
      let source: EventSource | null = null;
      const open = (space: string): void => {
        source?.close();
        const url = space && space !== DEFAULT_SPACE ? `/api/events?space=${encodeURIComponent(space)}` : '/api/events';
        source = new EventSource(url);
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
      };
      open(this._activeSpace());
      const listener = (space: string) => open(space);
      this.spaceListeners.add(listener);
      return () => {
        this.spaceListeners.delete(listener);
        source?.close();
      };
    });
  }

  /** Artefactos de una etapa (`GET /api/stage`), ordenados por el backend. */
  getStageFiles(intent: string, phase: string, stage: string): Observable<StageArtifact[]> {
    return this.http.get<RawStageFiles>('/api/stage', { params: this.withSpace({ intent, phase, stage }) }).pipe(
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
    const owner = pathSpace(path);
    if (owner && owner !== this._activeSpace()) {
      return throwError(
        () =>
          new ViewerProblemError({
            type: 'about:blank',
            title: 'El documento pertenece a otro espacio',
            status: 400,
          }),
      );
    }

    const kind = documentKindFromPath(path);
    if (kind === 'image' || kind === 'html') {
      return of({ path, content: '', kind });
    }

    return this.http.get<RawDocument>('/api/file', { params: this.withSpace({ path }) }).pipe(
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
    const owner = pathSpace(path);
    if (owner && owner !== this._activeSpace()) {
      return throwError(
        () =>
          new ViewerProblemError({
            type: 'about:blank',
            title: 'El documento pertenece a otro espacio',
            status: 400,
          }),
      );
    }
    return this.http.get<{ token?: string | null }>('/api/overview', { params: this.withSpace() }).pipe(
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
            params: this.withSpace({ path }),
            headers: { 'x-viewer-token': token },
          },
        );
      }),
      map((result) => result.mtimeMs),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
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
