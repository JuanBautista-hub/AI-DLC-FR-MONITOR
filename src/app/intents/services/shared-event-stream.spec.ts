import { SharedEventStream, type EventSourcePort } from './shared-event-stream';

describe('SharedEventStream', () => {
  let stream: SharedEventStream;
  let sources: (EventSourcePort & { closed: boolean; url: string })[];
  beforeEach(() => {
    sources = [];
    stream = new SharedEventStream('default', (url) => {
      const source = {
        url,
        closed: false,
        onmessage: null,
        onopen: null,
        onerror: null,
        close() {
          this.closed = true;
        },
      };
      sources.push(source);
      return source;
    });
  });
  afterEach(() => stream.destroy());

  it('comparte la conexión y cierra solo al último consumidor', () => {
    const one = stream.events.subscribe();
    const two = stream.events.subscribe();
    expect(sources.length).toBe(1);
    one.unsubscribe();
    expect(sources[0].closed).toBeFalse();
    two.unsubscribe();
    expect(sources[0].closed).toBeTrue();
  });

  it('ignora callbacks tardíos al cambiar space y no reabre sin consumidores', () => {
    const received: unknown[] = [];
    const subscription = stream.events.subscribe((event) => received.push(event));
    const stale = sources[0].onmessage;
    stream.setSpace('beta');
    expect(sources[0].closed).toBeTrue();
    expect(sources[1].url).toBe('/api/events?space=beta');
    stale?.({ data: '{"type":"change"}' });
    expect(received).toEqual([]);
    subscription.unsubscribe();
    stream.setSpace('gamma');
    expect(sources.length).toBe(2);
  });

  it('no termina por mensajes inválidos ni errores recuperables', () => {
    const received: unknown[] = [];
    const subscription = stream.events.subscribe((event) => received.push(event));
    sources[0].onmessage?.({ data: '{invalid' });
    sources[0].onmessage?.({ data: '{"time":1}' });
    sources[0].onerror?.();
    sources[0].onmessage?.({ data: '{"type":"change"}' });
    expect(received).toEqual([{ type: 'change' }]);
    expect(sources[0].closed).toBeFalse();
    subscription.unsubscribe();
  });

  it('notifica apertura y reconexión sin repetir mensajes a nuevos consumidores', () => {
    const openings: unknown[] = [];
    const opened = stream.openings.subscribe((event) => openings.push(event));
    sources[0].onopen?.();
    sources[0].onerror?.();
    sources[0].onopen?.();
    expect(openings).toEqual([
      { space: 'default', reconnected: false },
      { space: 'default', reconnected: true },
    ]);
    sources[0].onmessage?.({ data: '{"type":"agent","event":"output","data":"salida"}' });
    const received: unknown[] = [];
    const late = stream.events.subscribe((event) => received.push(event));
    expect(received).toEqual([]);
    late.unsubscribe();
    opened.unsubscribe();
    expect(sources[0].closed).toBeTrue();
  });

  it('destruye el propietario, completa consumidores y no permite reabrirlo', () => {
    const completed = jasmine.createSpy('completed');
    stream.events.subscribe({ complete: completed });
    stream.openings.subscribe({ complete: completed });
    stream.destroy();
    expect(sources[0].closed).toBeTrue();
    expect(completed).toHaveBeenCalledTimes(2);
    stream.events.subscribe({ complete: completed });
    stream.setSpace('beta');
    stream.destroy();
    expect(sources.length).toBe(1);
    expect(completed).toHaveBeenCalledTimes(3);
  });
});
