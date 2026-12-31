import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { signal } from '@angular/core';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { TerminalApiClient } from './terminal-api-client.service';
import { TERMINAL_COPY, type TerminalConnectionMessage, type TerminalProblem } from './terminal-api.models';
import type { EventStreamOpening } from '../../intents/services/shared-event-stream';

describe('TerminalApiClient', () => {
  let client: TerminalApiClient;
  let http: HttpTestingController;
  let events$: Subject<{ type: string; [key: string]: unknown }>;
  let openings$: Subject<EventStreamOpening>;
  let viewer: {
    subscribeEvents: jasmine.Spy;
    subscribeEventOpenings: jasmine.Spy;
    activeSpace: ReturnType<typeof signal<string>>;
  };

  const rawState = {
    info: { available: true, running: false, cwd: 'C:/p', pid: null, cols: 100, rows: 30, command: '' },
    buffer: 'inicial',
    files: [{ path: 'a.md', name: 'a.md' }],
    metrics: { cpuPct: null, ramPct: 50, collectedAt: '2026-01-01T00:00:00Z', available: true },
    context: { intent: 'int', phase: 'INCEPTION', stage: 'user-stories', status: 'Running', contextState: 'ok' },
    gates: [],
    gateState: 'ok',
  };

  beforeEach(() => {
    events$ = new Subject();
    openings$ = new Subject();
    viewer = {
      subscribeEvents: jasmine.createSpy('subscribeEvents').and.returnValue(events$.asObservable()),
      subscribeEventOpenings: jasmine.createSpy('subscribeEventOpenings').and.returnValue(openings$.asObservable()),
      activeSpace: signal('default'),
    };
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ViewerDataService, useValue: viewer }],
    });
    client = TestBed.inject(TerminalApiClient);
    http = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    http.match(() => true).forEach((request) => request.flush({}));
    http.verify();
  });

  it('GET /api/agent adapta el estado extendido y clasifica errores de conexión', () => {
    let state: unknown;
    client.getState().subscribe((value) => (state = value));
    const request = http.expectOne('/api/agent');
    expect(request.request.method).toBe('GET');
    request.flush(rawState);
    expect((state as { buffer: string }).buffer).toBe('inicial');

    let problem: TerminalProblem | undefined;
    client.getState().subscribe({ error: (error) => (problem = error) });
    http.expectOne('/api/agent').error(new ProgressEvent('error'));
    expect(problem?.type).toBe('connection');
    expect(problem?.message).toBe(TERMINAL_COPY.connection);
  });

  it('GET /api/agent deduplica peticiones en vuelo y permite una nueva tras completar', () => {
    const first: unknown[] = [];
    const second: unknown[] = [];
    client.getState().subscribe((value) => first.push(value));
    client.getState().subscribe((value) => second.push(value));
    const request = http.expectOne('/api/agent');
    expect(http.match('/api/agent').length).toBe(0);
    request.flush(rawState);
    expect(first.length).toBe(1);
    expect(second.length).toBe(1);

    client.getState().subscribe();
    http.expectOne('/api/agent').flush(rawState);
  });

  it('GET /api/agent/files devuelve la lista adaptada', () => {
    let files: unknown;
    client.getFiles().subscribe((value) => (files = value));
    const request = http.expectOne('/api/agent/files');
    expect(request.request.method).toBe('GET');
    request.flush({ files: [{ path: 'a.md', name: 'a.md' }, { path: 9 }] });
    expect(files).toEqual([{ path: 'a.md', name: 'a.md' }]);
  });

  it('start envía comando, dimensiones y token, y clasifica allowlist y PTY', () => {
    let result: unknown;
    client.start('opencode', 'tok', { cols: 90, rows: 25 }).subscribe((value) => (result = value));
    const request = http.expectOne('/api/agent/start');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ command: 'opencode', cols: 90, rows: 25 });
    expect(request.request.headers.get('x-viewer-token')).toBe('tok');
    request.flush({ ok: true, info: { available: true, running: true, cwd: 'C:/p', cols: 90, rows: 25 } });
    expect((result as { info: { running: boolean } }).info.running).toBeTrue();

    let allowlist: TerminalProblem | undefined;
    client.start('rm -rf', 'tok').subscribe({ error: (error) => (allowlist = error) });
    http.expectOne('/api/agent/start').flush(
      {
        type: '/problems/launcher-not-allowed',
        title: 'Lanzador no permitido',
        status: 400,
        detail: TERMINAL_COPY.allowlist,
        instance: '/api/agent/start',
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(allowlist?.type).toBe('allowlist');
    expect(allowlist?.message).toBe(TERMINAL_COPY.allowlist);

    let invalid: TerminalProblem | undefined;
    client.start('opencode', 'tok').subscribe({ error: (error) => (invalid = error) });
    http.expectOne('/api/agent/start').flush(
      {
        type: '/problems/invalid-request',
        title: 'Solicitud no válida',
        status: 400,
        detail: 'El cuerpo de la petición no es un JSON válido o supera el límite permitido.',
        instance: '/api/agent/start',
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(invalid?.type).toBe('unknown');
    expect(invalid?.message).toBe('El cuerpo de la petición no es un JSON válido o supera el límite permitido.');

    let sessionStart: TerminalProblem | undefined;
    client.start('opencode', 'tok').subscribe({ error: (error) => (sessionStart = error) });
    http
      .expectOne('/api/agent/start')
      .flush({ detail: TERMINAL_COPY.sessionStart }, { status: 501, statusText: 'Not Implemented' });
    expect(sessionStart?.type).toBe('session-start');
    expect(sessionStart?.message).toBe(TERMINAL_COPY.sessionStart);
  });

  it('input, resize y stop usan sus endpoints con token y normalizan errores', () => {
    client.input('hola\r', 'tok').subscribe();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: 'hola\r' });
    expect(input.request.headers.get('x-viewer-token')).toBe('tok');
    input.flush({ ok: true });

    client.resize(80, 24, 'tok').subscribe();
    const resize = http.expectOne('/api/agent/resize');
    expect(resize.request.body).toEqual({ cols: 80, rows: 24 });
    resize.flush({ info: { available: true, running: true, cols: 80, rows: 24 } });

    let stopped: unknown;
    client.stop('tok').subscribe((value) => (stopped = value));
    const stop = http.expectOne('/api/agent/stop');
    expect(stop.request.headers.get('x-viewer-token')).toBe('tok');
    stop.flush({ ok: true, info: { available: true, running: false } });
    expect((stopped as { ok: boolean }).ok).toBeTrue();

    let conflict: TerminalProblem | undefined;
    client.input('x', 'tok').subscribe({ error: (error) => (conflict = error) });
    http
      .expectOne('/api/agent/input')
      .flush({ detail: 'No hay una sesión de terminal activa.' }, { status: 409, statusText: 'Conflict' });
    expect(conflict?.type).toBe('unknown');
    expect(conflict?.message).toBe('No hay una sesión de terminal activa.');
  });

  it('consume la conexión SSE compartida y traduce eventos agent y change', () => {
    const received: TerminalConnectionMessage[] = [];
    const subscription = client.observe().subscribe((message) => received.push(message));
    expect(viewer.subscribeEvents).toHaveBeenCalled();

    events$.next({ type: 'sync' });
    events$.next({ type: 'agent', event: 'data', data: 'salida' });
    events$.next({ type: 'agent', event: 'state', info: rawState.info });
    events$.next({ type: 'agent', event: 'files', files: [{ path: 'b.md', name: 'b.md' }] });
    events$.next({ type: 'agent', event: 'edited', files: [{ path: 'editado.md' }] });
    events$.next({ type: 'change', path: 'aidlc-state.md' });

    const eventMessages = received
      .filter((message) => message.kind === 'event')
      .map((message) => (message.kind === 'event' ? message.event : null));
    expect(eventMessages).toEqual([
      { kind: 'data', data: 'salida' },
      { kind: 'state', info: jasmine.objectContaining({ available: true, running: false }) },
      { kind: 'files', files: [{ path: 'b.md', name: 'b.md' }] },
      { kind: 'refresh' },
      { kind: 'refresh' },
    ]);
    subscription.unsubscribe();
  });

  it('agrupa señales SSE con auditTime(150), deduplica en vuelo y reconsultar reconexión una sola vez', () => {
    jasmine.clock().install();
    const received: TerminalConnectionMessage[] = [];
    const subscription = client.observe().subscribe((message) => received.push(message));
    try {
      events$.next({ type: 'agent', event: 'data', data: 'a' });
      events$.next({ type: 'agent', event: 'data', data: 'b' });
      events$.next({ type: 'change', path: 'x' });
      jasmine.clock().tick(149);
      http.expectNone('/api/agent');
      jasmine.clock().tick(1);
      const refresh = http.expectOne('/api/agent');
      events$.next({ type: 'agent', event: 'edited', files: [] });
      jasmine.clock().tick(150);
      http.expectNone('/api/agent');
      refresh.flush(rawState);
      expect(received.some((message) => message.kind === 'state')).toBeTrue();

      openings$.next({ space: 'default', reconnected: false });
      http.expectNone('/api/agent');
      openings$.next({ space: 'default', reconnected: true });
      const reconnected = http.expectOne('/api/agent');
      openings$.next({ space: 'default', reconnected: true });
      http.expectNone('/api/agent');
      reconnected.flush(rawState);

      openings$.next({ space: 'default', reconnected: true });
      http.expectOne('/api/agent').flush(rawState);
    } finally {
      subscription.unsubscribe();
      jasmine.clock().uninstall();
    }
  });

  it('un refresco fallido emite refresh-error clasificado sin lanzar', () => {
    jasmine.clock().install();
    const received: TerminalConnectionMessage[] = [];
    const subscription = client.observe().subscribe((message) => received.push(message));
    try {
      events$.next({ type: 'change', path: 'x' });
      jasmine.clock().tick(150);
      expect(received.filter((message) => message.kind !== 'event').map((message) => message.kind)).toEqual([
        'refresh-start',
      ]);
      http.expectOne('/api/agent').flush({ detail: 'estado caído' }, { status: 500, statusText: 'Server Error' });
      expect(received.filter((message) => message.kind !== 'event').map((message) => message.kind)).toEqual([
        'refresh-start',
        'refresh-error',
      ]);
      const failure = received.find((message) => message.kind === 'refresh-error');
      expect(failure).toBeDefined();
      expect(failure && failure.kind === 'refresh-error' ? failure.problem.type : '').toBe('unknown');
      expect(failure && failure.kind === 'refresh-error' ? failure.problem.message : '').toBe('estado caído');
    } finally {
      subscription.unsubscribe();
      jasmine.clock().uninstall();
    }
  });

  it('el aviso de espera se dispara a los 5 s y se puede cancelar', () => {
    jasmine.clock().install();
    try {
      expect(client.slowNoticeMs).toBe(5000);
      const fired = jasmine.createSpy('fired');
      const cancel = client.scheduleSlowNotice(fired);
      jasmine.clock().tick(4999);
      expect(fired).not.toHaveBeenCalled();
      jasmine.clock().tick(1);
      expect(fired).toHaveBeenCalledTimes(1);

      const cancelled = jasmine.createSpy('cancelled');
      const cancelBefore = client.scheduleSlowNotice(cancelled);
      jasmine.clock().tick(2000);
      cancelBefore();
      jasmine.clock().tick(5000);
      expect(cancelled).not.toHaveBeenCalled();
      cancel();
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
