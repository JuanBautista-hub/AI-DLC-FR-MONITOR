import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { LiveState, LiveStreamEvent } from '../models/live.models';

/**
 * Cliente del monitor en vivo: instantánea por `GET /api/live` y flujo SSE por
 * `GET /api/live/stream`, ambos acotados al proyecto activo (`project`).
 * Las acciones de demo/limpieza usan el token local.
 */
@Injectable({ providedIn: 'root' })
export class LiveService {
  private readonly http = inject(HttpClient);

  private options(project: string): { params?: Record<string, string> } {
    return project ? { params: { project } } : {};
  }

  snapshot(project: string): Observable<LiveState> {
    return this.http.get<LiveState>('/api/live', this.options(project));
  }

  stream(project: string): Observable<LiveStreamEvent> {
    return new Observable<LiveStreamEvent>((subscriber) => {
      if (typeof EventSource === 'undefined') {
        subscriber.error(new Error('El navegador no soporta SSE'));
        return;
      }
      const url = project ? `/api/live/stream?project=${encodeURIComponent(project)}` : '/api/live/stream';
      const source = new EventSource(url);
      source.onopen = () => subscriber.next({ type: 'connection', connected: true });
      source.onerror = () => subscriber.next({ type: 'connection', connected: false });
      source.onmessage = (message: MessageEvent) => {
        try {
          const data = JSON.parse(String(message.data)) as LiveStreamEvent;
          if (data && typeof (data as { type?: unknown }).type === 'string') subscriber.next(data);
        } catch {
          // Evento malformado: se ignora sin romper la suscripción.
        }
      };
      return () => source.close();
    });
  }

  clear(token: string, project: string): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(
      '/api/live/clear',
      {},
      { ...this.options(project), headers: { 'x-viewer-token': token } },
    );
  }

  demo(token: string, project: string): Observable<{ ok: boolean; demo?: boolean }> {
    return this.http.post<{ ok: boolean; demo?: boolean }>(
      '/api/live/demo',
      {},
      {
        ...this.options(project),
        headers: { 'x-viewer-token': token },
      },
    );
  }
}
