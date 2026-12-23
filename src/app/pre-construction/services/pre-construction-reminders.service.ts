import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import {
  Observable,
  Subscription,
  catchError,
  firstValueFrom,
  forkJoin,
  map,
  of,
  shareReplay,
  switchMap,
  throwError,
  timeout,
} from 'rxjs';

import { eventTriggersRefresh, type ViewerEvent } from '../../intents/models/intent-view.models';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import {
  adaptDesignArtifacts,
  adaptRemindersState,
  defaultConfiguration,
  defaultDesignArtifacts,
  isBannerVisible,
  isConstructionState,
  parseProblem,
  type Applicability,
  type DesignArtifact,
  type DesignArtifacts,
  type Problem,
  type Prompts,
  type ReminderConfiguration,
  type ReminderKey,
  type RemindersState,
} from '../models/pre-construction.models';

/** Tiempo máximo de espera de cada llamada HTTP del cliente (BR4.2). */
export const REQUEST_TIMEOUT_MS = 5000;
/** Espera inicial de reconexión SSE; se duplica en cada intento fallido (C2). */
export const SSE_RECONNECT_BASE_MS = 1000;
/** Tope de la espera de reconexión SSE. */
export const SSE_RECONNECT_MAX_MS = 30000;

export type SseConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

/**
 * Estado y ACL de los recordatorios opcionales de Pre-Construction (slice mínimo
 * de U1). Consume `GET /api/pre-construction/reminders|artifacts`, las acciones
 * `POST /api/pre-construction/reminders/...`, el stream SSE nuevo y el SSE/estado
 * existente del visor para detectar la transición del intent a Construction.
 */
