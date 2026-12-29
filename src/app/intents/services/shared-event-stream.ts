import { Observable, Subject } from 'rxjs';
import type { ViewerEvent } from '../models/intent-view.models';

export interface EventSourcePort {
  onmessage: { handle(event: { data: string }): void }['handle'] | null;
  onopen: { handle(event?: Event): void }['handle'] | null;
  onerror: { handle(event?: Event): void }['handle'] | null;
  close(): void;
}

export interface EventStreamOpening {
  space: string;
  reconnected: boolean;
}

/** Un transporte por propietario/space; sin replay de mensajes, incluida la salida PTY. */
export class SharedEventStream {
  private source: EventSourcePort | null = null;
  private consumers = 0;
  private destroyed = false;
  private readonly messages = new Subject<ViewerEvent>();
  private readonly opened = new Subject<EventStreamOpening>();
  readonly events = this.observe(this.messages);
  readonly openings = this.observe(this.opened);

  constructor(
    private space: string,
    private readonly createSource: (url: string) => EventSourcePort,
  ) {}

  private observe<T>(subject: Subject<T>): Observable<T> {
    return new Observable<T>((subscriber) => {
      if (this.destroyed) {
        subscriber.complete();
        return;
      }
      const subscription = subject.subscribe(subscriber);
      this.consumers++;
      try {
        this.connect();
      } catch (error) {
        subscriber.error(error);
      }
      return () => {
        subscription.unsubscribe();
        if (--this.consumers === 0) this.disconnect();
      };
    });
  }

  private connect(): void {
    if (this.source || this.destroyed || this.consumers === 0) return;
    const url = this.space === 'default' ? '/api/events' : `/api/events?space=${encodeURIComponent(this.space)}`;
    const source = this.createSource(url);
    this.source = source;
    let hasOpened = false;
    source.onmessage = ({ data }) => {
      if (this.source !== source) return;
      try {
        const event = JSON.parse(data) as ViewerEvent;
        if (event && typeof event.type === 'string') this.messages.next(event);
      } catch {
        // Un mensaje inválido no termina las suscripciones.
      }
    };
    source.onopen = () => {
      if (this.source !== source) return;
      this.opened.next({ space: this.space, reconnected: hasOpened });
      hasOpened = true;
    };
    source.onerror = () => {
      // EventSource conserva su reconexión nativa; no cerrar en errores recuperables.
    };
  }

  private disconnect(): void {
    const source = this.source;
    this.source = null; // Invalida incluso callbacks ya encolados antes de close().
    if (!source) return;
    source.onmessage = null;
    source.onopen = null;
    source.onerror = null;
    source.close();
  }

  setSpace(space: string): void {
    if (space === this.space || this.destroyed) return;
    this.space = space;
    this.disconnect();
    try {
      this.connect();
    } catch (error) {
      this.messages.error(error);
      this.opened.error(error);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.disconnect();
    this.messages.complete();
    this.opened.complete();
  }
}
