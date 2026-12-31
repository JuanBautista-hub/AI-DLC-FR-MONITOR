import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  EMPTY,
  Observable,
  auditTime,
  catchError,
  concat,
  exhaustMap,
  filter,
  finalize,
  map,
  merge,
  of,
  share,
  shareReplay,
  throwError,
} from 'rxjs';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import type { EventStreamOpening } from '../../intents/services/shared-event-stream';
import type { ViewerEvent } from '../../intents/models/intent-view.models';
import {
  adaptAgentState,
  adaptFiles,
  adaptTerminalSessionInfo,
  classifyTerminalError,
  type AgentState,
  type StartSessionResult,
  type StopSessionResult,
  type TerminalConnectionMessage,
  type TerminalFile,
  type TerminalProblem,
  type TerminalSessionInfo,
  type TerminalStreamEvent,
} from './terminal-api.models';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/**
 * Adaptador Angular del contrato HTTP/SSE de la terminal. Reutiliza la conexión
 * SSE compartida de ViewerDataService, deduplica re-consultas de estado y
 * normaliza los errores RFC 9457 a problemas de dominio sin exponer cuerpos crudos.
 */
@Injectable({ providedIn: 'root' })
export class TerminalApiClient {
  private readonly http = inject(HttpClient);
  private readonly viewerData = inject(ViewerDataService);
  readonly slowNoticeMs = 5000;
  private inFlightState: Observable<AgentState> | null = null;

  getState(): Observable<AgentState> {
    if (this.inFlightState) return this.inFlightState;
    const request$ = this.http.get<unknown>('/api/agent').pipe(
      map((raw) => adaptAgentState(raw)),
      catchError((failure) => throwError(() => classifyTerminalError(failure, 'state'))),
      finalize(() => {
        this.inFlightState = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.inFlightState = request$;
    return request$;
  }

  getFiles(): Observable<TerminalFile[]> {
    return this.http.get<unknown>('/api/agent/files').pipe(
      map((raw) => adaptFiles(asRecord(raw)['files'])),
      catchError((failure) => throwError(() => classifyTerminalError(failure, 'files'))),
    );
  }

  start(
    command: string,
    token: string,
    dimensions: { cols?: number; rows?: number } = {},
  ): Observable<StartSessionResult> {
    const body: Record<string, unknown> = { command };
    if (dimensions.cols !== undefined) body['cols'] = dimensions.cols;
    if (dimensions.rows !== undefined) body['rows'] = dimensions.rows;
    return this.http.post<unknown>('/api/agent/start', body, { headers: this.writeHeaders(token) }).pipe(
      map((raw) => this.adaptStart(raw)),
      catchError((failure) => throwError(() => classifyTerminalError(failure, 'start'))),
    );
  }

  input(data: string, token: string): Observable<void> {
    return this.http.post<unknown>('/api/agent/input', { data }, { headers: this.writeHeaders(token) }).pipe(
      map(() => undefined),
      catchError((failure) => throwError(() => classifyTerminalError(failure, 'input'))),
    );
  }

  resize(cols: number, rows: number, token: string): Observable<TerminalSessionInfo> {
    return this.http.post<unknown>('/api/agent/resize', { cols, rows }, { headers: this.writeHeaders(token) }).pipe(
      map((raw) => adaptTerminalSessionInfo(asRecord(raw)['info'])),
      catchError((failure) => throwError(() => classifyTerminalError(failure, 'resize'))),
    );
  }

  stop(token: string): Observable<StopSessionResult> {
    return this.http.post<unknown>('/api/agent/stop', {}, { headers: this.writeHeaders(token) }).pipe(
      map((raw) => {
        const source = asRecord(raw);
        return { ok: source['ok'] === true, info: adaptTerminalSessionInfo(source['info']) };
      }),
      catchError((failure) => throwError(() => classifyTerminalError(failure, 'stop'))),
    );
  }

  /**
   * Flujo único de conexión: eventos SSE inmediatos y re-consultas de estado
   * agrupadas cada 150 ms, deduplicadas mientras hay una petición en vuelo.
   */
  observe(): Observable<TerminalConnectionMessage> {
    const events$ = this.rawEvents().pipe(share());
    const eventMessages$ = events$.pipe(map((event) => ({ kind: 'event', event }) as TerminalConnectionMessage));
    const eventRefresh$ = events$.pipe(
      auditTime(150),
      map(() => undefined),
    );
    const reconnect$ = this.openings().pipe(
      filter((opening) => !!opening && opening.reconnected === true),
      map(() => undefined),
    );
    const refreshMessages$ = merge(eventRefresh$, reconnect$).pipe(
      exhaustMap(() =>
        concat(
          of({ kind: 'refresh-start' } as TerminalConnectionMessage),
          this.getState().pipe(
            map((state) => ({ kind: 'state', state }) as TerminalConnectionMessage),
            catchError((problem: TerminalProblem) =>
              of({ kind: 'refresh-error', problem } as TerminalConnectionMessage),
            ),
          ),
        ),
      ),
    );
    return merge(eventMessages$, refreshMessages$);
  }

  /** Programa el aviso de espera de 5 s; devuelve la función para cancelarlo. */
  scheduleSlowNotice(onSlow: () => void, timeoutMs: number = this.slowNoticeMs): () => void {
    const id = setTimeout(() => onSlow(), timeoutMs);
    return () => clearTimeout(id);
  }

  private writeHeaders(token: string): Record<string, string> {
    return { 'x-viewer-token': token };
  }

  private adaptStart(raw: unknown): StartSessionResult {
    const source = asRecord(raw);
    return { ok: source['ok'] === true, info: adaptTerminalSessionInfo(source['info']) };
  }

  private rawEvents(): Observable<TerminalStreamEvent> {
    return this.viewerData.subscribeEvents().pipe(
      filter((event): event is ViewerEvent => !!event && typeof event.type === 'string'),
      map((event) => this.toStreamEvent(event)),
      filter((event): event is TerminalStreamEvent => event !== null),
    );
  }

  private openings(): Observable<EventStreamOpening> {
    if (typeof this.viewerData.subscribeEventOpenings !== 'function') return EMPTY;
    return this.viewerData.subscribeEventOpenings();
  }

  private toStreamEvent(event: ViewerEvent): TerminalStreamEvent | null {
    if (event.type === 'change') return { kind: 'refresh' };
    if (event.type !== 'agent') return null;
    const inner = event['event'];
    if (inner === 'data') {
      const data = event['data'];
      return typeof data === 'string' ? { kind: 'data', data } : { kind: 'refresh' };
    }
    if (inner === 'state') {
      const info = event['info'];
      return info && typeof info === 'object'
        ? { kind: 'state', info: adaptTerminalSessionInfo(info) }
        : { kind: 'refresh' };
    }
    if (inner === 'files') {
      const files = event['files'];
      return Array.isArray(files) ? { kind: 'files', files: adaptFiles(files) } : { kind: 'refresh' };
    }
    if (inner === 'edited') return { kind: 'refresh' };
    return null;
  }
}