@Injectable({ providedIn: 'root' })
export class PreConstructionRemindersService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly viewerData = inject(ViewerDataService);

  private readonly _configuration = signal<ReminderConfiguration>(defaultConfiguration());
  private readonly _applicability = signal<Applicability>({ database: 'not-applicable', uiMockups: 'not-applicable' });
  private readonly _prompts = signal<Prompts>({ database: '', uiMockups: '' });
  private readonly _artifacts = signal<DesignArtifacts>(defaultDesignArtifacts(''));
  private readonly _intent = signal('');
  private readonly _loading = signal(false);
  private readonly _error = signal<Problem | null>(null);
  private readonly _notice = signal<string | null>(null);
  private readonly _inConstruction = signal(false);
  private readonly _connectionState = signal<SseConnectionState>('connecting');

  readonly configuration = this._configuration.asReadonly();
  readonly applicability = this._applicability.asReadonly();
  readonly prompts = this._prompts.asReadonly();
  readonly artifacts = this._artifacts.asReadonly();
  readonly databaseArtifact = computed<DesignArtifact>(() => this._artifacts().database);
  readonly uiMockupsArtifact = computed<DesignArtifact>(() => this._artifacts().uiMockups);
  readonly intent = this._intent.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly notice = this._notice.asReadonly();
  readonly connectionState = this._connectionState.asReadonly();
  readonly bannerVisible = computed(
    () => this._inConstruction() && isBannerVisible(this._configuration(), this._applicability()),
  );

  private token: string | null = null;
  private tokenRequest: Observable<string> | null = null;
  private currentIntent = '';
  private loadGeneration = 0;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private loadSub: Subscription | null = null;
  private intentDetailSub: Subscription | null = null;
  private viewerEventsSub: Subscription | null = null;
  private streamAbort: AbortController | null = null;
  private lastEventId = '';
  private previousSpace = '';
  private stopSpaceListener: (() => void) | null = null;

  constructor() {
    const service = this.viewerData as {
      activeSpace?: () => string;
      onSpaceChange?: (listener: (space: string) => void) => () => void;
    };
    this.previousSpace = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
    if (typeof service.onSpaceChange === 'function') {
      this.stopSpaceListener = service.onSpaceChange((space) => {
        if (!space || space === this.previousSpace) return;
        this.previousSpace = space;
        this.resetForSpaceChange();
      });
    }
  }

  private resetForSpaceChange(): void {
    this.loadGeneration += 1;
    this.abortPreConstructionStream();
    this.loadSub?.unsubscribe();
    this.intentDetailSub?.unsubscribe();
    this.currentIntent = '';
    this.lastEventId = '';
    this._configuration.set(defaultConfiguration());
    this._applicability.set({ database: 'not-applicable', uiMockups: 'not-applicable' });
    this._prompts.set({ database: '', uiMockups: '' });
    this._artifacts.set(defaultDesignArtifacts(''));
    this._intent.set('');
    this._loading.set(false);
    this._error.set(null);
    this._notice.set(null);
    this._inConstruction.set(false);
    this._connectionState.set('disconnected');
  }

  private currentSpace(): string {
    const service = this.viewerData as { activeSpace?: () => string };
    return typeof service.activeSpace === 'function' ? service.activeSpace() : '';
  }

  private spaceParams(extra: Record<string, string | number> = {}): Record<string, string | number> {
    const space = this.currentSpace();
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  private spaceBody(extra: Record<string, unknown> = {}): Record<string, unknown> {
    const space = this.currentSpace();
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  /** Carga el estado del intent seleccionado y abre las suscripciones SSE. */
  load(intentSlug: string): void {
    const slug = typeof intentSlug === 'string' ? intentSlug.trim() : '';
    if (!slug) return;
    const previousIntent = this.currentIntent;
    this.currentIntent = slug;
    const generation = ++this.loadGeneration;
    this._intent.set(slug);
    if (previousIntent && previousIntent !== slug) this._inConstruction.set(false);
    this._loading.set(true);
    this._error.set(null);
    this._notice.set(null);
    this.abortPreConstructionStream();
    this.loadSub?.unsubscribe();
    this.loadSub = this.ensureToken()
      .pipe(
        switchMap((token) =>
          forkJoin({
            reminders: this.http
              .get<unknown>('/api/pre-construction/reminders', {
                params: this.spaceParams({ intent: slug }),
                headers: { 'x-viewer-token': token },
              })
              .pipe(timeout(REQUEST_TIMEOUT_MS)),
            artifacts: this.http
              .get<unknown>('/api/pre-construction/artifacts', {
                params: this.spaceParams({ intent: slug }),
                headers: { 'x-viewer-token': token },
              })
              .pipe(timeout(REQUEST_TIMEOUT_MS)),
          }),
        ),
        catchError((error: unknown) => throwError(() => toProblem(error))),
      )
      .subscribe({
        next: ({ reminders, artifacts }) => {
          if (!this.isCurrent(slug, generation)) return;
          const state = adaptRemindersState(reminders);
          if (state.intent && state.intent !== slug) return;
          this.applyState(state);
          this._artifacts.set(adaptDesignArtifacts(artifacts));
          this._loading.set(false);
          this._error.set(null);
        },
        error: (problem: Problem) => {
          if (!this.isCurrent(slug, generation)) return;
          this._loading.set(false);
          this._error.set(problem);
        },
      });
    this.connectViewerEvents();
    this.connectPreConstructionEvents(slug, generation);
    this.refreshIntentState(slug, generation);
  }

  /** Reintenta la carga del intent seleccionado conservando el último estado válido. */
  retry(): void {
    if (this.currentIntent) this.load(this.currentIntent);
  }

  /** Copia el prompt del recordatorio al portapapeles sin cambiar su status (BR3.2). */
  async copyPrompt(reminder: ReminderKey): Promise<void> {
    const text = this._prompts()[reminder];
    if (!text) {
      this._notice.set(null);
      this._error.set({
        type: 'about:blank',
        title: 'No hay prompt disponible',
        status: 0,
        detail: 'El prompt del recordatorio no está disponible.',
        instance: '',
      });
      return;
    }
    try {
      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
      if (!clipboard || typeof clipboard.writeText !== 'function') {
        throw new Error('El portapapeles no está disponible.');
      }
      await clipboard.writeText(text);
      this._error.set(null);
      this._notice.set(
        reminder === 'database'
          ? 'Prompt de base de datos copiado al portapapeles.'
          : 'Prompt de mockups copiado al portapapeles.',
      );
    } catch (error) {
      this._notice.set(null);
      this._error.set({
        type: 'about:blank',
        title: 'No se pudo copiar el prompt',
        status: 0,
        detail: error instanceof Error ? error.message : 'El portapapeles no está disponible.',
        instance: '',
      });
    }
  }

  /** Marca skipped los recordatorios aplicables; nunca rechaza ni bloquea la transición (BR3.3). */
  async continueToConstruction(): Promise<void> {
    const slug = this.currentIntent;
    const generation = this.loadGeneration;
    if (!slug) return;
    await this.runAction(
      this.actionRequest((token) =>
        this.http.post<unknown>('/api/pre-construction/reminders/continue', this.spaceBody({ intent: slug }), {
          headers: { 'x-viewer-token': token },
        }),
      ),
      slug,
      generation,
    );
  }

  /** No volver a recordar: `enabled: false` sin modificar el status (BR2.4). */
  async disableReminder(reminder: ReminderKey): Promise<void> {
    const slug = this.currentIntent;
    const generation = this.loadGeneration;
    if (!slug) return;
    await this.runAction(
      this.actionRequest((token) =>
        this.http.post<unknown>(
          `/api/pre-construction/reminders/${encodeURIComponent(reminder)}/disable`,
          this.spaceBody({ intent: slug }),
          { params: this.spaceParams({ intent: slug }), headers: { 'x-viewer-token': token } },
        ),
      ),
      slug,
      generation,
    );
  }

  /** Aprobar un recordatorio en drafted para el intent seleccionado (BR2.5). */
  async approveReminder(reminder: ReminderKey): Promise<void> {
    const slug = this.currentIntent;
    const generation = this.loadGeneration;
    if (!slug) return;
    await this.runAction(
      this.actionRequest((token) =>
        this.http.post<unknown>(
          `/api/pre-construction/reminders/${encodeURIComponent(reminder)}/approve`,
          this.spaceBody({ intent: slug }),
          { headers: { 'x-viewer-token': token } },
        ),
      ),
      slug,
      generation,
    );
  }

  ngOnDestroy(): void {
    this.stopSpaceListener?.();
    this.stopSpaceListener = null;
    this.loadGeneration += 1;
    this.clearReconnectTimer();
    this.loadSub?.unsubscribe();
    this.intentDetailSub?.unsubscribe();
    this.viewerEventsSub?.unsubscribe();
    this.abortPreConstructionStream();
  }

  private applyState(state: RemindersState): void {
    this._configuration.set(state.configuration);
    this._applicability.set(state.applicability);
    this._prompts.set(state.prompts);
  }

  private ensureToken(): Observable<string> {
    if (this.token) return of(this.token);
    if (this.tokenRequest) return this.tokenRequest;
    this.tokenRequest = this.http.get<{ token?: string | null }>('/api/overview', { params: this.spaceParams() }).pipe(
      timeout(REQUEST_TIMEOUT_MS),
      map((overview) => {
        const token = overview && typeof overview.token === 'string' ? overview.token : '';
        if (!token) throw new Error('No se pudo obtener el token de sesión del visor.');
        this.token = token;
        return token;
      }),
      catchError((error: unknown) => {
        this.tokenRequest = null;
        return throwError(() => toProblem(error));
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.tokenRequest;
  }

  private actionRequest<T>(build: (token: string) => Observable<T>): Observable<T> {
    return this.ensureToken().pipe(
      switchMap((token) => build(token).pipe(timeout(REQUEST_TIMEOUT_MS))),
      catchError((error: unknown) => throwError(() => toProblem(error))),
    );
  }

  private runAction(observable: Observable<unknown>, slug: string, generation: number): Promise<void> {
    return new Promise<void>((resolve) => {
      observable.subscribe({
        next: (raw) => {
          if (!this.isCurrent(slug, generation)) {
            resolve();
            return;
          }
          this.applyState(adaptRemindersState(raw));
          this._error.set(null);
          resolve();
        },
        error: (problem: Problem) => {
          if (this.isCurrent(slug, generation)) this._error.set(problem);
          resolve();
        },
      });
    });
  }

  private isCurrent(slug: string, generation: number): boolean {
    return this.currentIntent === slug && this.loadGeneration === generation;
  }

  private refreshIntentState(slug: string, generation: number): void {
    if (!slug) return;
    this.intentDetailSub?.unsubscribe();
    this.intentDetailSub = this.viewerData.getIntentState(slug).subscribe({
      next: (detail) => {
        if (this.isCurrent(slug, generation)) this._inConstruction.set(isConstructionState(detail));
      },
      error: () => {
        // Un fallo de lectura del intent no bloquea el banner ni borra el estado previo.
      },
    });
  }

  private connectViewerEvents(): void {
    if (this.viewerEventsSub && !this.viewerEventsSub.closed) return;
    this.viewerEventsSub = this.viewerData.subscribeEvents().subscribe({
      next: (event: ViewerEvent) => {
        if (eventTriggersRefresh(event)) this.refreshIntentState(this.currentIntent, this.loadGeneration);
      },
      error: () => {
        // `EventSource` reconecta por sí mismo; se conserva el último estado válido.
      },
    });
  }

  private connectPreConstructionEvents(slug: string, generation: number): void {
    this.clearReconnectTimer();
    this.abortPreConstructionStream();
    this.reconnectAttempt = 0;
    this.lastEventId = '';
    this._connectionState.set('connecting');
    void this.openPreConstructionStream(slug, generation);
  }

  private async openPreConstructionStream(slug: string, generation: number): Promise<void> {
    if (!this.isCurrent(slug, generation)) return;
    if (typeof fetch !== 'function') {
      this._connectionState.set('disconnected');
      return;
    }
    const controller = new AbortController();
    this.streamAbort = controller;
    this._connectionState.set('connecting');
    try {
      const token = await firstValueFrom(this.ensureToken());
      if (!this.isCurrent(slug, generation) || controller.signal.aborted) return;
      const headers = new Headers({ Accept: 'text/event-stream', 'x-viewer-token': token });
      if (this.lastEventId) headers.set('Last-Event-ID', this.lastEventId);
      const eventParams = new URLSearchParams({ intent: slug });
      const activeSpace = this.currentSpace();
      if (activeSpace && activeSpace !== 'default') eventParams.set('space', activeSpace);
      const response = await fetch(`/api/pre-construction/events?${eventParams.toString()}`, {
        method: 'GET',
        headers,
        credentials: 'same-origin',
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error(`Stream SSE respondió ${response.status || 'sin cuerpo'}.`);
      this.reconnectAttempt = 0;
      await this.readEventStream(response.body, slug, generation, controller.signal);
      if (!controller.signal.aborted && this.isCurrent(slug, generation)) throw new Error('El stream SSE terminó.');
    } catch {
      if (controller.signal.aborted || !this.isCurrent(slug, generation)) return;
      this.streamAbort = null;
      this._connectionState.set('reconnecting');
      this.scheduleReconnect(slug, generation);
    }
  }

  private async readEventStream(
    body: ReadableStream<Uint8Array>,
    slug: string,
    generation: number,
    signal: AbortSignal,
  ): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let eventName = '';
    let data: string[] = [];
    const dispatch = (): void => {
      if (data.length) this.applyStreamEvent(eventName || 'message', data.join('\n'), slug, generation);
      eventName = '';
      data = [];
    };
    try {
      while (!signal.aborted && this.isCurrent(slug, generation)) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf('\n');
        while (boundary >= 0) {
          const line = buffer.slice(0, boundary).replace(/\r$/, '');
          buffer = buffer.slice(boundary + 1);
          if (!line) dispatch();
          else if (line.startsWith(':')) {
            /* heartbeat */
          } else {
            const colon = line.indexOf(':');
            const field = colon < 0 ? line : line.slice(0, colon);
            const valueText = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
            if (field === 'id' && !valueText.includes('\0')) this.lastEventId = valueText;
            else if (field === 'event') eventName = valueText;
            else if (field === 'data') data.push(valueText);
          }
          boundary = buffer.indexOf('\n');
        }
      }
    } finally {
      try {
        await reader.cancel();
      } catch {
        /* el stream ya terminó */
      }
    }
  }

  private applyStreamEvent(eventName: string, raw: string, slug: string, generation: number): void {
    if (!this.isCurrent(slug, generation)) return;
    let payload: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      payload = parsed as Record<string, unknown>;
    } catch {
      return;
    }
    const payloadEvent = typeof payload['event'] === 'string' ? payload['event'] : '';
    const type = eventName === 'message' ? payloadEvent : eventName;
    if (type === 'reminders') {
      const state = adaptRemindersState(payload);
      if (state.intent && state.intent !== slug) return;
      this.applyState(state);
      this._error.set(null);
    } else if (type === 'artifacts') {
      const artifacts = adaptDesignArtifacts(payload['artifacts'] ?? payload);
      if (artifacts.intent && artifacts.intent !== slug) return;
      this._artifacts.set(artifacts);
    } else return;
    this._connectionState.set('connected');
  }

  private scheduleReconnect(slug: string, generation: number): void {
    if (!this.isCurrent(slug, generation)) return;
    this.clearReconnectTimer();
    const delay = Math.min(SSE_RECONNECT_BASE_MS * 2 ** this.reconnectAttempt, SSE_RECONNECT_MAX_MS);
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.isCurrent(slug, generation)) return;
      this._connectionState.set('connecting');
      void this.openPreConstructionStream(slug, generation);
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer === null) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private abortPreConstructionStream(): void {
    const controller = this.streamAbort;
    this.streamAbort = null;
    controller?.abort();
  }
}

function isProblem(value: unknown): value is Problem {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record['type'] === 'string' &&
    typeof record['title'] === 'string' &&
    typeof record['status'] === 'number' &&
    typeof record['detail'] === 'string' &&
    typeof record['instance'] === 'string'
  );
}

function toProblem(error: unknown): Problem {
  if (isProblem(error)) return error;
  if (error instanceof HttpErrorResponse) return parseProblem(error.error, error.status);
  if (error && typeof error === 'object' && (error as { name?: unknown }).name === 'TimeoutError') {
    return {
      type: 'about:blank',
      title: 'Tiempo de espera agotado',
      status: 0,
      detail: 'La API tardó más de 5 s en responder.',
      instance: '',
    };
  }
  if (error instanceof Error) {
    return {
      type: 'about:blank',
      title: 'No se pudo conectar con la API',
      status: 0,
      detail: error.message,
      instance: '',
    };
  }
  return parseProblem(null, 0);
}
