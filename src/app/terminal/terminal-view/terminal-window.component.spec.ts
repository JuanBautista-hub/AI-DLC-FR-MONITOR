import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { Subject } from 'rxjs';
import { signal } from '@angular/core';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import type { EventStreamOpening } from '../../intents/services/shared-event-stream';
import { SelectedDocumentService } from '../../document/services/selected-document.service';
import { TerminalWindowComponent } from './terminal-window.component';
import { TerminalXtermAreaComponent } from './terminal-xterm-area.component';
import { TerminalPreferencesStore } from './terminal-preferences.store';
import { buildStorageKey } from './terminal-preferences.models';
import { TERMINAL_COPY, type AidlcContext, type GatePending, type SystemMetricSample } from './terminal-api.models';
import { TERMINAL_HEADER_COPY } from './terminal-header.models';

const projectRoot = 'C:\\Proyectos\\Alfa';
const storageKey = buildStorageKey('default', projectRoot);
const okMetrics: SystemMetricSample = {
  cpuPct: 37,
  ramPct: 62,
  collectedAt: '2026-01-01T00:00:00Z',
  available: true,
};
const okContext: AidlcContext = {
  intent: 'int-1',
  phase: 'CONSTRUCTION',
  stage: 'code-generation',
  status: 'Running',
  contextState: 'ok',
};

function gate(id: string, overrides: Partial<GatePending> = {}): GatePending {
  return {
    id,
    stage: id,
    artifactPath: `aidlc/spaces/default/intents/261230-demo/construction/${id}/${id}.md`,
    artifactExists: true,
    ...overrides,
  };
}

interface FakeResizeObserverRecord {
  readonly callback: ResizeObserverCallback;
  readonly disconnect: jasmine.Spy;
  readonly targets: Element[];
}

function installFakeResizeObserver(): {
  records: FakeResizeObserverRecord[];
  emitWidth: (record: FakeResizeObserverRecord, width: number) => void;
  restore: () => void;
} {
  const records: FakeResizeObserverRecord[] = [];
  const original = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  class FakeResizeObserver {
    private readonly record: FakeResizeObserverRecord;
    constructor(callback: ResizeObserverCallback) {
      this.record = { callback, disconnect: jasmine.createSpy('disconnect'), targets: [] };
      records.push(this.record);
    }
    observe(target: Element): void {
      this.record.targets.push(target);
    }
    unobserve(): void {}
    disconnect(): void {
      this.record.disconnect();
    }
  }
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
  return {
    records,
    emitWidth: (record, width) => {
      record.callback([{ contentRect: { width } } as ResizeObserverEntry], {} as ResizeObserver);
    },
    restore: () => {
      (window as unknown as { ResizeObserver: unknown }).ResizeObserver = original;
    },
  };
}

function rawState(running: boolean, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    info: {
      available: true,
      running,
      cwd: projectRoot,
      pid: running ? 10 : null,
      cols: 100,
      rows: 30,
      command: running ? 'opencode' : '',
      startedAt: null,
      exitCode: null,
      error: null,
      ptyError: null,
    },
    buffer: running ? 'salida inicial' : '',
    files: [],
    metrics: null,
    context: {
      intent: 'int-1',
      phase: 'CONSTRUCTION',
      stage: 'code-generation',
      status: 'Running',
      contextState: 'ok',
    },
    gates: [],
    gateState: 'ok',
    ...extra,
  };
}

function pointerEvent(type: string, init: PointerEventInit): PointerEvent {
  return new PointerEvent(type, { bubbles: true, cancelable: true, ...init });
}

function domRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

function setViewport(width: number, height: number): () => void {
  const keys = ['innerWidth', 'innerHeight'] as const;
  const originals = keys.map((key) => [key, Object.getOwnPropertyDescriptor(window, key)] as const);
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
  return () => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(window, key, descriptor);
      else delete (window as unknown as Record<string, unknown>)[key];
    }
  };
}

