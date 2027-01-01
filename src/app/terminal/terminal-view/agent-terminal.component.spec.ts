import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { EMPTY, Subject } from 'rxjs';
import { signal } from '@angular/core';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { AgentTerminalComponent } from './agent-terminal.component';
import { TERMINAL_COPY } from './terminal-api.models';

const projectRoot = 'C:\\Proyectos\\Alfa';

function rawState(running: boolean): Record<string, unknown> {
  return {
    info: {
      available: true,
      running,
      cwd: projectRoot,
      pid: running ? 7 : null,
      cols: 100,
      rows: 30,
      command: running ? 'opencode' : '',
      startedAt: null,
      exitCode: null,
      error: null,
      ptyError: null,
    },
    buffer: running ? 'salida' : '',
    files: [],
    metrics: null,
    context: { intent: null, phase: null, stage: null, status: null, contextState: 'no-intent' },
    gates: [],
    gateState: 'manual',
  };
}

describe('AgentTerminalComponent', () => {
  let fixture: ComponentFixture<AgentTerminalComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;
  let events$: Subject<{ type: string; [key: string]: unknown }>;

  beforeEach(async () => {
    localStorage.clear();
    events$ = new Subject();
    await TestBed.configureTestingModule({
      imports: [AgentTerminalComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ViewerDataService,
          useValue: {
            subscribeEvents: () => events$.asObservable(),
            subscribeEventOpenings: () => EMPTY,
            activeSpace: signal('default'),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AgentTerminalComponent);
    fixture.componentRef.setInput('token', 'local-token');
    fixture.componentRef.setInput('projectRoot', projectRoot);
    http = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
  });

  afterEach(() => {
    fixture.destroy();
    http.match(() => true).forEach((request) => request.flush(rawState(false)));
    http.verify();
    localStorage.clear();
  });

  it('alberga TerminalWindow con el selector app-agent-terminal y carga el estado', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    expect(page.querySelector('app-terminal-window')).not.toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal"]')?.getAttribute('role')).toBe('dialog');
    const title = page.querySelector('h2#agent-terminal-heading')!;
    expect(title.textContent).toContain(TERMINAL_COPY.title);
    const start = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(start.getAttribute('aria-label')).toBe(TERMINAL_COPY.startAriaLabel);
    expect(page.textContent).toContain(TERMINAL_COPY.idleLine1);
  });

  it('inicia con un lanzador permitido desde el menú y guarda el último lanzador', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    const menu = page.querySelector('[role="menu"]')!;
    expect(Array.from(menu.querySelectorAll('[data-command]')).map((item) => item.textContent?.trim())).toEqual([
      'opencode',
      'claude',
      'kiro-cli',
      'Otro (solo terminal)',
    ]);
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    const start = http.expectOne('/api/agent/start');
    expect(start.request.body).toEqual(
      jasmine.objectContaining({ command: 'opencode', cols: jasmine.any(Number), rows: jasmine.any(Number) }),
    );
    expect(start.request.headers.get('x-viewer-token')).toBe('local-token');
    start.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
    const stored = JSON.parse(localStorage.getItem('aidlc-viewer:terminal:default:C-Proyectos-Alfa')!) as {
      lastLauncher: string;
    };
    expect(stored.lastLauncher).toBe('opencode');
  });

  it('muestra el error de allowlist con Elegir lanzador', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-other"]')!.click();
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
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(TERMINAL_COPY.allowlist);
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(
      TERMINAL_COPY.chooseLauncher,
    );
  });
});
