import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TerminalViewComponent } from './terminal-view.component';
import { DRAFT_STORAGE_KEY } from './terminal-file.models';
import { SelectedDocumentService } from '../../document/services/selected-document.service';
import { ActivityDataService } from '../../activity/services/activity-data.service';
import { AiActionsService } from '../../ai/ai-actions.service';
import { NEVER, of } from 'rxjs';
import { ACTIVE_SPACE_STORAGE_KEY, ViewerDataService } from '../../intents/services/viewer-data.service';

class TerminalEventSource {
  static instances: TerminalEventSource[] = [];
  onmessage: ((event: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    TerminalEventSource.instances.push(this);
  }
  close(): void {
    this.closed = true;
  }
}

describe('Terminal y eventos compartidos', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    TerminalEventSource.instances = [];
    spyOn(window, 'EventSource').and.callFake(function (url) {
      return new TerminalEventSource(String(url)) as unknown as EventSource;
    });
    await TestBed.configureTestingModule({
      imports: [TerminalViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  });

  it('no duplica la carga al abrir y refresca tras reconectar sin perder el borrador', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const source = TerminalEventSource.instances[0];
    source.onopen?.();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    const editor = fixture.componentInstance['editor'];
    editor.load({ path: 'a.md', content: 'original', version: '1' });
    editor.text = 'borrador';
    source.onerror?.();
    source.onopen?.();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    expect(editor.text).toBe('borrador');
    expect(TerminalEventSource.instances.length).toBe(1);
    fixture.destroy();
  }, 10000);

  it('recupera tras reconectar durante un overview que termina en error', () => {
    // Given: la carga inicial sigue pendiente cuando el SSE vuelve a abrirse.
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const source = TerminalEventSource.instances[0];
    source.onopen?.();
    const pending = http.expectOne('/api/overview?edited=1');
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    source.onerror?.();
    source.onopen?.();
    http.expectNone('/api/overview?edited=1');
    // When: la petición anterior al corte falla.
    pending.flush({ detail: 'Sin conexión' }, { status: 503, statusText: 'Unavailable' });
    // Then: una consulta posterior recupera la vista sin otro evento o focus.
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'recuperado', editedFiles: [] });
    expect(fixture.componentInstance['overviewLoading']).toBeFalse();
    expect(fixture.componentInstance['overviewError']).toBe('');
    expect(fixture.componentInstance['project']).toBe('recuperado');
    http.expectNone('/api/overview?edited=1');
    fixture.destroy();
  }, 10000);

  it('agrupa reaperturas pendientes y reemplaza la respuesta anterior al corte', () => {
    // Given: un overview iniciado antes del corte y varias reaperturas SSE.
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const source = TerminalEventSource.instances[0];
    source.onopen?.();
    const pending = http.expectOne('/api/overview?edited=1');
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    for (let i = 0; i < 3; i++) {
      source.onerror?.();
      source.onopen?.();
    }
    fixture.componentInstance['refreshOnFocus']();
    http.expectNone('/api/overview?edited=1');
    // When: llega una respuesta válida pero anterior al corte.
    pending.flush({ token: 'local', project: 'p', editContext: 'anterior', editedFiles: [] });
    // Then: se consulta una sola vez el estado posterior, sin peticiones simultáneas.
    const recovery = http.expectOne('/api/overview?edited=1');
    expect(fixture.componentInstance['overviewLoading']).toBeTrue();
    http.expectNone('/api/overview?edited=1');
    recovery.flush({
      token: 'local',
      project: 'p',
      editContext: 'actual',
      editedFiles: [{ path: 'actual.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'actual.md', content: 'actual', version: '2' });
    expect(fixture.componentInstance['agentFiles'].map((file) => file.path)).toEqual(['actual.md']);
    expect(fixture.componentInstance['overviewLoading']).toBeFalse();
    http.expectNone('/api/overview?edited=1');
    fixture.destroy();
  }, 10000);

  it('descarta la recuperación pendiente y las respuestas del space anterior', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const source = TerminalEventSource.instances[0];
    source.onopen?.();
    const old = http.expectOne('/api/overview?edited=1');
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    source.onerror?.();
    source.onopen?.();
    TestBed.inject(ViewerDataService).setActiveSpace('beta');
    fixture.detectChanges();
    const current = http.expectOne('/api/overview?edited=1&space=beta');
    old.flush({ token: 'old', project: 'anterior', editedFiles: [] });
    expect(fixture.componentInstance['project']).not.toBe('anterior');
    current.flush({ token: 'local', project: 'nuevo', space: 'beta', editedFiles: [] });
    expect(fixture.componentInstance['project']).toBe('nuevo');
    http.expectNone('/api/overview?edited=1&space=beta');
    expect(fixture.componentInstance['overviewLoading']).toBeFalse();
    fixture.destroy();
  }, 10000);

  it('al destruir cancela overview e invalidación sin reabrir ni consultar', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const source = TerminalEventSource.instances[0];
    source.onopen?.();
    const pending = http.expectOne('/api/overview?edited=1');
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    source.onerror?.();
    source.onopen?.();
    fixture.destroy();
    expect(pending.cancelled).toBeTrue();
    expect(fixture.componentInstance['overviewRecoveryPending']).toBeFalse();
    http.expectNone('/api/overview?edited=1');
  }, 10000);

  it('recibe ediciones compartidas del proyecto y descarta las de otro proyecto', () => {
    const viewer = TestBed.inject(ViewerDataService);
    const persistent = viewer.subscribeEvents().subscribe();
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    const source = TerminalEventSource.instances[0];
    const message = (project: string) =>
      source.onmessage?.({
        data: JSON.stringify({
          type: 'agent',
          event: 'edited',
          project,
          context: 'x',
          files: [{ path: 'a.md', editedAt: 1 }],
        }),
      });
    message('otro');
    expect(fixture.componentInstance['agentFiles']).toEqual([]);
    message('p');
    expect(fixture.componentInstance['agentFiles'].map((file) => file.path)).toEqual(['a.md']);
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'actualizado', version: '1' });
    fixture.destroy();
    expect(source.closed).toBeFalse();
    persistent.unsubscribe();
    expect(source.closed).toBeTrue();
  });

  it('cambia space, ignora callbacks antiguos y carga el nuevo sin conexiones privadas', () => {
    const viewer = TestBed.inject(ViewerDataService);
    const persistent = viewer.subscribeEvents().subscribe();
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    const old = TerminalEventSource.instances[0];
    const late = old.onmessage;
    viewer.setActiveSpace('beta');
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1&space=beta').flush({ token: 'local', project: 'p', editedFiles: [] });
    late?.({ data: '{"type":"agent","event":"edited","project":"p","context":"x","files":[{"path":"viejo.md"}]}' });
    expect(fixture.componentInstance['agentFiles']).toEqual([]);
    expect(old.closed).toBeTrue();
    expect(TerminalEventSource.instances.filter((source) => !source.closed).map((source) => source.url)).toEqual([
      '/api/events?space=beta',
    ]);
    fixture.destroy();
    persistent.unsubscribe();
  });

  it('al cerrar la ventana del agente enfoca el botón robot y al reabrir enfoca Iniciar', async () => {
    const idleState = {
      info: {
        available: true,
        running: false,
        cwd: 'C:\\Proyectos\\Alfa',
        pid: null,
        cols: 100,
        rows: 30,
        command: '',
        startedAt: null,
        exitCode: null,
        error: null,
        ptyError: null,
      },
      buffer: '',
      files: [],
      metrics: null,
      context: { intent: null, phase: null, stage: null, status: null, contextState: 'no-intent' },
      gates: [],
      gateState: 'manual',
    };
    const fixture = TestBed.createComponent(TerminalViewComponent);
    const root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'C:\\Proyectos\\Alfa', editedFiles: [] });
    http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
    const toggle = root.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-toggle"]')!;
    toggle.click();
    fixture.detectChanges();
    http.expectOne('/api/agent').flush(idleState);
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="agent-terminal"]')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);

    toggle.click();
    fixture.detectChanges();
    http.expectOne('/api/agent').flush(idleState);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(root.querySelector('[data-testid="agent-terminal-start"]'));
    http
      .match((request) => request.url === '/api/overview')
      .forEach((request) => request.flush({ token: 'local', project: 'C:\\Proyectos\\Alfa', editedFiles: [] }));
    fixture.destroy();
  }, 15000);
});