describe('TerminalWindowComponent', () => {
  let fixture: ComponentFixture<TerminalWindowComponent>;
  let http: HttpTestingController;
  let events$: Subject<{ type: string; [key: string]: unknown }>;
  let openings$: Subject<EventStreamOpening>;
  let viewer: {
    subscribeEvents: jasmine.Spy;
    subscribeEventOpenings: jasmine.Spy;
    activeSpace: ReturnType<typeof signal<string>>;
  };
  let preferences: TerminalPreferencesStore;
  let page: HTMLElement;
  let component: TerminalWindowComponent;
  let pipFrames: HTMLIFrameElement[];

  beforeEach(async () => {
    localStorage.clear();
    pipFrames = [];
    events$ = new Subject();
    openings$ = new Subject();
    viewer = {
      subscribeEvents: jasmine.createSpy('subscribeEvents').and.returnValue(events$.asObservable()),
      subscribeEventOpenings: jasmine.createSpy('subscribeEventOpenings').and.returnValue(openings$.asObservable()),
      activeSpace: signal('default'),
    };
    await TestBed.configureTestingModule({
      imports: [TerminalWindowComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ViewerDataService, useValue: viewer },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(TerminalWindowComponent);
    fixture.componentRef.setInput('token', 'tok');
    fixture.componentRef.setInput('projectRoot', projectRoot);
    preferences = TestBed.inject(TerminalPreferencesStore);
    http = TestBed.inject(HttpTestingController);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
  });

  afterEach(() => {
    fixture.destroy();
    for (const frame of pipFrames) frame.remove();
    pipFrames = [];
    http.match(() => true).forEach((request) => request.flush(rawState(false)));
    http.verify();
    localStorage.clear();
  });

  function start(fixtureToDetect = fixture): void {
    fixtureToDetect.detectChanges();
  }

  function flushInitial(state: Record<string, unknown> = rawState(false)): void {
    start();
    http.expectOne('/api/agent').flush(state);
    fixture.detectChanges();
  }

  it('monta la ventana base con dialog, landmarks, foco inicial en Iniciar y estado de carga', () => {
    start();
    const dialog = page.querySelector('[role="dialog"]')!;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('false');
    expect(dialog.getAttribute('aria-labelledby')).toBe('agent-terminal-heading');
    expect(page.querySelector('header')).not.toBeNull();
    expect(page.querySelector('main[aria-label="Salida de la terminal"]')).not.toBeNull();
    expect(component.sessionState()).toBe('loading');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-loading"]')?.textContent).toContain(TERMINAL_COPY.loading);
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(startButton.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(startButton);

    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-idle"]')?.textContent).toContain(TERMINAL_COPY.idleLine1);
    expect(startButton.getAttribute('aria-disabled')).toBeNull();
  });

  it('loading pasa a active cuando GET /api/agent devuelve sesión activa', () => {
    flushInitial(rawState(true));
    expect(component.sessionState()).toBe('active');
    expect(component.sessionActive()).toBeTrue();
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
  });

  it('iniciar sesión desde el menú guarda el último lanzador, pasa a active y enfoca xterm', async () => {
    const focusSpy = spyOn(Terminal.prototype, 'focus').and.callThrough();
    flushInitial();
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeTrue();
    expect(startButton.getAttribute('aria-expanded')).toBe('true');
    await Promise.resolve();
    fixture.detectChanges();
    const option = page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!;
    expect(document.activeElement).toBe(option);
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    const dimensions = area.dimensions();
    option.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();
    expect(component.sessionState()).toBe('loading');
    const request = http.expectOne('/api/agent/start');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ command: 'opencode', cols: dimensions.cols, rows: dimensions.rows });
    expect(request.request.headers.get('x-viewer-token')).toBe('tok');
    request.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('active');
    expect(component.sessionActive()).toBeTrue();
    expect(preferences.lastLauncher()).toBe('opencode');
    const stored = JSON.parse(localStorage.getItem(storageKey)!) as { lastLauncher: string };
    expect(stored.lastLauncher).toBe('opencode');
    await Promise.resolve();
    expect(focusSpy).toHaveBeenCalled();
  });

  it('un 400 de allowlist pasa a error, muestra Elegir lanzador y al pulsarlo abre el menú sin reenviar', async () => {
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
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
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(component.sessionActive()).toBeFalse();
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(TERMINAL_COPY.allowlist);
    const action = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(action.textContent?.trim()).toBe(TERMINAL_COPY.chooseLauncher);
    expect(preferences.lastLauncher()).toBeNull();

    action.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeTrue();
    http.expectNone('/api/agent/start');
    await Promise.resolve();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="launcher-option-opencode"]'));
  });

  it('un fallo de conexión muestra Reintentar y reintenta con el último lanzador válido', async () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ lastLauncher: 'claude', updatedAt: '2026-01-01T00:00:00Z', history: [] }),
    );
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    http.expectOne('/api/agent/start').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(TERMINAL_COPY.connection);
    const retry = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(retry.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    const dimensions = area.dimensions();

    retry.click();
    fixture.detectChanges();
    expect(component.sessionState()).toBe('loading');
    const request = http.expectOne('/api/agent/start');
    expect(request.request.body).toEqual({ command: 'claude', cols: dimensions.cols, rows: dimensions.rows });
    request.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('active');
    expect(component.sessionActive()).toBeTrue();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(preferences.lastLauncher()).toBe('claude');
    await Promise.resolve();
  });

  it('un 501 de PTY no disponible muestra el copy exacto y mantiene la ventana operativa', () => {
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    http
      .expectOne('/api/agent/start')
      .flush({ detail: TERMINAL_COPY.sessionStart }, { status: 501, statusText: 'Not Implemented' });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(TERMINAL_COPY.sessionStart);
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    expect(page.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
  });

  it('un fallo de carga pasa a error y Reintentar repite GET /api/agent hasta volver a idle', () => {
    start();
    http.expectOne('/api/agent').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-error"]')?.textContent).toContain(
      TERMINAL_COPY.errorUnavailable,
    );
    const retryButton = page.querySelector<HTMLButtonElement>('[data-testid="terminal-xterm-retry"]')!;
    retryButton.click();
    fixture.detectChanges();
    expect(component.sessionState()).toBe('loading');
    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(component.alert()).toBeNull();
  });

  it('un error de refresco conserva sessionActive, la habilitación previa y no rompe la sesión activa', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    expect(component.sessionState()).toBe('active');
    jasmine.clock().install();
    try {
      events$.next({ type: 'change', path: 'aidlc-state.md' });
      jasmine.clock().tick(150);
      http.expectOne('/api/agent').flush({ detail: 'estado caído' }, { status: 500, statusText: 'Server Error' });
      fixture.detectChanges();
      expect(component.sessionState()).toBe('error');
      expect(component.sessionActive()).toBeTrue();
      expect(component.stateError()).toBeTrue();
      expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
      const alert = page.querySelector('[role="alert"]')!;
      expect(alert.textContent).toContain(TERMINAL_HEADER_COPY.stateLoad);
      expect(alert.textContent).not.toContain('estado caído');
      expect(component.alert()?.type).toBe('state-load');
      expect(
        page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')?.getAttribute('aria-disabled'),
      ).toBeNull();
      expect(page.querySelectorAll('[data-testid="gate-chip"]').length).toBe(1);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('al terminar el proceso por SSE vuelve de active a idle sin sesión falsa', () => {
    flushInitial(rawState(true));
    expect(component.sessionState()).toBe('active');
    events$.next({
      type: 'agent',
      event: 'state',
      info: { available: true, running: false, cwd: projectRoot, cols: 100, rows: 30, command: '', exitCode: 0 },
    });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-idle"]')).not.toBeNull();
  });

  it('con sesión activa los lanzadores quedan aria-disabled y el historial inserta sin Enter', async () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        lastLauncher: 'opencode',
        updatedAt: '2026-01-01T00:00:00Z',
        history: [{ sequence: 1, command: 'echo hola', createdAt: '2026-01-01T00:00:00Z' }],
      }),
    );
    flushInitial(rawState(true));
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    await Promise.resolve();
    const launcher = page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!;
    expect(launcher.getAttribute('aria-disabled')).toBe('true');
    expect(launcher.hasAttribute('disabled')).toBeFalse();
    const entry = page.querySelector<HTMLButtonElement>('[data-testid="launcher-history-entry"]')!;
    entry.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: 'echo hola' });
    input.flush({ ok: true });
    expect(preferences.history().length).toBe(1);
    await Promise.resolve();
  });

  it('registra en el historial los comandos enviados con Enter desde xterm', () => {
    flushInitial(rawState(true));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    area.handleInput('ls -la');
    http.expectOne('/api/agent/input').flush({ ok: true });
    area.handleInput('\r');
    http.expectOne('/api/agent/input').flush({ ok: true });
    fixture.detectChanges();
    expect(preferences.history().length).toBe(1);
    expect(preferences.history()[0].command).toBe('ls -la');
    const persisted = JSON.parse(localStorage.getItem(storageKey)!) as { history: Array<{ command: string }> };
    expect(persisted.history[0].command).toBe('ls -la');
  });

  it('Escape cierra el menú y devuelve el foco a Iniciar', async () => {
    flushInitial();
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    expect(component.launcherMenuOpen()).toBeTrue();
    const menu = page.querySelector<HTMLElement>('[role="menu"]')!;
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();
    expect(document.activeElement).toBe(startButton);
  });

  it('muestra el aviso de espera a los 5 s durante una carga lenta', () => {
    jasmine.clock().install();
    try {
      start();
      const pending = http.expectOne('/api/agent');
      jasmine.clock().tick(5000);
      fixture.detectChanges();
      const notice = page.querySelector('[data-testid="terminal-slow-notice"]')!;
      expect(notice).not.toBeNull();
      expect(notice.getAttribute('role')).toBe('status');
      expect(notice.textContent).toContain(TERMINAL_COPY.slowConnection);
      pending.flush(rawState(false));
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-slow-notice"]')).toBeNull();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('envía en start las dimensiones reales del xterm visible', () => {
    spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 92, rows: 27 });
    flushInitial(rawState(true));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    expect(area.dimensions()).toEqual({ cols: 92, rows: 27 });
    const initialResize = http.expectOne('/api/agent/resize');
    expect(initialResize.request.body).toEqual({ cols: 92, rows: 27 });
    initialResize.flush({ info: rawState(true)['info'] });

    events$.next({
      type: 'agent',
      event: 'state',
      info: { available: true, running: false, cwd: projectRoot, cols: 92, rows: 27, command: '', exitCode: 0 },
    });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(area.dimensions()).toEqual({ cols: 92, rows: 27 });

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    const startRequest = http.expectOne('/api/agent/start');
    expect(startRequest.request.body).toEqual({ command: 'opencode', cols: 92, rows: 27 });
    startRequest.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
  });

  it('propaga el reajuste de FitAddon con POST /api/agent/resize', () => {
    const fake = installFakeResizeObserver();
    try {
      const propose = spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 90, rows: 25 });
      flushInitial(rawState(true));
      const initial = http.expectOne('/api/agent/resize');
      expect(initial.request.method).toBe('POST');
      expect(initial.request.body).toEqual({ cols: 90, rows: 25 });
      expect(initial.request.headers.get('x-viewer-token')).toBe('tok');
      initial.flush({ info: rawState(true)['info'] });

      propose.and.returnValue({ cols: 72, rows: 21 });
      const xtermObserver = fake.records.find((record) =>
        record.targets.some((target) => target.getAttribute('data-testid') === 'terminal-xterm-screen'),
      );
      expect(xtermObserver).toBeDefined();
      xtermObserver!.callback([], {} as ResizeObserver);
      const resized = http.expectOne('/api/agent/resize');
      expect(resized.request.body).toEqual({ cols: 72, rows: 21 });
      resized.flush({ info: rawState(true)['info'] });
    } finally {
      fake.restore();
    }
  });

  it('serializa la entrada de xterm manteniendo el orden de los eventos', () => {
    flushInitial(rawState(true));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;

    area.handleInput('a');
    area.handleInput('b');
    area.handleInput('\r');

    const pending = http.match('/api/agent/input');
    expect(pending.length).toBe(1);
    expect(pending[0].request.body).toEqual({ data: 'a' });
    pending[0].flush({ ok: true });

    const second = http.expectOne('/api/agent/input');
    expect(second.request.body).toEqual({ data: 'b' });
    second.flush({ ok: true });

    const third = http.expectOne('/api/agent/input');
    expect(third.request.body).toEqual({ data: '\r' });
    third.flush({ ok: true });

    fixture.detectChanges();
    expect(preferences.history().length).toBe(1);
    expect(preferences.history()[0].command).toBe('ab');
  });

  it('muestra el aviso de espera a los 5 s si un refresco de estado del SSE tarda más', () => {
    jasmine.clock().install();
    try {
      flushInitial();
      events$.next({ type: 'change', path: 'aidlc-state.md' });
      jasmine.clock().tick(150);
      const pending = http.expectOne('/api/agent');
      jasmine.clock().tick(4999);
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-slow-notice"]')).toBeNull();
      jasmine.clock().tick(1);
      fixture.detectChanges();
      const notice = page.querySelector('[data-testid="terminal-slow-notice"]')!;
      expect(notice).not.toBeNull();
      expect(notice.textContent).toContain(TERMINAL_COPY.slowConnection);
      pending.flush(rawState(false));
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-slow-notice"]')).toBeNull();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('expone lastLauncher e history como inputs del contrato C3 con el store por defecto', async () => {
    fixture.componentRef.setInput('lastLauncher', 'claude');
    fixture.componentRef.setInput('history', [{ sequence: 1, command: 'npm test', createdAt: '2026-01-01T00:00:00Z' }]);
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    await Promise.resolve();
    const claude = page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-claude"]')!;
    expect(claude.querySelector('.fa-check')).not.toBeNull();
    const entry = page.querySelector<HTMLButtonElement>('[data-testid="launcher-history-entry"]')!;
    expect(entry.textContent).toContain('npm test');
  });

  it('deriva métricas, contexto, Gates, aviso y comandos desde AgentState', () => {
    const fake = installFakeResizeObserver();
    try {
      flushInitial(
        rawState(true, {
          metrics: okMetrics,
          context: okContext,
          gates: [gate('rough-mockups'), gate('requirements')],
          gateState: 'ok',
        }),
      );
      const windowObserver = fake.records.find((record) =>
        record.targets.some((target) => target.getAttribute('data-testid') === 'agent-terminal'),
      )!;
      fake.emitWidth(windowObserver, 1200);
      fixture.detectChanges();
      expect(component.metrics()).toEqual(okMetrics);
      expect(component.context()).toEqual(okContext);
      expect(component.contextState()).toBe('ok');
      expect(component.gates().length).toBe(2);
      expect(component.gateState()).toBe('ok');
      expect(component.manualMode()).toBeFalse();
      expect(component.gatePending()).toBeTrue();
      expect(component.effectiveSelectedGateId()).toBe('rough-mockups');
      expect(component.selectedGate()?.id).toBe('rough-mockups');
      expect(component.widthClass()).toBe('wide');
      expect(page.querySelector('[data-testid="system-status-chip"]')?.textContent).toContain('CPU 37%  RAM 62%');
      expect(page.querySelector('[data-testid="agent-terminal-context"]')?.textContent).toContain(
        'Contexto AI-DLC: intent int-1',
      );
      const chips = page.querySelectorAll('[data-testid="gate-chip"]');
      expect(chips.length).toBe(2);
      expect(chips[0].getAttribute('aria-pressed')).toBe('true');
      const notice = page.querySelector('[data-testid="waiting-notice"]')!;
      expect(notice).not.toBeNull();
      expect(notice.getAttribute('role')).toBe('status');
      expect(notice.getAttribute('aria-live')).toBe('polite');
      expect(notice.textContent).toContain('El agente espera tu respuesta: 2 Gates pendientes');
      expect(
        page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')?.getAttribute('aria-disabled'),
      ).toBeNull();
    } finally {
      fake.restore();
    }
  });

  it('seleccionar un chip actualiza la selección efectiva y Revisar artefacto sin peticiones', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups'), gate('requirements')], gateState: 'ok' }));
    const chips = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="gate-chip"]'));
    chips[1].click();
    fixture.detectChanges();
    expect(component.selectedGateId()).toBe('requirements');
    expect(component.effectiveSelectedGateId()).toBe('requirements');
    expect(component.selectedGate()?.stage).toBe('requirements');
    const updated = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="gate-chip"]'));
    expect(updated[1].getAttribute('aria-pressed')).toBe('true');
    expect(updated[0].getAttribute('aria-pressed')).toBe('false');
    const review = page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!;
    expect(review.getAttribute('aria-label')).toBe('Revisar artefacto de requirements');
    http.expectNone('/api/agent');
  });

  it('Revisar artefacto registra el documento seleccionado y navega a /workspace con retorno a /terminal', async () => {
    flushInitial(
      rawState(true, {
        metrics: okMetrics,
        context: okContext,
        gates: [gate('rough-mockups'), gate('requirements')],
        gateState: 'ok',
      }),
    );
    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    page.querySelectorAll<HTMLButtonElement>('[data-testid="gate-chip"]')[1].click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!.click();
    fixture.detectChanges();
    await Promise.resolve();
    const path = 'aidlc/spaces/default/intents/261230-demo/construction/requirements/requirements.md';
    expect(select).toHaveBeenCalledOnceWith(path);
    expect(navigate).toHaveBeenCalledOnceWith(['/workspace'], {
      queryParams: { path, returnTo: '/terminal', intent: 'int-1', phase: 'CONSTRUCTION', stage: 'requirements' },
    });
    expect(component.alert()).toBeNull();
  });

  it('si el artefacto del Gate tiene una ruta no confinada muestra la alerta sin navegar', async () => {
    flushInitial(
      rawState(true, {
        context: okContext,
        gates: [gate('rough-mockups', { artifactPath: '../secreto.md', artifactExists: true })],
        gateState: 'ok',
      }),
    );
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!.click();
    fixture.detectChanges();
    await Promise.resolve();
    expect(component.alert()?.message).toBe('Solo se pueden abrir rutas del proyecto.');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Solo se pueden abrir rutas del proyecto.');
    expect(select).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('ignora una ruta que no coincide con el artefacto del Gate seleccionado', async () => {
    flushInitial(
      rawState(true, {
        context: okContext,
        gates: [gate('requirements')],
        gateState: 'ok',
      }),
    );
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    component['openArtifact']('aidlc/otro.md');
    await Promise.resolve();
    fixture.detectChanges();
    expect(component.alert()).toBeNull();
    expect(select).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('si la navegación al visor es rechazada muestra la alerta de ruta fallida y mantiene la ventana', async () => {
    flushInitial(rawState(true, { context: okContext, gates: [gate('requirements')], gateState: 'ok' }));
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(false);
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!.click();
    await Promise.resolve();
    fixture.detectChanges();
    expect(select).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalled();
    expect(component.alert()?.message).toBe('No se pudo abrir la ruta indicada.');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No se pudo abrir la ruta indicada.');
    expect(page.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
  });

  it('Approve, Looks correct y Continue envían su literal con Enter, confirman y registran historial', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const cases: Array<[string, string, string]> = [
      ['approve', 'Approve', 'Approve'],
      ['looks-correct', 'Looks correct', 'Looks correct'],
      ['continue', 'continue', 'Continue'],
    ];
    for (const [id, sent, label] of cases) {
      const command = page.querySelector<HTMLButtonElement>(`[data-testid="quick-command-${id}"]`)!;
      expect(command.getAttribute('aria-disabled')).toBeNull();
      command.click();
      fixture.detectChanges();
      const request = http.expectOne('/api/agent/input');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ data: `${sent}\r` });
      expect(request.request.headers.get('x-viewer-token')).toBe('tok');
      request.flush({ ok: true });
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
        `Respuesta enviada: ${label}`,
      );
      expect(preferences.history()[0].command).toBe(sent);
      expect(component.alert()).toBeNull();
    }
    expect(preferences.history().length).toBe(3);
  });

  it('Request Changes inserta el prefijo en xterm sin enviar y confirma al enviar la línea con Enter', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    const insertSpy = spyOn(area, 'insertCommand');
    const focusSpy = spyOn(area, 'focusTerminal');
    page.querySelector<HTMLButtonElement>('[data-testid="quick-command-request-changes"]')!.click();
    fixture.detectChanges();
    expect(insertSpy).toHaveBeenCalledOnceWith('Request Changes: ');
    expect(focusSpy).toHaveBeenCalled();
    http.expectNone('/api/agent/input');
    expect(page.querySelector('[data-testid="terminal-toast"]')).toBeNull();
    expect(preferences.history().length).toBe(0);

    area.handleInput('Request Changes: revisa el plan\r');
    const request = http.expectOne('/api/agent/input');
    expect(request.request.body).toEqual({ data: 'Request Changes: revisa el plan\r' });
    request.flush({ ok: true });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
      'Respuesta enviada: Request Changes',
    );
    expect(preferences.history()[0].command).toBe('Request Changes: revisa el plan');
  });

  it('un fallo al enviar una respuesta muestra la alerta exacta sin historial ni toast y conserva la sesión', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const resetSpy = spyOn(Terminal.prototype, 'reset');
    page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')!.click();
    fixture.detectChanges();
    http.expectOne('/api/agent/input').error(new ProgressEvent('error'));
    fixture.detectChanges();
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(TERMINAL_HEADER_COPY.sendFailure);
    expect(component.alert()?.message).toBe(TERMINAL_HEADER_COPY.sendFailure);
    expect(preferences.history().length).toBe(0);
    expect(page.querySelector('[data-testid="terminal-toast"]')).toBeNull();
    expect(resetSpy).not.toHaveBeenCalled();
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
  });

  it('un fallo de carga muestra state-load con Reintentar y reintenta GET /api/agent sin iniciar sesión', () => {
    start();
    http.expectOne('/api/agent').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.alert()?.type).toBe('state-load');
    expect(component.sessionState()).toBe('error');
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(TERMINAL_HEADER_COPY.stateLoad);
    const retry = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(retry.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    retry.click();
    fixture.detectChanges();
    expect(component.sessionState()).toBe('loading');
    http.expectNone('/api/agent/start');
    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    expect(component.alert()).toBeNull();
    expect(component.sessionState()).toBe('idle');
    http.expectNone('/api/agent/start');
  });

  it('degrada el chip sin alerta cuando faltan métricas y metrics-load reintenta GET /api/agent', () => {
    flushInitial(rawState(true, { metrics: null, gates: [], gateState: 'ok' }));
    expect(page.querySelector('[data-testid="system-status-chip"]')?.textContent).toContain('CPU/RAM: No disponible');
    expect(page.querySelector('[role="alert"]')).toBeNull();
    component.alert.set({
      type: 'metrics-load',
      message: 'No se pudieron leer las métricas de CPU y RAM.',
      status: 200,
    });
    fixture.detectChanges();
    expect(component.stateError()).toBeTrue();
    const retry = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(retry.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    retry.click();
    fixture.detectChanges();
    http.expectOne('/api/agent').flush(rawState(true, { metrics: okMetrics, gates: [], gateState: 'ok' }));
    fixture.detectChanges();
    expect(component.alert()).toBeNull();
    expect(component.stateError()).toBeFalse();
    http.expectNone('/api/agent/start');
  });

  it('widthClass sigue el ancho de la ventana con ResizeObserver y se desconecta al destruir', () => {
    const fake = installFakeResizeObserver();
    try {
      flushInitial(rawState(false));
      const windowObserver = fake.records.find((record) =>
        record.targets.some((target) => target.getAttribute('data-testid') === 'agent-terminal'),
      )!;
      expect(windowObserver).toBeDefined();
      expect(windowObserver.targets.length).toBeGreaterThan(0);
      fake.emitWidth(windowObserver, 640);
      expect(component.widthClass()).toBe('compact');
      fake.emitWidth(windowObserver, 1023);
      expect(component.widthClass()).toBe('compact');
      fake.emitWidth(windowObserver, 1024);
      expect(component.widthClass()).toBe('wide');
      component.ngOnDestroy();
      expect(windowObserver.disconnect).toHaveBeenCalled();
    } finally {
      fake.restore();
    }
  });

  it('tras un state-load con éxito enfoca el chip en ancho compacto', async () => {
    const fake = installFakeResizeObserver();
    try {
      start();
      const windowObserver = fake.records.find((record) =>
        record.targets.some((target) => target.getAttribute('data-testid') === 'agent-terminal'),
      )!;
      fake.emitWidth(windowObserver, 800);
      http.expectOne('/api/agent').error(new ProgressEvent('error'));
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!.click();
      fixture.detectChanges();
      http.expectOne('/api/agent').flush(rawState(false, { metrics: okMetrics }));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const chip = page.querySelector<HTMLElement>('[data-testid="system-status-chip"]')!;
      expect(chip.getAttribute('tabindex')).toBe('0');
      expect(document.activeElement).toBe(chip);
    } finally {
      fake.restore();
    }
  });

  it('tras un state-load con éxito enfoca Iniciar en ancho amplio', async () => {
    const fake = installFakeResizeObserver();
    try {
      start();
      const windowObserver = fake.records.find((record) =>
        record.targets.some((target) => target.getAttribute('data-testid') === 'agent-terminal'),
      )!;
      fake.emitWidth(windowObserver, 1200);
      http.expectOne('/api/agent').error(new ProgressEvent('error'));
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!.click();
      fixture.detectChanges();
      http.expectOne('/api/agent').flush(rawState(false, { metrics: okMetrics }));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
      expect(document.activeElement).toBe(startButton);
    } finally {
      fake.restore();
    }
  });

  it('sin sesión activa no renderiza el aviso y deshabilita controles aunque haya Gates en disco', () => {
    flushInitial(
      rawState(false, { gates: [gate('rough-mockups'), gate('requirements')], gateState: 'ok', context: okContext }),
    );
    expect(page.querySelector('[data-testid="waiting-notice"]')).toBeNull();
    expect(page.querySelector('[data-testid="gate-none"]')?.textContent?.trim()).toBe('Gate: sin gates');
    const approve = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')!;
    expect(approve.getAttribute('aria-disabled')).toBe('true');
    expect(page.querySelector('#quick-command-tooltip-approve')?.textContent).toBe(
      'Inicia una sesión para usar este control.',
    );
    const review = page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!;
    expect(review.getAttribute('aria-disabled')).toBe('true');
    expect(review.getAttribute('aria-label')).toBe(
      'Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.',
    );
  });

  it('con sesión y dos Gates el aviso muestra el recuento y los comandos quedan habilitados', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups'), gate('requirements')], gateState: 'ok' }));
    const notice = page.querySelector('[data-testid="waiting-notice"]')!;
    expect(notice.textContent).toContain('El agente espera tu respuesta: 2 Gates pendientes');
    expect(page.querySelectorAll('[data-testid="gate-chip"]').length).toBe(2);
    expect(
      page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')?.getAttribute('aria-disabled'),
    ).toBeNull();
  });

  it('con sesión y gateState manual muestra Gate no detectado, aviso manual y comandos habilitados', () => {
    flushInitial(rawState(true, { gates: [], gateState: 'manual' }));
    expect(page.querySelector('[data-testid="gate-manual"]')?.textContent?.trim()).toBe('Gate no detectado');
    expect(page.querySelector('[data-testid="waiting-notice"]')?.textContent).toContain(
      'Modo manual: responde con los comandos rápidos',
    );
    const approve = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')!;
    expect(approve.getAttribute('aria-disabled')).toBeNull();
    expect(
      page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')?.getAttribute('aria-label'),
    ).toBe('Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.');
  });

  it('con sesión y gateState unreadable muestra Gate: error, aviso de error y comandos habilitados', () => {
    flushInitial(rawState(true, { gates: [], gateState: 'unreadable' }));
    expect(page.querySelector('[data-testid="gate-error"]')?.textContent?.trim()).toBe('Gate: error');
    expect(page.querySelector('[data-testid="waiting-notice"]')?.textContent).toContain(
      'No se pudo leer el estado de Gates (aidlc-state.md).',
    );
    const approve = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-approve"]')!;
    expect(approve.getAttribute('aria-disabled')).toBeNull();
    expect(
      page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')?.getAttribute('aria-label'),
    ).toBe('Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).');
  });

  function areaComponent(): TerminalXtermAreaComponent {
    return fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
    fixture.detectChanges();
  }

  function openWindowMenuAction(action: string): void {
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>(`[data-testid="window-menu-item-${action}"]`)!.click();
    fixture.detectChanges();
  }

  function setPipApi(api: unknown): () => void {
    const original = Object.getOwnPropertyDescriptor(window, 'documentPictureInPicture');
    Object.defineProperty(window, 'documentPictureInPicture', { value: api, configurable: true });
    return () => {
      if (original) Object.defineProperty(window, 'documentPictureInPicture', original);
      else delete (window as unknown as { documentPictureInPicture?: unknown }).documentPictureInPicture;
    };
  }

  function fakePipWindow(options: { inert?: boolean } = {}): {
    win: Record<string, unknown>;
    doc: Document;
    closeSpy: jasmine.Spy;
    listeners: Record<string, Array<() => void>>;
    addListenerSpy: jasmine.Spy;
    removeListenerSpy: jasmine.Spy;
    emit: (type: string) => void;
  } {
    let doc: Document;
    if (options.inert) {
      doc = document.implementation.createHTMLDocument('Terminal del agente');
    } else {
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 480px; height: 320px; border: 0;';
      document.body.appendChild(frame);
      pipFrames.push(frame);
      doc = frame.contentDocument!;
    }
    const closeSpy = jasmine.createSpy('close');
    const listeners: Record<string, Array<() => void>> = {};
    const addListenerSpy = jasmine.createSpy('addEventListener').and.callFake((type: string, callback: () => void) => {
      (listeners[type] ??= []).push(callback);
    });
    const removeListenerSpy = jasmine
      .createSpy('removeEventListener')
      .and.callFake((type: string, callback: () => void) => {
        const list = listeners[type];
        if (!list) return;
        const index = list.indexOf(callback);
        if (index >= 0) list.splice(index, 1);
      });
    const win = {
      document: doc,
      close: closeSpy,
      addEventListener: addListenerSpy,
      removeEventListener: removeListenerSpy,
    };
    return {
      win,
      doc,
      closeSpy,
      listeners,
      addListenerSpy,
      removeListenerSpy,
      emit: (type: string) => {
        for (const callback of [...(listeners[type] ?? [])]) callback();
      },
    };
  }

  function nextAnimationFrame(): Promise<void> {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  async function flushPipAfterRender(fake: ReturnType<typeof fakePipWindow>): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
    fixture.detectChanges();
    for (const link of Array.from(fake.doc.head.querySelectorAll('link[rel="stylesheet"]'))) {
      link.dispatchEvent(new Event('load'));
    }
    await Promise.resolve();
    await fixture.whenStable();
    await nextAnimationFrame();
    await nextAnimationFrame();
    fixture.detectChanges();
  }

  async function flushPipRenderFrames(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
    fixture.detectChanges();
    await nextAnimationFrame();
    await nextAnimationFrame();
    fixture.detectChanges();
  }

  it('abre y cierra WindowMenu y MoreCommands con un solo menú a la vez, foco inicial y retorno', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const menuButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!;
    menuButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(component.windowMenuOpen()).toBeTrue();
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(page.querySelector('[data-testid="window-menu"]')?.getAttribute('role')).toBe('menu');
    expect(document.activeElement).toBe(page.querySelector('[data-testid="window-menu-item-export"]'));

    const moreButton = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    moreButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(component.windowMenuOpen()).toBeFalse();
    expect(component.moreCommandsMenuOpen()).toBeTrue();
    expect(moreButton.getAttribute('aria-expanded')).toBe('true');
    expect(page.querySelector('[data-testid="more-commands-menu"]')).not.toBeNull();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="more-commands-item-0"]'));

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    expect(component.moreCommandsMenuOpen()).toBeFalse();
    expect(component.launcherMenuOpen()).toBeTrue();
    await Promise.resolve();
    fixture.detectChanges();
    const launcherMenu = page.querySelector<HTMLElement>('[data-testid="launcher-menu"]')!;
    launcherMenu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();

    menuButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(component.windowMenuOpen()).toBeTrue();
    const firstItem = page.querySelector<HTMLElement>('[data-testid="window-menu-item-export"]')!;
    firstItem.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(component.windowMenuOpen()).toBeFalse();
    expect(document.activeElement).toBe(menuButton);
  });

  it('proyecta WindowMenu y MoreCommandsMenu anclados al contenedor relative de su botón, sin contenedores flotantes', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    expect(page.querySelector('.absolute.end-2.top-10')).toBeNull();
    expect(page.querySelector('.absolute.end-2.bottom-10')).toBeNull();

    const menuButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!;
    menuButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    const windowMenu = page.querySelector<HTMLElement>('[data-testid="window-menu"]')!;
    expect(windowMenu).not.toBeNull();
    expect(windowMenu.getAttribute('role')).toBe('menu');
    expect(windowMenu.getAttribute('aria-label')).toBe('Menú de ventana');
    const windowWrapper = windowMenu.closest('.relative');
    expect(windowWrapper).not.toBeNull();
    expect(windowWrapper!.contains(menuButton)).toBeTrue();
    expect(windowWrapper!.closest('[data-testid="agent-terminal-header-row1"]')).not.toBeNull();
    expect(windowMenu.classList.contains('absolute')).toBeTrue();
    expect(windowMenu.classList.contains('top-full')).toBeTrue();
    expect(windowMenu.classList.contains('right-0')).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="window-menu-item-export"]'));

    const moreButton = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    moreButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    const moreMenu = page.querySelector<HTMLElement>('[data-testid="more-commands-menu"]')!;
    expect(moreMenu).not.toBeNull();
    expect(moreMenu.getAttribute('role')).toBe('menu');
    expect(moreMenu.getAttribute('aria-label')).toBe('Más comandos');
    const moreWrapper = moreMenu.closest('.relative');
    expect(moreWrapper).not.toBeNull();
    expect(moreWrapper!.contains(moreButton)).toBeTrue();
    expect(moreWrapper!.closest('[data-testid="quick-command-bar"]')).not.toBeNull();
    expect(moreMenu.classList.contains('absolute')).toBeTrue();
    expect(moreMenu.classList.contains('top-full')).toBeTrue();
    expect(moreMenu.classList.contains('right-0')).toBeTrue();
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(moreButton.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(page.querySelector('[data-testid="more-commands-item-0"]'));

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    page.querySelector<HTMLElement>('[data-testid="more-commands-menu"]')!.dispatchEvent(escape);
    fixture.detectChanges();
    expect(component.moreCommandsMenuOpen()).toBeFalse();
    expect(document.activeElement).toBe(moreButton);
  });

  it('ejecuta las acciones de WindowMenu y devuelve el foco a [⋮] salvo Buscar y Detener sesión', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const area = areaComponent();
    const exportSpy = spyOn(area, 'exportBuffer');
    const copySpy = spyOn(area, 'copySelection');
    const clearSpy = spyOn(area, 'clearTerminal');
    const menuButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!;

    openWindowMenuAction('export');
    expect(exportSpy).toHaveBeenCalledTimes(1);
    expect(component.windowMenuOpen()).toBeFalse();
    expect(document.activeElement).toBe(menuButton);

    openWindowMenuAction('copy');
    expect(copySpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(menuButton);

    openWindowMenuAction('clear');
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(menuButton);

    openWindowMenuAction('search');
    await settle();
    expect(component.windowMenuOpen()).toBeFalse();
    expect(component.searchOpen()).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('#terminal-search-input'));

    openWindowMenuAction('stop');
    expect(component.windowMenuOpen()).toBeFalse();
    expect(component.confirmationDialogOpen()).toBeTrue();
    expect(page.querySelector('#confirmation-title')?.textContent?.trim()).toBe('Detener sesión');
    expect(document.activeElement).toBe(page.querySelector('[data-testid="confirmation-cancel"]'));
  });

  it('Ctrl+F abre la búsqueda solo con foco dentro, sesión activa, no minimizado y sin diálogo', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.focus();
    const openEvent = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true });
    document.dispatchEvent(openEvent);
    fixture.detectChanges();
    await settle();
    expect(openEvent.defaultPrevented).toBeTrue();
    expect(component.searchOpen()).toBeTrue();
    expect(page.querySelector('[role="search"]')).not.toBeNull();
    expect(document.activeElement).toBe(page.querySelector('#terminal-search-input'));

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-export"]')!.click();
    fixture.detectChanges();
    startButton.focus();
    const ignored = new KeyboardEvent('keydown', { key: 'f', metaKey: true, bubbles: true, cancelable: true });
    document.dispatchEvent(ignored);
    fixture.detectChanges();
    expect(component.searchOpen()).toBeTrue();
  });

  it('ignora Ctrl+F sin sesión, minimizado, con diálogo abierto o con el foco fuera de la ventana', async () => {
    flushInitial(rawState(false));
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.focus();
    const noSession = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true });
    document.dispatchEvent(noSession);
    fixture.detectChanges();
    expect(noSession.defaultPrevented).toBeFalse();
    expect(component.searchOpen()).toBeFalse();

    await settle();
    fixture.destroy();

    fixture = TestBed.createComponent(TerminalWindowComponent);
    fixture.componentRef.setInput('token', 'tok');
    fixture.componentRef.setInput('projectRoot', projectRoot);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!.click();
    await settle();
    const restoreButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-restore"]')!;
    restoreButton.focus();
    const minimizedEvent = new KeyboardEvent('keydown', {
      key: 'f',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(minimizedEvent);
    fixture.detectChanges();
    expect(minimizedEvent.defaultPrevented).toBeFalse();
    expect(component.searchOpen()).toBeFalse();
    restoreButton.click();
    await settle();

    openWindowMenuAction('stop');
    expect(component.confirmationDialogOpen()).toBeTrue();
    const dialogEvent = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true });
    document.dispatchEvent(dialogEvent);
    fixture.detectChanges();
    expect(dialogEvent.defaultPrevented).toBeFalse();
    expect(component.searchOpen()).toBeFalse();

    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-cancel"]')!.click();
    fixture.detectChanges();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    try {
      const outsideEvent = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true });
      document.dispatchEvent(outsideEvent);
      fixture.detectChanges();
      expect(outsideEvent.defaultPrevented).toBeFalse();
      expect(component.searchOpen()).toBeFalse();
    } finally {
      outside.remove();
    }
  }, 15000);

  it('reenvía la búsqueda a xterm, refleja searchStateChange y cierra limpiando y enfocando xterm', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const area = areaComponent();
    const applySpy = spyOn(area, 'applySearch');
    const nextSpy = spyOn(area, 'nextMatch');
    const previousSpy = spyOn(area, 'previousMatch');
    const closeSpy = spyOn(area, 'closeSearch');
    const focusSpy = spyOn(Terminal.prototype, 'focus').and.callThrough();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }));
    await settle();
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    input.value = 'foo';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(component.searchQuery()).toBe('foo');
    expect(applySpy).toHaveBeenCalledOnceWith('foo');

    area.searchStateChange.emit({ resultCount: 3, currentIndex: 1, errorMessage: null });
    fixture.detectChanges();
    expect(component.searchResultCount()).toBe(3);
    expect(component.searchCurrentIndex()).toBe(1);
    expect(page.querySelector('[data-testid="terminal-search-counter"]')?.textContent?.trim()).toBe('1 de 3');

    page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-next"]')!.click();
    expect(nextSpy).toHaveBeenCalledTimes(1);
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-previous"]')!.click();
    expect(previousSpy).toHaveBeenCalledTimes(1);

    area.searchStateChange.emit({
      resultCount: 0,
      currentIndex: null,
      errorMessage: 'No se pudo inicializar la búsqueda en la terminal.',
    });
    fixture.detectChanges();
    expect(component.searchErrorMessage()).toBe('No se pudo inicializar la búsqueda en la terminal.');
    expect(page.querySelector('[data-testid="terminal-search-error"]')).not.toBeNull();

    page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-close"]')!.click();
    fixture.detectChanges();
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(component.searchOpen()).toBeFalse();
    expect(component.searchQuery()).toBe('');
    expect(component.searchResultCount()).toBe(0);
    expect(component.searchCurrentIndex()).toBeNull();
    expect(component.searchErrorMessage()).toBeNull();
    expect(page.querySelector('[data-testid="terminal-search-bar"]')).toBeNull();
    expect(focusSpy).toHaveBeenCalled();
  });

  it('cierra y limpia la búsqueda cuando la sesión termina', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const area = areaComponent();
    const resetSpy = spyOn(area, 'resetSearch');
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }));
    await settle();
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    input.value = 'foo';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    area.searchStateChange.emit({ resultCount: 2, currentIndex: 2, errorMessage: null });
    fixture.detectChanges();

    events$.next({
      type: 'agent',
      event: 'state',
      info: { available: true, running: false, cwd: projectRoot, cols: 100, rows: 30, command: '', exitCode: 0 },
    });
    fixture.detectChanges();
    expect(component.sessionActive()).toBeFalse();
    expect(component.searchOpen()).toBeFalse();
    expect(component.searchQuery()).toBe('');
    expect(component.searchResultCount()).toBe(0);
    expect(component.searchCurrentIndex()).toBeNull();
    expect(component.searchErrorMessage()).toBeNull();
    expect(resetSpy).toHaveBeenCalled();
    expect(page.querySelector('[data-testid="terminal-search-bar"]')).toBeNull();
  });

  it('Más comandos envía por el pipeline FIFO, registra historial solo en éxito y aplica la lista blanca', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const moreButton = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    moreButton.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="more-commands-menu"]')).not.toBeNull();
    page.querySelector<HTMLButtonElement>('[data-testid="more-commands-item-0"]')!.click();
    fixture.detectChanges();
    expect(component.moreCommandsMenuOpen()).toBeFalse();
    expect(document.activeElement).toBe(moreButton);
    const request = http.expectOne('/api/agent/input');
    expect(request.request.body).toEqual({ data: 'done\r' });
    expect(preferences.history().length).toBe(0);
    request.flush({ ok: true });
    fixture.detectChanges();
    expect(preferences.history()[0].command).toBe('done');

    moreButton.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="more-commands-item-1"]')!.click();
    fixture.detectChanges();
    const failed = http.expectOne('/api/agent/input');
    expect(failed.request.body).toEqual({ data: 'go\r' });
    failed.flush({ detail: 'fallo interno' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(preferences.history().length).toBe(1);
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'Ocurrió un error inesperado. Inténtalo de nuevo.',
    );
    expect(component.sessionActive()).toBeTrue();

    component['runCommand']('rm -rf /');
    http.expectNone('/api/agent/input');
    expect(preferences.history().length).toBe(1);

    component['runCommand']('done');
    component['runCommand']('go');
    const first = http.expectOne('/api/agent/input');
    expect(first.request.body).toEqual({ data: 'done\r' });
    http.expectNone('/api/agent/input');
    first.flush({ ok: true });
    const second = http.expectOne('/api/agent/input');
    expect(second.request.body).toEqual({ data: 'go\r' });
    second.flush({ ok: true });
    expect(
      preferences
        .history()
        .map((entry) => entry.command)
        .slice(0, 2),
    ).toEqual(['go', 'done']);
  });

  it('openProjectPath válido selecciona el documento y navega a /workspace con retorno a /terminal', async () => {
    flushInitial(rawState(true, { files: [{ path: 'src\\app\\foo.ts', name: 'foo.ts' }] }));
    expect(areaComponent().files()).toEqual([{ path: 'src\\app\\foo.ts', name: 'foo.ts' }]);
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    areaComponent().pathOpen.emit('./src/app/foo.ts');
    await Promise.resolve();
    fixture.detectChanges();
    expect(select).toHaveBeenCalledOnceWith('src/app/foo.ts');
    expect(navigate).toHaveBeenCalledOnceWith(['/workspace'], {
      queryParams: { path: 'src/app/foo.ts', returnTo: '/terminal' },
    });
    expect(component.alert()).toBeNull();
    expect(component.sessionActive()).toBeTrue();
    http.expectNone('/api/file');
  });

  it('openProjectPath acepta rutas con segmentos ocultos confinadas y listadas en AgentState.files', async () => {
    flushInitial(
      rawState(true, {
        files: [
          { path: '.github\\workflows\\ci.yml', name: 'ci.yml' },
          { path: '.aidlc/config.json', name: 'config.json' },
        ],
      }),
    );
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    areaComponent().pathOpen.emit('.github/workflows/ci.yml');
    await Promise.resolve();
    fixture.detectChanges();
    expect(select).toHaveBeenCalledOnceWith('.github/workflows/ci.yml');
    expect(navigate).toHaveBeenCalledOnceWith(['/workspace'], {
      queryParams: { path: '.github/workflows/ci.yml', returnTo: '/terminal' },
    });
    expect(component.alert()).toBeNull();

    areaComponent().pathOpen.emit('.aidlc/config.json');
    await Promise.resolve();
    fixture.detectChanges();
    expect(select).toHaveBeenCalledWith('.aidlc/config.json');
    expect(component.alert()).toBeNull();
  });

  it('openProjectPath rechaza rutas fuera del proyecto o con escape con la alerta exacta sin navegar', async () => {
    flushInitial(rawState(true, { files: [{ path: 'src/app/foo.ts', name: 'foo.ts' }] }));
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const select = spyOn(TestBed.inject(SelectedDocumentService), 'select');
    const hostilePaths = [
      '..\\..\\fuera.txt',
      'C:\\Windows\\win.ini',
      '/etc/passwd',
      'file:///etc/passwd',
      '//servidor/share',
    ];
    for (const hostile of hostilePaths) {
      areaComponent().pathOpen.emit(hostile);
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.alert()?.message).withContext(hostile).toBe('Solo se pueden abrir rutas del proyecto.');
      expect(page.querySelector('[role="alert"]')?.textContent)
        .withContext(hostile)
        .toContain('Solo se pueden abrir rutas del proyecto.');
      expect(component.sessionActive()).toBeTrue();
      component.alert.set(null);
      fixture.detectChanges();
    }
    expect(navigate).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });

  it('openProjectPath ausente de files muestra aviso sin navegar y fallo de navegación muestra alerta', async () => {
    flushInitial(rawState(true, { files: [{ path: 'src/app/foo.ts', name: 'foo.ts' }] }));
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    areaComponent().pathOpen.emit('src/app/ausente.ts');
    await Promise.resolve();
    fixture.detectChanges();
    expect(navigate).not.toHaveBeenCalled();
    expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
      'No se pudo abrir la ruta indicada.',
    );
    expect(page.querySelector('[role="alert"]')).toBeNull();

    navigate.and.resolveTo(false);
    areaComponent().pathOpen.emit('src/app/foo.ts');
    await Promise.resolve();
    fixture.detectChanges();
    expect(navigate).toHaveBeenCalledOnceWith(['/workspace'], {
      queryParams: { path: 'src/app/foo.ts', returnTo: '/terminal' },
    });
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No se pudo abrir la ruta indicada.');
    expect(component.sessionActive()).toBeTrue();
  });

  it('traduce actionResult a toast o alerta exactos en TerminalFeedback', () => {
    flushInitial(rawState(true));
    const area = areaComponent();
    area.actionResult.emit({ kind: 'export', status: 'success', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
      'Buffer exportado como archivo .txt.',
    );

    area.actionResult.emit({ kind: 'export', status: 'error', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-alert"]')?.textContent).toContain(
      'No se pudo exportar el buffer. La sesión continúa activa.',
    );
    expect(page.querySelector('[data-testid="terminal-toast"]')).toBeNull();

    area.actionResult.emit({ kind: 'copy', status: 'success', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
      'Selección copiada al portapapeles.',
    );
    area.actionResult.emit({ kind: 'copy', status: 'no-selection', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
      'No hay texto seleccionado para copiar.',
    );
    area.actionResult.emit({ kind: 'copy', status: 'error', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-alert"]')?.textContent).toContain(
      'No se pudo copiar la selección. Revisa los permisos del portapapeles.',
    );
    area.actionResult.emit({ kind: 'clear', status: 'success', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-toast"]')?.textContent).toContain(
      'Terminal limpia. La sesión sigue activa.',
    );
    area.actionResult.emit({ kind: 'clear', status: 'error', message: null });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="terminal-alert"]')?.textContent).toContain(
      'Ocurrió un error inesperado. Inténtalo de nuevo.',
    );
    expect(component.sessionActive()).toBeTrue();
  });

  it('Detener sesión desde el menú abre el diálogo con foco en Cancelar, confirma con un stop y deja la ventana vacía', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const closeRequested = jasmine.createSpy('closeRequested');
    component.closeRequested.subscribe(closeRequested);
    openWindowMenuAction('stop');
    expect(component.windowMenuOpen()).toBeFalse();
    expect(component.confirmationDialogOpen()).toBeTrue();
    expect(page.querySelector('app-confirmation-dialog')).not.toBeNull();
    expect(page.querySelector('#confirmation-title')?.textContent?.trim()).toBe('Detener sesión');
    expect(page.querySelector('#confirmation-message')?.textContent?.trim()).toBe(
      '¿Detener la sesión activa? Se cerrará el proceso de terminal.',
    );
    expect(page.querySelector('[data-testid="confirmation-confirm"]')?.textContent?.trim()).toBe('Detener sesión');
    expect(page.querySelector('[data-testid="confirmation-cancel"]')?.textContent?.trim()).toBe('Cancelar');
    expect(document.activeElement).toBe(page.querySelector('[data-testid="confirmation-cancel"]'));

    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    fixture.detectChanges();
    const stop = http.expectOne('/api/agent/stop');
    expect(stop.request.method).toBe('POST');
    expect(stop.request.headers.get('x-viewer-token')).toBe('tok');
    stop.flush({ ok: true, info: rawState(false)['info'] });
    await settle();
    http.expectNone('/api/agent/stop');
    expect(component.confirmationDialogOpen()).toBeFalse();
    expect(component.sessionActive()).toBeFalse();
    expect(component.sessionState()).toBe('idle');
    expect(page.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
    expect(page.textContent).toContain(TERMINAL_COPY.idleLine1);
    expect(closeRequested).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-window-menu"]'));
  });

  it('Cancelar y Escape cierran el diálogo de detener sin llamar a stop y devuelven el foco a [⋮]', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    openWindowMenuAction('stop');
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-cancel"]')!.click();
    fixture.detectChanges();
    http.expectNone('/api/agent/stop');
    expect(component.confirmationDialogOpen()).toBeFalse();
    expect(component.sessionActive()).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-window-menu"]'));

    openWindowMenuAction('stop');
    page
      .querySelector<HTMLDialogElement>('dialog[aria-modal="true"]')!
      .dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    http.expectNone('/api/agent/stop');
    expect(component.confirmationDialogOpen()).toBeFalse();
    expect(component.sessionActive()).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-window-menu"]'));
  });

  it('cerrar con [x] y sesión pide confirmación; cancelar devuelve foco a [x] y confirmar detiene y emite closeRequested', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    const closeRequested = jasmine.createSpy('closeRequested');
    component.closeRequested.subscribe(closeRequested);
    const closeButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!;
    closeButton.click();
    fixture.detectChanges();
    expect(component.confirmationDialogOpen()).toBeTrue();
    expect(page.querySelector('#confirmation-title')?.textContent?.trim()).toBe('Cerrar ventana');
    expect(page.querySelector('#confirmation-message')?.textContent?.trim()).toBe(
      'Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?',
    );
    expect(page.querySelector('[data-testid="confirmation-confirm"]')?.textContent?.trim()).toBe('Cerrar y detener');
    expect(page.querySelector('[data-testid="confirmation-cancel"]')?.textContent?.trim()).toBe('Cancelar');
    expect(document.activeElement).toBe(page.querySelector('[data-testid="confirmation-cancel"]'));

    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-cancel"]')!.click();
    fixture.detectChanges();
    http.expectNone('/api/agent/stop');
    expect(component.sessionActive()).toBeTrue();
    expect(document.activeElement).toBe(closeButton);

    closeButton.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    fixture.detectChanges();
    http.expectOne('/api/agent/stop').flush({ ok: true, info: rawState(false)['info'] });
    fixture.detectChanges();
    expect(component.confirmationDialogOpen()).toBeFalse();
    expect(component.sessionActive()).toBeFalse();
    expect(closeRequested).toHaveBeenCalledTimes(1);
  });

  it('si stop falla el diálogo sigue abierto con el error exacto, foco en el primario y permite reintentar', () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    openWindowMenuAction('stop');
    const confirm = page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!;
    confirm.click();
    fixture.detectChanges();
    http
      .expectOne('/api/agent/stop')
      .flush({ detail: 'secreto interno', title: 'Error' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(component.confirmationDialogOpen()).toBeTrue();
    const alerts = page.querySelectorAll('dialog [role="alert"]');
    expect(alerts.length).toBe(1);
    expect(alerts[0].textContent?.trim()).toBe('No se pudo detener la sesión. La sesión sigue activa.');
    expect(page.textContent).not.toContain('secreto interno');
    expect(document.activeElement).toBe(confirm);
    expect(component.sessionActive()).toBeTrue();
    expect(component.alert()).toBeNull();
    expect(page.querySelector('[data-testid="terminal-alert"]')).toBeNull();

    confirm.click();
    fixture.detectChanges();
    http.expectOne('/api/agent/stop').flush({ ok: true, info: rawState(false)['info'] });
    fixture.detectChanges();
    expect(component.confirmationDialogOpen()).toBeFalse();
    expect(component.sessionActive()).toBeFalse();
  });

  it('[x] sin sesión cierra de inmediato sin diálogo ni stop y emite closeRequested', () => {
    flushInitial(rawState(false));
    const closeRequested = jasmine.createSpy('closeRequested');
    component.closeRequested.subscribe(closeRequested);
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('app-confirmation-dialog')).toBeNull();
    expect(component.confirmationDialogOpen()).toBeFalse();
    http.expectNone('/api/agent/stop');
    expect(closeRequested).toHaveBeenCalledTimes(1);
  });

  it('minimizar conserva xterm, sesión y búsqueda; restaurar y maximizar cambian layout y foco', async () => {
    flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }));
    await settle();
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    input.value = 'foo';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const xtermComponent = areaComponent();
    const terminalInstance = (xtermComponent as unknown as { terminal?: Terminal }).terminal;
    expect(terminalInstance).toBeDefined();

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!.click();
    fixture.detectChanges();
    await settle();
    expect(component.minimized()).toBeTrue();
    const section = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
    expect(section.classList.contains('is-minimized')).toBeTrue();
    expect(section.getAttribute('aria-label')).toBe('Terminal del agente minimizada');
    expect(section.getAttribute('aria-labelledby')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-header-compact"]')).not.toBeNull();
    expect(page.querySelector('app-terminal-xterm-area')).not.toBeNull();
    expect(page.querySelector('app-terminal-xterm-area')?.classList.contains('hidden')).toBeTrue();
    expect(page.querySelector('app-terminal-search-bar')?.classList.contains('hidden')).toBeTrue();
    expect(component.searchOpen()).toBeTrue();
    expect(component.searchQuery()).toBe('foo');
    expect(component.sessionActive()).toBeTrue();
    expect(areaComponent()).toBe(xtermComponent);
    expect((areaComponent() as unknown as { terminal?: Terminal }).terminal).toBe(terminalInstance);
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-restore"]'));

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-restore"]')!.click();
    fixture.detectChanges();
    await settle();
    expect(component.minimized()).toBeFalse();
    expect(page.querySelector('app-terminal-xterm-area')?.classList.contains('hidden')).toBeFalse();
    expect(page.querySelector('app-terminal-search-bar')?.classList.contains('hidden')).toBeFalse();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-minimize"]'));
    expect(component.searchQuery()).toBe('foo');

    const maximizeButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;
    maximizeButton.click();
    fixture.detectChanges();
    await settle();
    expect(component.maximized()).toBeTrue();
    expect(section.classList.contains('is-maximized')).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-maximize"]'));
    expect(component.sessionActive()).toBeTrue();

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!.click();
    fixture.detectChanges();
    await settle();
    expect(component.minimized()).toBeTrue();
    expect(component.maximized()).toBeTrue();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-restore"]')!.click();
    fixture.detectChanges();
    await settle();
    expect(component.minimized()).toBeFalse();
    expect(component.maximized()).toBeTrue();
    expect(section.classList.contains('is-maximized')).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-minimize"]'));

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!.click();
    fixture.detectChanges();
    await settle();
    expect(component.maximized()).toBeFalse();
    expect(section.classList.contains('is-maximized')).toBeFalse();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-maximize"]'));
    expect(component.searchOpen()).toBeTrue();
    expect(page.querySelector('[data-testid="terminal-search-bar"]')).not.toBeNull();
    http.expectNone('/api/agent/stop');
  }, 15000);

  it('sin documentPictureInPicture el botón PiP queda deshabilitado con tooltip y no abre nada', () => {
    const restore = setPipApi(undefined);
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      component.refreshPipAvailability();
      fixture.detectChanges();
      expect(component.pipAvailable()).toBeFalse();
      const pip = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
      expect(pip.getAttribute('aria-disabled')).toBe('true');
      expect(pip.hasAttribute('disabled')).toBeFalse();
      expect(pip.getAttribute('aria-describedby')).toBe('agent-terminal-pip-tooltip');
      expect(page.querySelector('#agent-terminal-pip-tooltip')?.textContent?.trim()).toBe(
        'Picture-in-Picture no está disponible en este navegador.',
      );
      pip.click();
      fixture.detectChanges();
      expect(component.pipActive()).toBeFalse();
    } finally {
      restore();
    }
  });

  it('PiP mueve la ventana real al documento PiP con estilos copiados, sin espejo <pre>', async () => {
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      component.refreshPipAvailability();
      fixture.detectChanges();
      http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      const pipButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
      const storageBefore = localStorage.length;
      const expectedStyleCount = document.querySelectorAll('link[rel="stylesheet"], style').length;
      expect(pipButton.getAttribute('aria-pressed')).toBe('false');

      pipButton.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(requestWindow).toHaveBeenCalledOnceWith({ width: 480, height: 320 });
      expect(component.pipActive()).toBeTrue();
      expect(pipButton.getAttribute('aria-pressed')).toBe('true');
      expect(pipButton.getAttribute('aria-label')).toBe('Cerrar Picture-in-Picture');
      expect(pipButton.querySelector('.fa-window-restore')).not.toBeNull();
      expect(fake.doc.title).toBe('Terminal del agente');
      expect(fake.doc.documentElement.className).toBe(document.documentElement.className);
      expect(fake.doc.body.classList.contains('agent-terminal-pip')).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);
      expect(fake.doc.body.contains(host)).toBeTrue();
      expect(host.classList.contains('is-pip')).toBeTrue();
      expect(host.style.left).toBe('');
      expect(host.style.top).toBe('');
      expect(host.style.width).toBe('');
      expect(host.style.height).toBe('');

      const pipStyles = fake.doc.head.querySelectorAll('link[rel="stylesheet"], style');
      expect(pipStyles.length).toBe(expectedStyleCount);
      expect(pipStyles.length).toBeGreaterThan(0);
      for (const link of Array.from(fake.doc.head.querySelectorAll('link'))) {
        expect(link.getAttribute('rel')).toBe('stylesheet');
        expect(link.getAttribute('href')).toBeTruthy();
      }
      expect(fake.doc.querySelectorAll('script, iframe').length).toBe(0);
      expect(fake.doc.querySelector('[data-testid="terminal-pip-mirror"]')).toBeNull();
      expect(
        Array.from(fake.doc.querySelectorAll<HTMLElement>('pre')).some((node) => node.style.whiteSpace === 'pre-wrap'),
      ).toBeFalse();
      expect(host.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
      expect(host.querySelector('[data-testid="agent-terminal-header"]')).not.toBeNull();
      expect(host.querySelector('[data-testid="agent-terminal-close"]')).not.toBeNull();
      expect(host.querySelector('[data-testid="agent-terminal-window-menu"]')).not.toBeNull();
      expect(host.querySelector('[data-testid="agent-terminal-resize"]')).toBeNull();
      expect(host.classList.contains('is-dragged')).toBeFalse();
      expect(component.minimized()).toBeFalse();
      expect(component.maximized()).toBeFalse();
      expect(component.sessionActive()).toBeTrue();
      expect(localStorage.length).toBe(storageBefore);
      expect(viewer.subscribeEvents).toHaveBeenCalledTimes(1);
      http.expectNone('/api/agent/start');
      http.expectNone('/api/agent/stop');
      http.expectNone('/api/agent/input');
      http.expectNone('/api/file');
    } finally {
      restore();
    }
  });

  it('la terminal es interactiva en PiP: la entrada de xterm llega al pipeline y los controles funcionan', async () => {
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      const area = areaComponent();
      const terminalBefore = (area as unknown as { terminal?: Terminal }).terminal;
      component.refreshPipAvailability();
      fixture.detectChanges();
      http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(component.pipActive()).toBeTrue();
      expect((area as unknown as { terminal?: Terminal }).terminal).toBe(terminalBefore);
      const textarea = fake.doc.querySelector<HTMLTextAreaElement>('textarea.xterm-helper-textarea')!;
      expect(textarea).not.toBeNull();
      expect(fake.doc.querySelector('[data-testid="agent-terminal-header-row1"]')).not.toBeNull();

      area.handleInput('hola');
      const input = http.expectOne('/api/agent/input');
      expect(input.request.body).toEqual({ data: 'hola' });
      input.flush({ ok: true });
      fixture.detectChanges();

      textarea.focus();
      expect(fake.doc.activeElement).toBe(textarea);
      textarea.value = '';
      textarea.dispatchEvent(
        new InputEvent('input', { data: 'q', inputType: 'insertText', bubbles: true, cancelable: true }),
      );
      const keyboardInput = http.expectOne('/api/agent/input');
      expect(keyboardInput.request.body).toEqual({ data: 'q' });
      keyboardInput.flush({ ok: true });
      fixture.detectChanges();

      const menuButton = fake.doc.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!;
      menuButton.click();
      fixture.detectChanges();
      await settle();
      expect(component.windowMenuOpen()).toBeTrue();
      expect(fake.doc.querySelector('[data-testid="window-menu"]')).not.toBeNull();
      const item = fake.doc.querySelector<HTMLElement>('[data-testid="window-menu-item-export"]')!;
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(component.windowMenuOpen()).toBeFalse();
      expect(fake.doc.querySelector('[data-testid="window-menu"]')).toBeNull();
      http.expectNone('/api/agent/start');
      http.expectNone('/api/agent/stop');
      http.expectNone('/api/file');
    } finally {
      restore();
    }
  });

  it('PiP no sanitiza ni reflowa la salida: los datos SSE se escriben tal cual en el xterm real', async () => {
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      const writeSpy = spyOn(Terminal.prototype, 'write').and.callThrough();
      flushInitial(
        rawState(true, {
          buffer: '\u001b[32msalida verde\u001b[0m\r\n\u001b[2Klimpia\u001b[1G',
          gates: [gate('rough-mockups')],
          gateState: 'ok',
        }),
      );
      component.refreshPipAvailability();
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      writeSpy.calls.reset();
      events$.next({ type: 'agent', event: 'data', data: '\u001b[3' });
      events$.next({ type: 'agent', event: 'data', data: '2mnuevo \u001b[0' });
      events$.next({ type: 'agent', event: 'data', data: 'mtexto' });
      fixture.detectChanges();
      expect(
        writeSpy.calls
          .allArgs()
          .slice(0, 3)
          .map((args) => args[0]),
      ).toEqual(['\u001b[3', '2mnuevo \u001b[0', 'mtexto']);
      expect(fake.doc.querySelector('[data-testid="terminal-pip-mirror"]')).toBeNull();
    } finally {
      restore();
    }
  });

  it('redimensionar la ventana PiP reajusta xterm con FitAddon y emite resized al backend', async () => {
    const proposeSpy = spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 72, rows: 21 });
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
      const area = areaComponent();
      const refitSpy = spyOn(area, 'refit').and.callThrough();
      component.refreshPipAvailability();
      fixture.detectChanges();
      proposeSpy.and.returnValue({ cols: 60, rows: 18 });
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      await flushPipAfterRender(fake);

      expect(refitSpy).toHaveBeenCalledTimes(1);
      const openResize = http.expectOne('/api/agent/resize');
      expect(openResize.request.body).toEqual({ cols: 60, rows: 18 });
      openResize.flush({ info: rawState(true)['info'] });
      expect(area.dimensions()).toEqual({ cols: 60, rows: 18 });

      proposeSpy.and.returnValue({ cols: 50, rows: 15 });
      expect(fake.listeners['resize']?.length).toBe(1);
      fake.emit('resize');
      fixture.detectChanges();
      expect(refitSpy).toHaveBeenCalledTimes(2);
      const pipResize = http.expectOne('/api/agent/resize');
      expect(pipResize.request.body).toEqual({ cols: 50, rows: 15 });
      pipResize.flush({ info: rawState(true)['info'] });
      expect(area.dimensions()).toEqual({ cols: 50, rows: 15 });
    } finally {
      restore();
    }
  });

  it('PiP limpia la geometría en línea, espera render y estilos, y solo emite el resize de PiP', async () => {
    const lateLink = document.createElement('link');
    lateLink.rel = 'stylesheet';
    lateLink.href = 'data:text/css,.pip-late-style{}';
    document.head.appendChild(lateLink);
    const fake = fakePipWindow({ inert: true });
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      let pipStylesApplied = false;
      const proposeSpy = spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 100, rows: 30 });
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
      component.position.set({ x: 100, y: 80 });
      component.size.set({ width: 700, height: 420 });
      fixture.detectChanges();
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      expect(host.style.left).toBe('100px');
      expect(host.style.top).toBe('80px');
      expect(host.style.width).toBe('700px');
      expect(host.style.height).toBe('420px');
      component.refreshPipAvailability();
      fixture.detectChanges();
      const area = areaComponent();
      const refitSpy = spyOn(area, 'refit').and.callThrough();
      proposeSpy.and.callFake(() =>
        pipStylesApplied && host.ownerDocument === fake.doc && host.classList.contains('is-pip')
          ? { cols: 60, rows: 18 }
          : { cols: 100, rows: 30 },
      );

      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(host.style.left).toBe('');
      expect(host.style.top).toBe('');
      expect(host.style.width).toBe('');
      expect(host.style.height).toBe('');
      expect(refitSpy).not.toHaveBeenCalled();
      expect(fake.doc.head.querySelectorAll('link[rel="stylesheet"]').length).toBeGreaterThan(0);

      await fixture.whenStable();
      await Promise.resolve();
      fixture.detectChanges();
      await nextAnimationFrame();
      expect(refitSpy).not.toHaveBeenCalled();
      http.expectNone('/api/agent/resize');

      pipStylesApplied = true;
      for (const link of Array.from(fake.doc.head.querySelectorAll('link[rel="stylesheet"]'))) {
        link.dispatchEvent(new Event('load'));
      }
      await Promise.resolve();
      await fixture.whenStable();
      await nextAnimationFrame();
      await nextAnimationFrame();
      fixture.detectChanges();

      expect(refitSpy).toHaveBeenCalledTimes(1);
      const openResize = http.expectOne('/api/agent/resize');
      expect(openResize.request.body).toEqual({ cols: 60, rows: 18 });
      openResize.flush({ info: rawState(true)['info'] });
      expect(area.dimensions()).toEqual({ cols: 60, rows: 18 });

      fake.doc.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      fixture.detectChanges();
      expect(host.ownerDocument).toBe(document);
      await flushPipRenderFrames();
      expect(host.style.left).toBe('100px');
      expect(host.style.top).toBe('80px');
      expect(host.style.width).toBe('700px');
      expect(host.style.height).toBe('420px');
      const leaveResize = http.expectOne('/api/agent/resize');
      expect(leaveResize.request.body).toEqual({ cols: 100, rows: 30 });
      leaveResize.flush({ info: rawState(true)['info'] });
    } finally {
      restore();
      lateLink.remove();
    }
  });

  it('ignora una segunda activación de PiP con requestWindow pendiente', async () => {
    const fake = fakePipWindow();
    let resolvePip!: (value: Window) => void;
    const requestWindow = jasmine.createSpy('requestWindow').and.returnValue(
      new Promise<Window>((resolve) => {
        resolvePip = resolve;
      }),
    );
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      component.refreshPipAvailability();
      fixture.detectChanges();
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      const originalParent = host.parentNode!;
      const pipButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
      pipButton.click();
      pipButton.click();
      pipButton.click();
      expect(requestWindow).toHaveBeenCalledTimes(1);
      expect(component.pipActive()).toBeFalse();

      resolvePip(fake.win as unknown as Window);
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);

      fake.doc.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      fixture.detectChanges();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeFalse();
      expect(host.ownerDocument).toBe(document);
      expect(host.parentNode).toBe(originalParent);
      expect(fake.closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      restore();
    }
  });

  it('detener sesión desde el menú estando en PiP mantiene la ventana PiP abierta y vacía', async () => {
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
      component.refreshPipAvailability();
      fixture.detectChanges();
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();

      fake.doc.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!.click();
      fixture.detectChanges();
      await settle();
      fake.doc.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-stop"]')!.click();
      fixture.detectChanges();
      await settle();
      expect(component.confirmationDialogOpen()).toBeTrue();
      expect(fake.doc.querySelector('#confirmation-title')?.textContent?.trim()).toBe('Detener sesión');
      expect(fake.doc.querySelector('#confirmation-message')?.textContent?.trim()).toBe(
        '¿Detener la sesión activa? Se cerrará el proceso de terminal.',
      );

      fake.doc.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
      fixture.detectChanges();
      const stop = http.expectOne('/api/agent/stop');
      stop.flush({ ok: true, info: rawState(false)['info'] });
      fixture.detectChanges();
      await settle();

      expect(component.confirmationDialogOpen()).toBeFalse();
      expect(component.sessionActive()).toBeFalse();
      expect(component.pipActive()).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);
      expect(fake.doc.body.contains(host)).toBeTrue();
      expect(fake.closeSpy).not.toHaveBeenCalled();
      expect(fake.doc.body.textContent).toContain(TERMINAL_COPY.idleLine1);
    } finally {
      restore();
    }
  });

  it('PiP sin sesión mueve la ventana con el estado vacío y el fallo al abrir muestra la alerta genérica', async () => {
    const fake = fakePipWindow();
    const restoreOk = setPipApi({ requestWindow: jasmine.createSpy('requestWindow').and.resolveTo(fake.win) });
    try {
      flushInitial(rawState(false));
      component.refreshPipAvailability();
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      expect(fake.doc.body.textContent).toContain(TERMINAL_COPY.idleLine1);
      expect(fake.doc.body.textContent).toContain(TERMINAL_COPY.idleLine2);
      fake.doc.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      fixture.detectChanges();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeFalse();
    } finally {
      restoreOk();
    }

    const restoreFail = setPipApi({
      requestWindow: jasmine.createSpy('requestWindow').and.returnValue(Promise.reject(new Error('denegado'))),
    });
    try {
      component.refreshPipAvailability();
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeFalse();
      expect(page.querySelector('[data-testid="terminal-alert"]')?.textContent).toContain(
        'Ocurrió un error inesperado. Inténtalo de nuevo.',
      );
      expect(component.sessionActive()).toBeFalse();
      expect(page.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
    } finally {
      restoreFail();
    }
  });

  it('PiP devuelve la ventana real a su ancla al cerrar con pagehide o toggle y limpia listeners y clases', async () => {
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(true, { gates: [gate('rough-mockups')], gateState: 'ok' }));
      component.refreshPipAvailability();
      fixture.detectChanges();
      http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      const originalParent = host.parentNode!;
      const originalPrevious = host.previousSibling;
      const originalNext = host.nextSibling;
      const pipButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;

      pipButton.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);

      fake.emit('pagehide');
      fixture.detectChanges();
      expect(component.pipActive()).toBeFalse();
      expect(pipButton.getAttribute('aria-pressed')).toBe('false');
      expect(host.ownerDocument).toBe(document);
      expect(host.parentNode).toBe(originalParent);
      expect(host.previousSibling).toBe(originalPrevious);
      expect(host.nextSibling).toBe(originalNext);
      expect(host.classList.contains('is-pip')).toBeFalse();
      expect(fake.doc.body.classList.contains('agent-terminal-pip')).toBeFalse();
      expect(fake.listeners['pagehide']?.length ?? 0).toBe(0);
      expect(fake.listeners['resize']?.length ?? 0).toBe(0);
      expect(Array.from(originalParent.childNodes).some((node) => node.nodeType === Node.COMMENT_NODE)).toBeFalse();
      expect(fake.closeSpy).not.toHaveBeenCalled();

      pipButton.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);
      expect(fake.listeners['pagehide']?.length).toBe(1);
      expect(fake.listeners['resize']?.length).toBe(1);

      pipButton.click();
      fixture.detectChanges();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeFalse();
      expect(host.ownerDocument).toBe(document);
      expect(host.parentNode).toBe(originalParent);
      expect(host.previousSibling).toBe(originalPrevious);
      expect(host.nextSibling).toBe(originalNext);
      expect(host.classList.contains('is-pip')).toBeFalse();
      expect(fake.doc.body.classList.contains('agent-terminal-pip')).toBeFalse();
      expect(fake.closeSpy).toHaveBeenCalledTimes(1);
      expect(fake.listeners['pagehide']?.length ?? 0).toBe(0);
      expect(fake.listeners['resize']?.length ?? 0).toBe(0);
    } finally {
      restore();
    }
  });

  it('cerrar la ventana principal o desmontar la ventana devuelve la ventana real y cierra el PiP abierto', async () => {
    const fake = fakePipWindow();
    const requestWindow = jasmine.createSpy('requestWindow').and.resolveTo(fake.win);
    const restore = setPipApi({ requestWindow });
    try {
      flushInitial(rawState(false));
      component.refreshPipAvailability();
      fixture.detectChanges();
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      const originalParent = host.parentNode!;
      const closeRequested = jasmine.createSpy('closeRequested');
      component.closeRequested.subscribe(closeRequested);
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);
      fake.doc.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!.click();
      fixture.detectChanges();
      expect(fake.closeSpy).toHaveBeenCalledTimes(1);
      expect(component.pipActive()).toBeFalse();
      expect(host.ownerDocument).toBe(document);
      expect(host.parentNode).toBe(originalParent);
      expect(host.classList.contains('is-pip')).toBeFalse();
      expect(fake.doc.body.classList.contains('agent-terminal-pip')).toBeFalse();
      expect(closeRequested).toHaveBeenCalledTimes(1);

      fake.closeSpy.calls.reset();
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.pipActive()).toBeTrue();
      expect(host.ownerDocument).toBe(fake.doc);
      component.ngOnDestroy();
      expect(fake.closeSpy).toHaveBeenCalledTimes(1);
      expect(component.pipActive()).toBeFalse();
      expect(host.ownerDocument).toBe(document);
      expect(host.parentNode).toBe(originalParent);
      expect(fake.listeners['pagehide']?.length ?? 0).toBe(0);
      expect(fake.listeners['resize']?.length ?? 0).toBe(0);
    } finally {
      restore();
    }
  });

  it('arrastrar desde la cabecera mueve la ventana con clase is-dragged y acotado al viewport', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1400, 1000);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const headerHost = page.querySelector<HTMLElement>('app-agent-terminal-header')!;
      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
      expect(headerHost.classList.contains('cursor-move')).toBeTrue();

      const down = pointerEvent('pointerdown', { button: 0, pointerId: 7, clientX: 150, clientY: 100 });
      header.dispatchEvent(down);
      fixture.detectChanges();
      expect(down.defaultPrevented).toBeTrue();
      expect(component.position()).toEqual({ x: 100, y: 80 });
      expect(host.classList.contains('is-dragged')).toBeTrue();
      expect(host.style.left).toBe('100px');
      expect(host.style.top).toBe('80px');

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 7, clientX: 650, clientY: 420 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 600, y: 400 });
      expect(host.style.left).toBe('600px');
      expect(host.style.top).toBe('400px');

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 7, clientX: 5000, clientY: 5000 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 700, y: 580 });
      expect(host.style.left).toBe('700px');
      expect(host.style.top).toBe('580px');

      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 7 }));
      fixture.detectChanges();
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 7, clientX: 10, clientY: 10 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 700, y: 580 });
    } finally {
      restoreViewport();
    }
  });

  it('pointerdown sobre un botón, con botón secundario o sobre [data-no-drag] no inicia arrastre', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1400, 1000);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;

      const menuButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!;
      menuButton.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 110, clientY: 90 }));
      fixture.detectChanges();
      expect(component.position()).toBeNull();
      expect(host.classList.contains('is-dragged')).toBeFalse();

      header.dispatchEvent(pointerEvent('pointerdown', { button: 2, pointerId: 2, clientX: 150, clientY: 100 }));
      fixture.detectChanges();
      expect(component.position()).toBeNull();

      const noDrag = document.createElement('span');
      noDrag.setAttribute('data-no-drag', '');
      header.appendChild(noDrag);
      try {
        noDrag.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 3, clientX: 150, clientY: 100 }));
        fixture.detectChanges();
        expect(component.position()).toBeNull();
        expect(host.classList.contains('is-dragged')).toBeFalse();
      } finally {
        noDrag.remove();
      }
    } finally {
      restoreViewport();
    }
  });

  it('pointerdown en maximizado no arrastra y el manejador de redimensionado se oculta', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1400, 1000);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!.click();
      fixture.detectChanges();
      expect(component.maximized()).toBeTrue();
      expect(page.querySelector('app-agent-terminal-header')!.classList.contains('cursor-move')).toBeFalse();
      expect(page.querySelector('[data-testid="agent-terminal-resize"]')).toBeNull();

      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
      header.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 4, clientX: 150, clientY: 100 }));
      fixture.detectChanges();
      expect(component.position()).toBeNull();
      expect(host.classList.contains('is-dragged')).toBeFalse();
    } finally {
      restoreViewport();
    }
  });

  it('el manejador de redimensionado tiene rol y copy exactos y solo se ve sin maximizar ni minimizar', () => {
    flushInitial(rawState(true));
    const handle = page.querySelector<HTMLElement>('[data-testid="agent-terminal-resize"]')!;
    expect(handle).not.toBeNull();
    expect(handle.classList.contains('agent-terminal-resize')).toBeTrue();
    expect(handle.getAttribute('role')).toBe('separator');
    expect(handle.getAttribute('aria-label')).toBe('Redimensionar terminal del agente');
    expect(handle.getAttribute('title')).toBe('Arrastra para cambiar el tamaño');

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-resize"]')).toBeNull();

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-resize"]')).not.toBeNull();

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-resize"]')).toBeNull();
  });

  it('redimensionar actualiza width y height aplicando mínimos de 640x360 y máximos del viewport', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1200, 800);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const handle = page.querySelector<HTMLElement>('[data-testid="agent-terminal-resize"]')!;

      handle.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 5, clientX: 800, clientY: 500 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 100, y: 80 });

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: 900, clientY: 550 }));
      fixture.detectChanges();
      expect(component.size()).toEqual({ width: 800, height: 470 });
      expect(host.style.width).toBe('800px');
      expect(host.style.height).toBe('470px');

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: -500, clientY: -500 }));
      fixture.detectChanges();
      expect(component.size()).toEqual({ width: 640, height: 360 });
      expect(host.style.width).toBe('640px');
      expect(host.style.height).toBe('360px');

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: 5000, clientY: 5000 }));
      fixture.detectChanges();
      expect(component.size()).toEqual({ width: 1100, height: 720 });

      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 5 }));
      fixture.detectChanges();
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: 100, clientY: 100 }));
      fixture.detectChanges();
      expect(component.size()).toEqual({ width: 1100, height: 720 });
    } finally {
      restoreViewport();
    }
  });

  it('ignora pointermove y pointerup de otro pointerId y cierra el redimensionado con pointercancel', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1200, 800);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const handle = page.querySelector<HTMLElement>('[data-testid="agent-terminal-resize"]')!;
      handle.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 5, clientX: 800, clientY: 500 }));

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 9, clientX: 900, clientY: 550 }));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 9 }));
      fixture.detectChanges();
      expect(component.size()).toBeNull();
      expect(component.position()).toEqual({ x: 100, y: 80 });

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: 820, clientY: 510 }));
      fixture.detectChanges();
      expect(component.size()).toEqual({ width: 720, height: 430 });

      window.dispatchEvent(pointerEvent('pointercancel', { pointerId: 5 }));
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: 1000, clientY: 760 }));
      fixture.detectChanges();
      expect(component.size()).toEqual({ width: 720, height: 430 });
    } finally {
      restoreViewport();
    }
  });

  it('ignora pointermove y pointerup de otro pointerId al arrastrar y termina con pointercancel', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1400, 1000);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
      header.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 3, clientX: 150, clientY: 100 }));

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 4, clientX: 900, clientY: 800 }));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 4 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 100, y: 80 });

      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 3, clientX: 250, clientY: 200 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 200, y: 180 });

      window.dispatchEvent(pointerEvent('pointercancel', { pointerId: 3 }));
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 3, clientX: 600, clientY: 500 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 200, y: 180 });
    } finally {
      restoreViewport();
    }
  });

  it('stopDrag, stopResize y ngOnDestroy eliminan los listeners de window', () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1400, 1000);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const addSpy = spyOn(window, 'addEventListener').and.callThrough();
      const removeSpy = spyOn(window, 'removeEventListener').and.callThrough();
      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
      const handle = page.querySelector<HTMLElement>('[data-testid="agent-terminal-resize"]')!;

      header.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 11, clientX: 150, clientY: 100 }));
      expect(addSpy).toHaveBeenCalledWith('pointermove', jasmine.any(Function));
      expect(addSpy).toHaveBeenCalledWith('pointerup', jasmine.any(Function));
      expect(addSpy).toHaveBeenCalledWith('pointercancel', jasmine.any(Function));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 11 }));
      expect(removeSpy).toHaveBeenCalledWith('pointermove', jasmine.any(Function));
      expect(removeSpy).toHaveBeenCalledWith('pointerup', jasmine.any(Function));
      expect(removeSpy).toHaveBeenCalledWith('pointercancel', jasmine.any(Function));

      addSpy.calls.reset();
      removeSpy.calls.reset();
      handle.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 12, clientX: 800, clientY: 500 }));
      expect(addSpy).toHaveBeenCalledWith('pointermove', jasmine.any(Function));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 12 }));
      expect(removeSpy).toHaveBeenCalledWith('pointermove', jasmine.any(Function));

      removeSpy.calls.reset();
      header.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 13, clientX: 150, clientY: 100 }));
      component.ngOnDestroy();
      expect(removeSpy).toHaveBeenCalledWith('pointermove', jasmine.any(Function));
      expect(removeSpy).toHaveBeenCalledWith('pointerup', jasmine.any(Function));
      expect(removeSpy).toHaveBeenCalledWith('pointercancel', jasmine.any(Function));
      const before = component.position();
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 13, clientX: 900, clientY: 700 }));
      expect(component.position()).toEqual(before);
    } finally {
      restoreViewport();
    }
  });

  it('maximizar conserva y restaura la posición y el tamaño personalizados', async () => {
    flushInitial(rawState(true));
    const restoreViewport = setViewport(1200, 800);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const handle = page.querySelector<HTMLElement>('[data-testid="agent-terminal-resize"]')!;
      handle.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 5, clientX: 800, clientY: 500 }));
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 5, clientX: 900, clientY: 550 }));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 5 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 100, y: 80 });
      expect(component.size()).toEqual({ width: 800, height: 470 });

      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
      header.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 6, clientX: 150, clientY: 100 }));
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 6, clientX: 250, clientY: 200 }));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 6 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 200, y: 180 });
      expect(host.style.left).toBe('200px');
      expect(host.style.width).toBe('800px');

      const maximizeButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;
      maximizeButton.click();
      await settle();
      expect(component.maximized()).toBeTrue();
      expect(host.classList.contains('is-maximized')).toBeTrue();
      expect(host.classList.contains('is-dragged')).toBeFalse();
      expect(host.style.left).toBe('');
      expect(host.style.top).toBe('');
      expect(host.style.width).toBe('');
      expect(host.style.height).toBe('');

      maximizeButton.click();
      await settle();
      expect(component.maximized()).toBeFalse();
      expect(host.classList.contains('is-dragged')).toBeTrue();
      expect(host.style.left).toBe('200px');
      expect(host.style.top).toBe('180px');
      expect(host.style.width).toBe('800px');
      expect(host.style.height).toBe('470px');
      expect(document.activeElement).toBe(maximizeButton);
    } finally {
      restoreViewport();
    }
  });

  it('un resize de la ventana del navegador recoloca la ventana dentro del viewport sin peticiones nuevas', () => {
    flushInitial(rawState(true));
    http.match('/api/agent/resize').forEach((request) => request.flush({ info: rawState(true)['info'] }));
    let restoreViewport = setViewport(1200, 800);
    try {
      const host = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      spyOn(host, 'getBoundingClientRect').and.returnValue(domRect(100, 80, 700, 420));
      const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
      header.dispatchEvent(pointerEvent('pointerdown', { button: 0, pointerId: 8, clientX: 150, clientY: 100 }));
      window.dispatchEvent(pointerEvent('pointermove', { pointerId: 8, clientX: 1200, clientY: 800 }));
      window.dispatchEvent(pointerEvent('pointerup', { pointerId: 8 }));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 500, y: 380 });

      restoreViewport();
      restoreViewport = setViewport(900, 600);
      window.dispatchEvent(new Event('resize'));
      fixture.detectChanges();
      expect(component.position()).toEqual({ x: 200, y: 180 });
      expect(host.style.left).toBe('200px');
      expect(host.style.top).toBe('180px');
      http.expectNone('/api/agent/stop');
      http.expectNone('/api/agent/input');
    } finally {
      restoreViewport();
    }
  });
});
