import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TerminalViewComponent } from './terminal-view.component';
import { SelectedDocumentService } from '../../document/services/selected-document.service';

describe('TerminalViewComponent', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TerminalViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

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
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const overview = { token: 'local', project: 'p', editContext: 'ctx', editedFiles: [] };
    http.expectOne('/api/overview?edited=1').flush(overview);
    const events = component['events']!;
    events.dispatchEvent(new Event('open'));
    const reconnect = http.expectOne('/api/overview?edited=1');
    component['editor'].load({ path: 'original.ts', content: 'base', version: '1' });
    component['editor'].text = 'borrador local';
    reconnect.flush({ ...overview, editedFiles: [{ path: 'b.ts', editedAt: 2 }] });
    expect(component['agentFiles'].map((file) => file.path)).toEqual(['b.ts']);

    events.dispatchEvent(new Event('open'));
    const delayed = http.expectOne('/api/overview?edited=1');
    events.dispatchEvent(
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
    fixture.componentInstance.ngOnDestroy();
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