describe('TerminalViewComponent', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [TerminalViewComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivityDataService,
          useValue: { getActivity: () => of({ events: [], dropped: 0 }), subscribeEvents: () => NEVER },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    http.verify();
  });

  it('distingue visualmente archivos Markdown, PDF, imágenes y código', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    const icon = (path: string) => fixture.componentInstance['fileIcon'](path);
    expect(icon('guia.md')).toContain('fa-markdown');
    expect(icon('reporte.pdf')).toContain('text-red');
    expect(icon('foto.png')).toContain('fa-file-image');
    expect(icon('codigo.ts')).toContain('fa-file-code');
    expect(icon('datos.json')).toContain('text-orange');
    fixture.destroy();
  });

  it('muestra el nombre del intent activo, abre el modal para cambiar y carga el árbol del intent', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const base = 'aidlc/spaces/default/intents/';
    const active = `${base}uno/inception/domain-design/a.md`;
    const other = `${base}dos/construction/code-generation/b.md`;
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      documentRoot: 'aidlc',
      space: 'default',
      intents: [
        { dirName: 'uno', title: 'Uno', active: true },
        { dirName: 'dos', title: 'Dos' },
      ],
      gitEditedFiles: [
        { path: other, editedAt: 3 },
        { path: active, editedAt: 2 },
        { path: 'src/a.ts', editedAt: 1 },
      ],
    });
    const request = http.expectOne('/api/agent/file');
    expect(request.request.body.path).toBe(active);
    request.flush({ path: active, content: '# Uno', version: '1' });
    http
      .expectOne((req) => req.url === '/api/ls' && req.params.get('path') === 'spaces/default/intents/uno')
      .flush({ items: [{ name: 'inception', dir: true }] });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('#edited-file-intent')).toBeNull();
    const trigger = page.querySelector<HTMLButtonElement>('[data-testid="intent-picker-open"]')!;
    expect(trigger.textContent).toContain('Uno');
    expect(trigger.textContent).not.toContain('(activo)');
    expect(page.querySelector('[aria-label="Árbol de archivos del intent"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="tree-directory"]')?.textContent).toContain('inception');
    expect(page.querySelector('[data-testid="latest-modified"]')?.textContent).toContain('Último modificado');
    expect(page.querySelector('[data-testid="latest-modified"]')?.textContent).toContain('a.md');

    trigger.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="intent-dialog"]')).not.toBeNull();
    const search = page.querySelector<HTMLInputElement>('[data-testid="intent-search"]')!;
    search.value = 'dos';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelectorAll('[role="option"]').length).toBe(1);
    const dos = page.querySelector<HTMLButtonElement>('[data-testid="intent-option-dos"]')!;
    expect(dos.textContent).toContain('Dos');
    dos.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="intent-dialog"]')).toBeNull();
    expect(trigger.textContent).toContain('Dos');
    http
      .expectOne((req) => req.url === '/api/ls' && req.params.get('path') === 'spaces/default/intents/dos')
      .flush({ items: [{ name: 'construction', dir: true }] });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="tree-directory"]')?.textContent).toContain('construction');

    trigger.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="intent-option-all"]')!.click();
    fixture.detectChanges();
    expect(trigger.textContent).toContain('Todos los archivos');
    const paths = () =>
      Array.from(page.querySelectorAll('[data-testid="agent-file"]')).map((node) => node.getAttribute('title'));
    expect(paths()).toEqual([other, active, 'src/a.ts']);
    fixture.destroy();
  });

  it('cierra el modal de intent con Escape o con el fondo', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      documentRoot: 'aidlc',
      space: 'default',
      intents: [
        { dirName: 'uno', title: 'Uno', active: true },
        { dirName: 'dos', title: 'Dos' },
      ],
      editedFiles: [],
    });
    http
      .expectOne((req) => req.url === '/api/ls' && req.params.get('path') === 'spaces/default/intents/uno')
      .flush({ items: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const trigger = page.querySelector<HTMLButtonElement>('[data-testid="intent-picker-open"]')!;
    trigger.click();
    fixture.detectChanges();
    const search = page.querySelector<HTMLInputElement>('[data-testid="intent-search"]')!;
    search.value = 'sin-coincidencias';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="intent-list-empty"]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="intent-dialog"]')).toBeNull();
    expect(trigger.textContent).toContain('Uno');
    trigger.click();
    fixture.detectChanges();
    (page.querySelector('[data-testid="intent-dialog-backdrop"]') as HTMLElement).click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="intent-dialog"]')).toBeNull();
    fixture.destroy();
  });

  it('identifica el último archivo modificado en la cabecera y dentro del árbol', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const path = 'aidlc/spaces/default/intents/uno/a.md';
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      documentRoot: 'aidlc',
      space: 'default',
      intents: [{ dirName: 'uno', title: 'Uno', active: true }],
      gitEditedFiles: [
        { path, editedAt: 20 },
        { path: 'aidlc/spaces/default/intents/uno/b.md', editedAt: 10 },
      ],
    });
    const fileRequest = http.expectOne('/api/agent/file');
    expect(fileRequest.request.body.path).toBe(path);
    fileRequest.flush({ path, content: '# Último', version: '1' });
    http
      .expectOne((req) => req.url === '/api/ls' && req.params.get('path') === 'spaces/default/intents/uno')
      .flush({ items: [{ name: 'a.md', dir: false }] });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[data-testid="latest-modified"]')?.textContent).toContain('Último modificado');
    expect(page.querySelector('[data-testid="latest-modified"]')?.textContent).toContain('a.md');
    const latest = page.querySelector('[data-testid="tree-latest"]');
    expect(latest?.textContent).toContain('Último');
    expect(latest?.closest('[data-testid="tree-file"]')?.getAttribute('title')).toContain('/uno/a.md');
    fixture.destroy();
  });

  it('despliega automáticamente la carpeta de la etapa actual del intent', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      documentRoot: 'aidlc',
      space: 'default',
      intents: [{ dirName: 'uno', title: 'Uno', active: true, current: 'domain-design', currentPhase: 'inception' }],
      editedFiles: [],
      gitEditedFiles: [],
    });
    const root = 'spaces/default/intents/uno';
    http
      .expectOne((request) => request.url === '/api/ls' && request.params.get('path') === root)
      .flush({
        items: [
          { name: 'inception', dir: true },
          { name: 'construction', dir: true },
        ],
      });
    http
      .expectOne((request) => request.url === '/api/ls' && request.params.get('path') === `${root}/inception`)
      .flush({ items: [{ name: 'domain-design', dir: true }] });
    http
      .expectOne(
        (request) => request.url === '/api/ls' && request.params.get('path') === `${root}/inception/domain-design`,
      )
      .flush({ items: [{ name: 'resumen.md', dir: false }] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const folder = (folderPath: string) =>
      page.querySelector<HTMLButtonElement>(`[data-testid="tree-directory"][title="${root}/${folderPath}"]`);
    expect(folder('inception')?.getAttribute('aria-expanded')).toBe('true');
    expect(folder('inception/domain-design')?.getAttribute('aria-expanded')).toBe('true');
    expect(folder('construction')?.getAttribute('aria-expanded')).toBe('false');
    expect(page.querySelector('[data-testid="tree-file"]')?.textContent).toContain('resumen.md');
    fixture.destroy();
  });

  it('despliega fase, unidad y etapa actual en construcción', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      documentRoot: 'aidlc',
      space: 'default',
      intents: [
        {
          dirName: 'uno',
          title: 'Uno',
          active: true,
          current: 'code-generation',
          currentPhase: 'construction',
          currentUnit: 'U1',
        },
      ],
      editedFiles: [],
      gitEditedFiles: [],
    });
    const root = 'spaces/default/intents/uno';
    http
      .expectOne((request) => request.url === '/api/ls' && request.params.get('path') === root)
      .flush({ items: [{ name: 'construction', dir: true }] });
    http
      .expectOne((request) => request.url === '/api/ls' && request.params.get('path') === `${root}/construction`)
      .flush({ items: [{ name: 'u1-demo', dir: true }] });
    http
      .expectOne(
        (request) => request.url === '/api/ls' && request.params.get('path') === `${root}/construction/u1-demo`,
      )
      .flush({ items: [{ name: 'code-generation', dir: true }] });
    http
      .expectOne(
        (request) =>
          request.url === '/api/ls' && request.params.get('path') === `${root}/construction/u1-demo/code-generation`,
      )
      .flush({ items: [{ name: 'plan.md', dir: false }] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const folders = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="tree-directory"]'));
    expect(folders.map((folder) => folder.textContent?.trim())).toEqual(['construction', 'u1-demo', 'code-generation']);
    expect(folders.every((folder) => folder.getAttribute('aria-expanded') === 'true')).toBe(true);
    expect(page.querySelector('[data-testid="tree-file"]')?.textContent).toContain('plan.md');
    fixture.destroy();
  });

  it('muestra «Todos los archivos» si no hay intent activo', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      intents: [],
      gitEditedFiles: [],
    });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('#edited-file-intent')).toBeNull();
    expect(page.querySelector('[data-testid="intent-picker-open"]')?.textContent).toContain('Todos los archivos');
    fixture.destroy();
  });

  it('abre el árbol cuando el intent no tiene cambios y permite explorar carpetas y abrir archivos', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      documentRoot: 'aidlc',
      space: 'default',
      intents: [{ dirName: 'uno', active: true }],
      editedFiles: [],
      gitEditedFiles: [],
    });
    const root = 'spaces/default/intents/uno';
    http
      .expectOne((request) => request.url === '/api/ls' && request.params.get('path') === root)
      .flush({ items: [{ name: 'inception', dir: true }] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[aria-label="Árbol de archivos del intent"]')).not.toBeNull();
    page.querySelector<HTMLButtonElement>('[data-testid="tree-directory"]')!.click();
    http
      .expectOne((request) => request.url === '/api/ls' && request.params.get('path') === `${root}/inception`)
      .flush({ items: [{ name: 'resumen.md', dir: false }] });
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="tree-file"]')!.click();
    const read = http.expectOne('/api/agent/file');
    expect(read.request.body.path).toBe(`aidlc/${root}/inception/resumen.md`);
    read.flush({ path: `aidlc/${root}/inception/resumen.md`, content: '# Resumen', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-markdown"] h1')?.textContent).toBe('Resumen');
    fixture.destroy();
  });

  it('conserva zoom, pantalla completa y acciones de IA sobre el archivo', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: '# Prueba', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const ai = spyOn(TestBed.inject(AiActionsService), 'request');
    page.querySelector<HTMLButtonElement>('[aria-label="Acercar"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[aria-label="Restablecer zoom (actual: 110%)"]')).not.toBeNull();
    page.querySelector<HTMLButtonElement>('[data-testid="file-analyze"]')!.click();
    expect(ai).toHaveBeenCalledWith({ kind: 'summarize', path: 'a.md', blockText: '# Prueba' });
    const viewer = page.querySelector<HTMLElement>('.file-viewer')!;
    spyOn(viewer, 'requestFullscreen').and.returnValue(Promise.reject(new Error('no disponible')));
    spyOnProperty(document, 'fullscreenEnabled', 'get').and.returnValue(true);
    page.querySelector<HTMLButtonElement>('[data-testid="viewer-fullscreen"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(viewer.classList.contains('is-expanded')).toBeTrue();
    page.querySelector<HTMLButtonElement>('[data-testid="viewer-fullscreen"]')!.click();
    fixture.detectChanges();
    expect(viewer.classList.contains('is-expanded')).toBeFalse();
    fixture.destroy();
  });

  it('copia la ruta completa de trabajo y conserva los controles del archivo', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const project = 'C:\\proyectos\\ruta extensa\\proyecto';
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project,
      gitEditedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: '# Prueba', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const write = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
    page.querySelector<HTMLButtonElement>('[aria-label="Copiar ruta"]')!.click();
    await fixture.whenStable();
    expect(write).toHaveBeenCalledWith(project);
    for (const id of ['file-edit', 'file-reload', 'file-copy', 'file-analyze', 'file-ask', 'viewer-fullscreen']) {
      expect(page.querySelector(`[data-testid="${id}"]`))
        .withContext(id)
        .not.toBeNull();
    }
    expect(page.querySelector('[aria-label="Zoom del visor"]')).not.toBeNull();
    fixture.destroy();
  });

  it('presenta una franja compacta de una fila con controles de icono accesibles', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http
      .expectOne('/api/overview?edited=1')
      .flush({ token: 'local', project: 'C:\\proyectos\\ejemplo', editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const row = page.querySelector<HTMLElement>('[data-testid="terminal-toolbar"]')!;
    expect(row).not.toBeNull();
    expect(row.querySelector('app-terminal-agents')).not.toBeNull();
    expect(row.querySelector('[data-testid="terminal-divider"]')).not.toBeNull();
    expect(row.querySelector('[data-testid="terminal-path"]')).toBeNull();
    const pathRow = page.querySelector<HTMLElement>('[data-testid="terminal-path-row"]')!;
    expect(pathRow.querySelector('[data-testid="terminal-path"]')?.getAttribute('title')).toBe(
      'C:\\proyectos\\ejemplo',
    );
    expect(pathRow.querySelector('[aria-label="Copiar ruta"]')?.textContent?.trim()).toBe('');
    expect(row.querySelector('[aria-label="Terminal"]')?.classList.contains('ml-auto')).toBeTrue();
    expect(row.querySelector('[data-testid="windows-terminal-toggle"]')?.textContent?.trim()).toBe('');
    expect(row.textContent).not.toContain('Sesión externa');
    expect(row.textContent).not.toContain('Windows Terminal');
    fixture.destroy();
  });

  it('alinea espacio de trabajo y controles en la fila superior con nombre accesible', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const row = page.querySelector('[data-testid="terminal-top-row"]')!;
    expect(row).not.toBeNull();
    expect(row.querySelector('[aria-label="Cambiar espacio de trabajo"]')).not.toBeNull();
    expect(row.querySelector('[aria-label="Cambiar espacio de trabajo"]')?.textContent?.trim()).toBe('');
    expect(row.querySelector('[data-testid="terminal-toolbar"]')).not.toBeNull();
    expect(page.querySelector('#terminal-heading')?.classList.contains('sr-only')).toBeTrue();
    expect(page.textContent).not.toContain('Terminal externa y exploración de archivos asistida por IA');
    fixture.destroy();
  });

  it('permite desplegar el selector accesible de terminal', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const toggle = page.querySelector<HTMLButtonElement>('[data-testid="windows-terminal-toggle"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(getComputedStyle(page.querySelector<HTMLElement>('#windows-terminal-options')!).display).toBe('none');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const menu = page.querySelector<HTMLElement>('#windows-terminal-options')!;
    expect(getComputedStyle(menu).display).not.toBe('none');
    expect(page.querySelector('[data-testid="windows-terminal-window"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="windows-terminal-tab"]')).not.toBeNull();
    const viewerHeader = page.querySelector<HTMLElement>('[data-testid="file-viewer-header"]')!;
    expect(getComputedStyle(viewerHeader).position).not.toBe('sticky');
    const menuRect = menu.getBoundingClientRect();
    expect(
      menu.contains(document.elementFromPoint(menuRect.left + menuRect.width / 2, menuRect.bottom - 8)),
    ).toBeTrue();
    fixture.destroy();
  });

  it('muestra solo el icono de pantalla completa en la esquina superior derecha del visor', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const button = page.querySelector<HTMLButtonElement>('[data-testid="viewer-fullscreen"]')!;
    expect(button.textContent?.trim()).toBe('');
    expect(button.querySelector('i')).not.toBeNull();
    expect(button.getAttribute('aria-label')).toBe('Pantalla completa');
    expect(button.classList.contains('shrink-0')).toBeTrue();
    fixture.destroy();
  });

  it('pide confirmación antes de salir de la vista con un borrador', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    const editor = fixture.componentInstance['editor'];
    editor.load({ path: 'a.md', content: 'original', version: '1' });
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    expect(fixture.componentInstance.canDeactivate()).toBeTrue();
    expect(confirm).not.toHaveBeenCalled();
    editor.text = 'borrador';
    expect(fixture.componentInstance.canDeactivate()).toBeFalse();
    expect(editor.text).toBe('borrador');
    confirm.and.returnValue(true);
    expect(fixture.componentInstance.canDeactivate()).toBeTrue();
    editor.busy = true;
    expect(fixture.componentInstance.canDeactivate()).toBeFalse();
    fixture.destroy();
  });

  it('mantiene pestañas únicas al abrir archivos y permite cerrar una sin cerrar las demás', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [
        { path: 'a.md', editedAt: 2 },
        { path: 'b.md', editedAt: 1 },
      ],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'a', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="agent-file"][title="b.md"]')!.click();
    http.expectOne('/api/agent/file').flush({ path: 'b.md', content: 'b', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="file-tab"]').length).toBe(2);
    page.querySelector<HTMLButtonElement>('[data-testid="file-tab"][title="a.md"]')!.click();
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'a', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="file-tab"]').length).toBe(2);
    page.querySelector<HTMLButtonElement>('[data-testid="file-tab-close"][aria-label="Cerrar b.md"]')!.click();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="file-tab"]').length).toBe(0);
    expect(page.querySelector('[data-testid="file-tabs"]')).toBeNull();
    expect(page.querySelector('[data-testid="viewer-file-name"]')?.textContent).toContain('a.md');
    fixture.destroy();
  });

  it('conserva la pestaña y el borrador al cancelar o fallar el guardado antes de cerrar', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'original', version: '1' });
    await fixture.whenStable();
    fixture.componentInstance['editor'].text = 'borrador';
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="file-tab-close"]')!.click();
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'original', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="file-cancel"]')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['editor'].text).toBe('borrador');
    page.querySelector<HTMLButtonElement>('[data-testid="file-tab-close"]')!.click();
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'original', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="file-save-next"]')!.click();
    http.expectOne('/api/agent/file').flush({ detail: 'Error de disco' }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance['editor'].text).toBe('borrador');
    expect(page.querySelector('[data-testid="viewer-file-name"]')?.textContent).toContain('a.md');
    expect(page.textContent).toContain('Error de disco');
    page.querySelector<HTMLButtonElement>('[data-testid="file-save-next"]')!.click();
    const save = http.expectOne('/api/agent/file');
    expect(save.request.body.content).toBe('borrador');
    save.flush({ path: 'a.md', content: 'borrador', version: '2' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="viewer-file-name"]')).toBeNull();
    expect(fixture.componentInstance['editor'].current).toBeNull();
    fixture.destroy();
  });

  it('permite descartar al cerrar y protege ante una versión externa distinta', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'original', version: '1' });
    await fixture.whenStable();
    fixture.componentInstance['editor'].text = 'borrador';
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const close = () => page.querySelector<HTMLButtonElement>('[data-testid="file-tab-close"]')!.click();
    close();
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'externo', version: '2' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-save-next"]')).toBeNull();
    expect(page.querySelector('[data-testid="file-reload-conflict"]')).not.toBeNull();
    page.querySelector<HTMLButtonElement>('[data-testid="file-cancel"]')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['editor'].text).toBe('borrador');
    close();
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'externo', version: '2' });
    await fixture.whenStable();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="file-reload-conflict"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="viewer-file-name"]')).toBeNull();
    expect(fixture.componentInstance['editor'].current).toBeNull();
    fixture.destroy();
  });

  it('advierte al recargar cuando existe un borrador y no advierte si está limpio', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    const editor = fixture.componentInstance['editor'];
    editor.load({ path: 'notas.md', content: 'original', version: '1' });
    const clean = new Event('beforeunload', { cancelable: true });
    fixture.componentInstance['warnBeforeUnload'](clean);
    expect(clean.defaultPrevented).toBeFalse();
    editor.text = 'borrador';
    const dirty = new Event('beforeunload', { cancelable: true });
    fixture.componentInstance['warnBeforeUnload'](dirty);
    expect(dirty.defaultPrevented).toBeTrue();
    fixture.destroy();
  });

  it('conserva el proyecto y el borrador si se rechaza el cambio de proyecto', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'anterior', editedFiles: [] });
    const editor = fixture.componentInstance['editor'];
    editor.load({ path: 'notas.md', content: 'original', version: '1' });
    editor.text = 'borrador';
    spyOn(window, 'confirm').and.returnValue(false);
    fixture.componentInstance['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({ token: 'nuevo', project: 'nuevo', editedFiles: [] });
    expect(window.confirm).toHaveBeenCalled();
    expect(fixture.componentInstance['project']).toBe('anterior');
    expect(editor.text).toBe('borrador');
    expect(JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY)!)).toEqual(
      jasmine.objectContaining({ project: 'anterior', path: 'notas.md', content: 'borrador', version: '1' }),
    );
    fixture.destroy();
  });

  it('limpia atómicamente el archivo al cambiar de proyecto aunque coincida el contexto de edición', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editContext: 'mismo',
      editedFiles: [{ path: 'a.md', editedAt: 2 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'contenido anterior', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component['editor'].text).toBe('contenido anterior');
    component['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'nuevo',
      project: 'nuevo',
      editContext: 'mismo',
      editedFiles: [],
    });
    fixture.detectChanges();
    expect(component['editor'].current).toBeNull();
    expect(component['editor'].text).toBe('');
    expect(component['tabs'].paths).toEqual([]);
    http.expectNone('/api/agent/file');
    expect(fixture.nativeElement.textContent).toContain('Selecciona un archivo de la lista');
    fixture.destroy();
  });

  it('no conserva contenido del proyecto anterior cuando el nuevo proyecto repite contexto y ruta', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editContext: 'mismo',
      editedFiles: [{ path: 'a.md', editedAt: 2 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'contenido anterior', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'nuevo',
      project: 'nuevo',
      editContext: 'mismo',
      editedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    fixture.detectChanges();
    expect(component['editor'].current).toBeNull();
    expect(component['editor'].text).toBe('');
    const read = http.expectOne('/api/agent/file');
    expect(read.request.body).toEqual(jasmine.objectContaining({ project: 'nuevo', path: 'a.md', action: 'read' }));
    read.flush({ path: 'a.md', content: 'contenido nuevo', version: '5' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component['editor'].text).toBe('contenido nuevo');
    expect(component['tabs'].paths).toEqual(['a.md']);
    expect(fixture.nativeElement.textContent).not.toContain('contenido anterior');
    fixture.destroy();
  });

  it('restaura un borrador local al volver al proyecto anterior, lo conserva al recargar y lo limpia al guardar', async () => {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        project: 'anterior',
        path: 'notas.md',
        content: 'borrador durable',
        baseContent: 'original',
        version: '1',
      }),
    );
    const first = TestBed.createComponent(TerminalViewComponent);
    first.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editedFiles: [{ path: 'notas.md', editedAt: 2 }],
    });
    first.detectChanges();
    const firstComponent = first.componentInstance;
    expect(firstComponent['editor'].current?.path).toBe('notas.md');
    expect(firstComponent['editor'].text).toBe('borrador durable');
    expect(firstComponent['editor'].dirty).toBeTrue();
    expect(firstComponent['tabs'].paths).toEqual(['notas.md']);
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(first.nativeElement.querySelector('[data-testid="draft-recovery"]')).not.toBeNull();
    http.expectNone('/api/agent/file');
    first.destroy();

    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editedFiles: [{ path: 'notas.md', editedAt: 2 }],
    });
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component['editor'].text).toBe('borrador durable');
    expect(component['editor'].dirty).toBeTrue();
    expect(component['tabs'].paths).toEqual(['notas.md']);
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    http.expectNone('/api/agent/file');
    component['editor'].editing = true;
    fixture.detectChanges();
    component['save']();
    const write = http.expectOne('/api/agent/file');
    expect(write.request.body).toEqual(
      jasmine.objectContaining({
        action: 'write',
        project: 'anterior',
        path: 'notas.md',
        content: 'borrador durable',
        version: '1',
      }),
    );
    write.flush({ path: 'notas.md', content: 'borrador durable', version: '2' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component['editor'].dirty).toBeFalse();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="draft-recovery"]')).toBeNull();
    fixture.destroy();
  });

  it('limpia la copia local al descartar explícitamente un borrador restaurado', () => {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        project: 'anterior',
        path: 'notas.md',
        content: 'borrador durable',
        baseContent: 'original',
        version: '1',
      }),
    );
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editedFiles: [{ path: 'notas.md', editedAt: 2 }],
    });
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component['editor'].text).toBe('borrador durable');
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    component['editor'].editing = true;
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="file-discard"]')!.click();
    fixture.detectChanges();
    expect(component['editor'].dirty).toBeFalse();
    expect(component['editor'].text).toBe('original');
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(page.querySelector('[data-testid="draft-recovery"]')).toBeNull();
    fixture.destroy();
  });

  it('permite copiar o descartar una copia local de otro proyecto y avisa si falla el portapapeles', async () => {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        project: 'anterior',
        path: 'notas.md',
        content: 'borrador durable',
        baseContent: 'original',
        version: '1',
      }),
    );
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'nuevo', project: 'nuevo', editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[data-testid="draft-recovery"]')?.textContent).toContain('notas.md');
    const write = spyOn(navigator.clipboard, 'writeText').and.returnValue(
      Promise.reject(new Error('permiso denegado')),
    );
    page.querySelector<HTMLButtonElement>('[data-testid="copy-stored-draft"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('permiso denegado');
    write.and.returnValue(Promise.resolve());
    page.querySelector<HTMLButtonElement>('[data-testid="copy-stored-draft"]')!.click();
    await fixture.whenStable();
    expect(write).toHaveBeenCalledWith('borrador durable');
    page.querySelector<HTMLButtonElement>('[data-testid="discard-stored-draft"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="draft-recovery"]')).toBeNull();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    fixture.destroy();
  });

  it('avisa si no puede persistir la copia local al rechazar un cambio de proyecto', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'anterior', editedFiles: [] });
    const editor = fixture.componentInstance['editor'];
    editor.load({ path: 'notas.md', content: 'original', version: '1' });
    editor.text = 'borrador durable';
    spyOn(window, 'confirm').and.returnValue(false);
    spyOn(Storage.prototype, 'setItem').and.throwError('sin espacio');
    fixture.componentInstance['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({ token: 'nuevo', project: 'nuevo', editedFiles: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudo guardar una copia local');
    expect(editor.text).toBe('borrador durable');
    fixture.destroy();
  });

  it('cierra pestañas y limpia archivo y copia local al confirmar un cambio externo de proyecto', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editContext: 'mismo',
      editedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'original', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component['editor'].text = 'borrador';
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        project: 'anterior',
        path: 'a.md',
        content: 'borrador',
        baseContent: 'original',
        version: '1',
      }),
    );
    spyOn(window, 'confirm').and.returnValue(true);
    component['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'nuevo',
      project: 'nuevo',
      editContext: 'mismo',
      editedFiles: [],
    });
    fixture.detectChanges();
    expect(component['project']).toBe('nuevo');
    expect(component['editor'].current).toBeNull();
    expect(component['editor'].text).toBe('');
    expect(component['tabs'].paths).toEqual([]);
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    http.expectNone('/api/agent/file');
    fixture.destroy();
  });

  it('descarta una lectura iniciada antes de un cambio de proyecto y no repuebla el archivo bajo el proyecto nuevo', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editContext: 'anterior',
      editedFiles: [{ path: 'a.md', editedAt: 2 }],
    });
    const staleRead = http.expectOne('/api/agent/file');
    expect(staleRead.request.body).toEqual(jasmine.objectContaining({ project: 'anterior', path: 'a.md' }));
    fixture.componentInstance['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'nuevo',
      project: 'nuevo',
      editContext: 'nuevo',
      editedFiles: [],
    });
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component['project']).toBe('nuevo');
    expect(component['editor'].current).toBeNull();
    expect(component['tabs'].paths).toEqual([]);
    staleRead.flush({ path: 'a.md', content: 'contenido del proyecto anterior', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component['project']).toBe('nuevo');
    expect(component['editor'].current).toBeNull();
    expect(component['editor'].text).toBe('');
    expect(component['tabs'].paths).toEqual([]);
    expect(fixture.nativeElement.textContent).not.toContain('contenido del proyecto anterior');
    fixture.destroy();
  });

  it('descarta una respuesta de guardado iniciada antes de un cambio de proyecto', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'anterior',
      editContext: 'anterior',
      editedFiles: [{ path: 'a.md', editedAt: 2 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: 'original', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component['editor'].text = 'borrador local';
    component['save']();
    const staleWrite = http.expectOne('/api/agent/file');
    expect(staleWrite.request.body).toEqual(
      jasmine.objectContaining({ action: 'write', project: 'anterior', path: 'a.md', content: 'borrador local' }),
    );
    spyOn(window, 'confirm').and.returnValue(true);
    component['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'nuevo',
      project: 'nuevo',
      editContext: 'anterior',
      editedFiles: [],
    });
    fixture.detectChanges();
    expect(component['project']).toBe('nuevo');
    expect(component['editor'].current).toBeNull();
    expect(component['tabs'].paths).toEqual([]);
    staleWrite.flush({ path: 'a.md', content: 'borrador local', version: '2' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component['project']).toBe('nuevo');
    expect(component['editor'].current).toBeNull();
    expect(component['editor'].text).toBe('');
    expect(component['tabs'].paths).toEqual([]);
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    fixture.destroy();
  });

  it('permite copiar el borrador después de un cambio externo de proyecto', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'anterior', editedFiles: [] });
    const editor = fixture.componentInstance['editor'];
    editor.load({ path: 'notas.md', content: 'original', version: '1' });
    editor.text = 'borrador recuperable';
    spyOn(window, 'confirm').and.returnValue(false);
    const copy = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
    fixture.componentInstance['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({ token: 'nuevo', project: 'nuevo', editedFiles: [] });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="copy-draft"]').click();
    await fixture.whenStable();
    expect(copy).toHaveBeenCalledWith('borrador recuperable');
    expect(editor.text).toBe('borrador recuperable');
    fixture.destroy();
  });

  it('mantiene desplazable el visor de un documento largo junto a la actividad de agentes', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const path = 'documento.md';
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path, editedAt: 1 }],
    });
    http
      .expectOne('/api/agent/file')
      .flush({ path, content: Array(200).fill('Una línea de texto.').join('\n\n'), version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const scroll = page.querySelector<HTMLElement>('[aria-label="Lectura Markdown"]')!;
    expect(getComputedStyle(scroll).overflowY).toBe('auto');
    expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
    if (matchMedia('(min-width: 64rem) and (min-height: 35rem)').matches) {
      const workspace = page.querySelector<HTMLElement>('.terminal-file-workspace')!;
      expect(workspace.clientHeight).toBeGreaterThanOrEqual(384);
      const before = workspace.getBoundingClientRect().top;
      window.scrollTo(0, document.documentElement.scrollHeight);
      expect(workspace.getBoundingClientRect().top).toBeLessThan(before);
      window.scrollTo(0, 0);
    }
  });

  it('navega a una referencia relativa, permite volver y mantiene el documento si falla un enlace', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const path = 'docs/guia.md';
    const content = '# Guía\n\n[Configuración](../src/app.ts)\n\n[Ausente](ausente.md)';
    http
      .expectOne('/api/overview?edited=1')
      .flush({ token: 'local', project: 'p', gitEditedFiles: [{ path, editedAt: 1 }] });
    http.expectOne('/api/agent/file').flush({ path, content, version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLAnchorElement>('[data-testid="file-markdown"] a')!.click();
    const target = http.expectOne('/api/agent/file');
    expect(target.request.body.path).toBe('src/app.ts');
    target.flush({ path: 'src/app.ts', content: 'export const app = true;', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-preview"]')?.textContent).toContain('export const app');
    Array.from(page.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Volver'))!
      .click();
    const back = http.expectOne('/api/agent/file');
    expect(back.request.body.path).toBe(path);
    back.flush({ path, content, version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    page.querySelectorAll<HTMLAnchorElement>('[data-testid="file-markdown"] a')[1].click();
    http
      .expectOne('/api/agent/file')
      .flush({ detail: 'No se encontró el archivo.' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-markdown"] h1')?.textContent).toBe('Guía');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No se encontró el archivo.');
  });

  it('abre imágenes y PDF por su tipo y conserva la vista fuente para HTML', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [
        { path: 'pagina.html', editedAt: 3 },
        { path: 'foto.png', editedAt: 2 },
        { path: 'informe.pdf', editedAt: 1 },
      ],
    });
    http.expectOne('/api/agent/file').flush({ path: 'pagina.html', content: '<h1>Vista previa</h1>', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const frame = page.querySelector<HTMLIFrameElement>('[data-testid="html-preview"]')!;
    expect(frame.getAttribute('sandbox')).toBe('');
    expect(frame.srcdoc).toContain("default-src 'none'");
    page.querySelectorAll<HTMLButtonElement>('[aria-label="Modo de visualización"] button')[1].click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-preview"]')?.textContent).toContain('<h1>Vista previa</h1>');

    for (const [path, mime, testId] of [
      ['foto.png', 'image/png', 'image-preview'],
      ['informe.pdf', 'application/pdf', 'pdf-preview'],
    ]) {
      page.querySelector<HTMLButtonElement>(`[data-testid="agent-file"][title="${path}"]`)!.click();
      const request = http.expectOne('/api/agent/file');
      expect(request.request.body.action).toBe('preview');
      request.flush(new Blob(['fixture'], { type: mime }));
      await fixture.whenStable();
      fixture.detectChanges();
      expect(page.querySelector(`[data-testid="${testId}"]`)?.getAttribute('src')).toContain('blob:');
      expect(page.querySelector('[data-testid="file-edit"]')).toBeNull();
    }
  });

  it('abre Markdown en lectura enriquecida y permite volver al código fuente', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path: 'README.MD', editedAt: 1 }],
    });
    const content = '# Título\n\n- **Una tarea**\n\n```ts\nconst x = 1;\n```';
    http.expectOne('/api/agent/file').flush({ path: 'README.MD', content, version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const article = page.querySelector('[data-testid="file-markdown"]');
    expect(article?.querySelector('h1')?.textContent).toBe('Título');
    expect(article?.querySelector('li strong')?.textContent).toBe('Una tarea');
    expect(article?.querySelector('pre code')?.textContent).toContain('const x = 1;');
    const buttons = page.querySelectorAll<HTMLButtonElement>('[aria-label="Modo de visualización"] button');
    buttons[1].click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-markdown"]')).toBeNull();
    expect(page.querySelector('[data-testid="file-preview"]')?.textContent).toContain('# Título');
    buttons[0].click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-markdown"] h1')?.textContent).toBe('Título');
  });

  it('identifica intent, fase, etapa, unidad y Bolt del archivo abierto en la cabecera', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const path = 'aidlc/spaces/default/intents/261217-demo/construction/u2-beta/code-generation/code-summary.md';
    const location = {
      intent: '261217-demo',
      phase: 'construction',
      stage: 'code-generation',
      unit: 'u2-beta',
      bolt: 'Bolt 2',
    };
    http
      .expectOne('/api/overview?edited=1')
      .flush({ token: 'local', project: 'p', gitEditedFiles: [{ path, editedAt: 1 }] });
    http.expectOne('/api/agent/file').flush({ path, content: '# Resumen', version: '1', location });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const strip = page.querySelector('[data-testid="file-location"]');
    expect(strip).not.toBeNull();
    expect(strip?.getAttribute('aria-label')).toBe('Etapa del archivo en AI-DLC');
    expect(page.querySelector('[data-testid="file-location-intent"]')?.textContent).toContain('261217-demo');
    expect(page.querySelector('[data-testid="file-location-phase"]')?.textContent).toContain('construction');
    expect(page.querySelector('[data-testid="file-location-stage"]')?.textContent).toContain('code-generation');
    const toggle = page.querySelector<HTMLButtonElement>('[data-testid="file-location-toggle"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(page.querySelector('[data-testid="file-location-popover"]')).toBeNull();
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(page.querySelector('[data-testid="file-location-popover"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="file-location-unit"]')?.textContent).toContain('u2-beta');
    expect(page.querySelector('[data-testid="file-location-bolt"]')?.textContent).toContain('Bolt 2');
    expect(page.querySelector('[data-testid="viewer-tools-row"]')?.textContent).toContain('Contexto AI-DLC');
    fixture.destroy();
  });

  it('renderiza diagramas Mermaid embebidos en el Markdown y conserva el resto de bloques', async () => {
    const previousMermaid = Object.getOwnPropertyDescriptor(globalThis, 'mermaid');
    const render = jasmine
      .createSpy('render')
      .and.callFake(async (_id: string, source: string) => ({ svg: `<svg data-source="${source}"><g></g></svg>` }));
    Object.defineProperty(globalThis, 'mermaid', {
      configurable: true,
      writable: true,
      value: { initialize: jasmine.createSpy('initialize'), render },
    });
    try {
      const fixture = TestBed.createComponent(TerminalViewComponent);
      fixture.detectChanges();
      const path = 'docs/flujo.md';
      const content = [
        '# Flujo',
        '',
        '```mermaid',
        'flowchart LR',
        '  A[Autocobro] -->|Datos de venta y solicitud de PDF| T[TicketVenta]',
        '```',
        '',
        '```ts',
        'const x = 1;',
        '```',
      ].join('\n');
      http
        .expectOne('/api/overview?edited=1')
        .flush({ token: 'local', project: 'p', gitEditedFiles: [{ path, editedAt: 1 }] });
      http.expectOne('/api/agent/file').flush({ path, content, version: '1' });
      await fixture.whenStable();
      fixture.detectChanges();
      await Promise.resolve();
      await Promise.resolve();
      await fixture.whenStable();
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const article = page.querySelector('[data-testid="file-markdown"]')!;
      expect(article.querySelector('h1')?.textContent).toBe('Flujo');
      expect(article.querySelector('[data-testid="mermaid-svg"] svg')).not.toBeNull();
      expect(article.querySelector('[data-testid="mermaid-block"]')?.getAttribute('data-state')).toBe('svg');
      expect(render).toHaveBeenCalledTimes(1);
      expect(render.calls.mostRecent().args[1]).toContain('flowchart LR');
      const code = article.querySelector('pre code');
      expect(code?.textContent).toContain('const x = 1;');
      expect(code?.textContent).not.toContain('flowchart');
      fixture.destroy();
    } finally {
      if (previousMermaid) Object.defineProperty(globalThis, 'mermaid', previousMermaid);
      else delete (globalThis as { mermaid?: unknown }).mermaid;
    }
  });

  for (const [mode, label] of [
    ['window', 'Nueva ventana'],
    ['tab', 'Nueva pestaña'],
  ]) {
    it(`solicita ${label} con el token y sin enviar entrada al PTY`, () => {
      const fixture = TestBed.createComponent(TerminalViewComponent);
      fixture.detectChanges();
      http.expectOne('/api/overview?edited=1').flush({ token: 'viewer-token' });
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const button = page.querySelector<HTMLButtonElement>(`[data-testid="windows-terminal-${mode}"]`)!;
      expect(button.textContent).toContain(label);
      button.click();
      fixture.detectChanges();
      expect(button.disabled).toBeTrue();
      expect(page.querySelector<HTMLButtonElement>('[data-testid="windows-terminal-window"]')?.disabled).toBeTrue();
      expect(page.querySelector<HTMLButtonElement>('[data-testid="windows-terminal-tab"]')?.disabled).toBeTrue();
      const request = http.expectOne({ method: 'POST', url: '/api/windows-terminal' });
      expect(request.request.headers.get('x-viewer-token')).toBe('viewer-token');
      expect(request.request.body).toEqual({ mode });
      request.flush(null, { status: 204, statusText: 'No Content' });
      fixture.detectChanges();
      expect(button.disabled).toBeFalse();
      fixture.destroy();
      http.expectNone((req) => req.method === 'POST' && req.url.startsWith('/api/agent'));
    });
  }

  it('deshabilita las acciones externas sin token y no solicita un lanzamiento', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: null });
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="windows-terminal-tab"]');
    expect(button.disabled).toBeTrue();
    button.click();
    http.expectNone('/api/windows-terminal');
  });

  it('presenta el problema externo por separado y permite reintentar tras un fallo de red', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'viewer-token' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const button = page.querySelector<HTMLButtonElement>('[data-testid="windows-terminal-tab"]')!;
    const alert = () => page.querySelector('[data-testid="windows-terminal-error"]');
    button.click();
    http
      .expectOne('/api/windows-terminal')
      .flush({ detail: 'Windows Terminal no está instalado.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(alert()?.textContent).toContain('Windows Terminal no está instalado.');
    button.click();
    fixture.detectChanges();
    expect(alert()).toBeNull();
    http.expectOne('/api/windows-terminal').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(alert()?.textContent).toContain('No se pudo solicitar la apertura de Windows Terminal.');
    expect(button.disabled).toBeFalse();
  });

  it('recupera las ediciones al reconectar y conserva los eventos más recientes', () => {
    TerminalEventSource.instances = [];
    spyOn(window, 'EventSource').and.callFake(function (url) {
      return new TerminalEventSource(String(url)) as unknown as EventSource;
    });
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const overview = { token: 'local', project: 'p', editContext: 'ctx', editedFiles: [] };
    http.expectOne('/api/overview?edited=1').flush(overview);
    const events = TerminalEventSource.instances[0];
    events.onopen?.();
    const reconnect = http.expectOne('/api/overview?edited=1');
    component['editor'].load({ path: 'original.ts', content: 'base', version: '1' });
    component['editor'].text = 'borrador local';
    reconnect.flush({ ...overview, editedFiles: [{ path: 'b.ts', editedAt: 2 }] });
    expect(component['agentFiles'].map((file) => file.path)).toEqual(['b.ts']);

    events.onopen?.();
    const delayed = http.expectOne('/api/overview?edited=1');
    events.onmessage?.(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'agent',
          event: 'edited',
          project: 'p',
          context: 'ctx',
          files: [{ path: 'c.ts', editedAt: 3 }],
        }),
      }),
    );
    delayed.flush({ ...overview, editedFiles: [{ path: 'b.ts', editedAt: 2 }] });
    expect(component['agentFiles'].map((file) => file.path)).toEqual(['c.ts']);
    expect(component['editor'].text).toBe('borrador local');
    fixture.destroy();
  });
  for (const action of ['guardar', 'cambiar']) {
    it(`ofrece rescatar el borrador al ${action} si desapareció el archivo`, async () => {
      const fixture = TestBed.createComponent(TerminalViewComponent);
      fixture.detectChanges();
      http
        .expectOne('/api/overview?edited=1')
        .flush({ token: 'local', project: 'p', editedFiles: [{ path: 'a.ts', editedAt: 1 }] });
      http.expectOne('/api/agent/file').flush({ path: 'a.ts', content: 'base', version: '1' });
      await fixture.whenStable();
      const component = fixture.componentInstance;
      component['editor'].text = 'local';
      if (action === 'guardar') component['save']();
      else component['open']('b.ts');
      http.expectOne('/api/agent/file').flush({ detail: 'No existe' }, { status: 404, statusText: 'Not Found' });
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Guardar como copia');
      expect(component['editor'].text).toBe('local');
      fixture.destroy();
    });
  }
  it('abre la última edición confirmada y conserva el texto al recibir un conflicto', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http
      .expectOne('/api/overview?edited=1')
      .flush({ token: 'local', project: 'p', editedFiles: [{ path: 'a.ts', editedAt: 1 }] });
    const read = http.expectOne('/api/agent/file');
    expect(read.request.body.path).toBe('a.ts');
    read.flush({ path: 'a.ts', content: 'base', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const click = (id: string) => {
      fixture.nativeElement.querySelector(`[data-testid="${id}"]`).click();
      fixture.detectChanges();
    };
    click('file-edit');
    const area = fixture.nativeElement.querySelector('textarea[data-testid="file-text"]');
    area.value = 'local';
    area.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click('file-save');
    const save = http.expectOne('/api/agent/file');
    expect(save.request.body.version).toBe('1');
    save.flush({ detail: 'Conflicto' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Guardar como copia');
    click('file-cancel');
    expect(area.value).toBe('local');
    fixture.destroy();
  });
  it('presenta la selección del visor en la lista', () => {
    TestBed.inject(SelectedDocumentService).select('aidlc/plan.md');
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'token' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="terminal-selected-document"]')?.textContent).toContain(
      'aidlc/plan.md',
    );
    fixture.destroy();
  });

  it('muestra el estado vacío si no hay selección', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'token' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Selecciona un archivo de la lista');
    fixture.destroy();
  });

  it('muestra cambios de Git en la lista y abre su contenido en el visor sin montar un PTY', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [
        { path: 'src/a.ts', editedAt: 2 },
        { path: 'estilos.CSS', editedAt: 1 },
      ],
    });
    http.expectOne('/api/agent/file').flush({ path: 'src/a.ts', content: 'primero', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.xterm')).toBeNull();
    expect(page.textContent).not.toContain('OpenCode');
    expect(page.querySelector('[aria-current="true"]')?.textContent).toContain('src/a.ts');
    const preview = page.querySelector('[data-testid="file-preview"]');
    expect(preview?.textContent).toContain('primero');
    expect(preview?.querySelector('[aria-hidden="true"]')?.textContent?.trim()).toBe('1');
    expect(page.querySelector<HTMLTextAreaElement>('[data-testid="file-text"]')?.hidden).toBeTrue();
    const search = page.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'css';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const matches = page.querySelectorAll<HTMLButtonElement>('[data-testid="agent-file"]');
    expect(matches.length).toBe(1);
    expect(matches[0].textContent).toContain('CSS');
    matches[0].click();
    http.expectOne('/api/agent/file').flush({ path: 'estilos.CSS', content: 'segundo', version: '2' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector<HTMLTextAreaElement>('[data-testid="file-text"]')?.value).toBe('segundo');
    expect(page.querySelector('[data-testid="viewer-file-type"]')?.textContent?.trim()).toBe('CSS');
    search.value = '';
    search.dispatchEvent(new Event('input'));
    page.querySelector<HTMLButtonElement>('[aria-label="Filtrar por tipo"]')!.click();
    fixture.detectChanges();
    const filter = page.querySelector<HTMLSelectElement>('#edited-file-type')!;
    filter.value = 'TypeScript';
    filter.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(
      Array.from(page.querySelectorAll('[data-testid="agent-file"]'), (item) => item.getAttribute('title')),
    ).toEqual(['src/a.ts']);
    http.expectNone('/api/agent');
  });
});
