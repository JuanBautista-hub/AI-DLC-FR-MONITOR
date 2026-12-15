import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { AiActionsService } from '../../ai/ai-actions.service';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import type { IntentDetail } from '../../intents/models/intent-view.models';
import { ArtifactDraftService } from '../services/artifact-draft.service';
import { VersionHistoryClient } from '../services/version-history-client.service';
import { WorkspaceViewComponent } from '../workspace-view/workspace-view.component';

import { ContentViewComponent } from './content-view.component';

describe('ContentViewComponent', () => {
  let fixture: ComponentFixture<ContentViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(ContentViewComponent);
    fixture.componentRef.setInput('content', '# Hola\n\ntexto');
    fixture.componentRef.setInput('kind', 'markdown');
    fixture.detectChanges();
  });

  it('muestra la Vista Previa por defecto', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="content-preview"]')).toBeTruthy();
    expect(fixture.nativeElement.innerHTML).toContain('id="hola"');
  });

  it('alterna a Raw con el texto fuente', () => {
    fixture.nativeElement.querySelector('[data-testid="tab-raw"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="content-raw"]').textContent).toContain('# Hola');
  });

  it('muestra JSON y texto en vista previa sin perder su contenido', () => {
    fixture.componentRef.setInput('kind', 'json');
    fixture.componentRef.setInput('content', '{"valor":1}');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="document-json"]').textContent).toContain('"valor": 1');
    fixture.componentRef.setInput('kind', 'text');
    fixture.componentRef.setInput('content', 'contenido plano');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="document-text"]').textContent).toContain(
      'contenido plano',
    );
  });

  it('aísla HTML y rechaza rutas inseguras para recursos', () => {
    fixture.componentRef.setInput('kind', 'html');
    fixture.componentRef.setInput('path', '../privado.html');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    fixture.componentRef.setInput('path', 'spaces/default/seguro.html');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe').getAttribute('sandbox')).toBe('');
  });

  it('sanitiza el HTML del documento en la Previa', () => {
    fixture.componentRef.setInput('content', '<script>alert(1)</script>');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('script')).toBeNull();
  });

  it('resalta un bloque de Previa cuando su rango contiene una línea seleccionada', () => {
    fixture.componentRef.setInput('highlightLines', [1]);
    fixture.detectChanges();
    const block = fixture.nativeElement.querySelector('[data-testid="preview-block"]');
    expect(block.classList).toContain('is-highlighted');
    expect(block.getAttribute('data-source-start')).toBe('1');
  });

  it('resalta el bloque completo cuando una línea seleccionada pertenece a un párrafo multilínea', () => {
    fixture.componentRef.setInput('content', 'línea uno\ncontinuación');
    fixture.componentRef.setInput('highlightLines', [2]);
    fixture.detectChanges();
    const block = fixture.nativeElement.querySelector('[data-testid="preview-block"]');
    expect(block.classList).toContain('is-highlighted');
    expect(block.getAttribute('data-source-end')).toBe('2');
  });

  it('mantiene Raw exactamente igual al texto fuente aunque haya filtros', () => {
    const source = '# Hola\n\n- [ ] tarea';
    fixture.componentRef.setInput('content', source);
    fixture.componentRef.setInput('highlightLines', [3]);
    fixture.nativeElement.querySelector('[data-testid="tab-raw"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="content-raw"]').textContent).toBe(source);
  });

  const base = 'aidlc/base.md';
  const target = 'aidlc/target.md';
  const http = () => TestBed.inject(HttpTestingController);
  const query = (endpoint: string, path: string) =>
    http().expectOne((r) => r.url === `/api/artifact/${endpoint}` && r.params.get('path') === path);
  const history = (path: string, revision?: string) => ({
    meta: { path, intent: '', stage: '', unit: null, branch: null },
    branch: null,
    versions: revision ? [{ id: revision, revision, commit: revision }] : [],
  });
  const element = (id: string): HTMLElement => fixture.nativeElement.querySelector(`[data-testid="${id}"]`);
  const click = (id: string) => {
    element(id).click();
    fixture.detectChanges();
  };

  function openDiff(compare = false) {
    fixture.componentRef.setInput('path', 'base.md');
    if (compare) {
      fixture.componentRef.setInput('basePath', base);
      fixture.componentRef.setInput('baseVersion', 'a');
      fixture.componentRef.setInput('targetPath', target);
      fixture.componentRef.setInput('targetVersion', 'b');
    }
    fixture.detectChanges();
    http().expectNone((r) => r.url.startsWith('/api/artifact/'));
    click('tab-diff');
  }

  afterEach(() => http().verify());

  it('anuncia carga e historial vacío y conserva Previa/Raw', () => {
    openDiff();
    expect(element('diff-status').textContent).toContain('Cargando');
    expect(element('diff-status').getAttribute('role')).toBe('status');
    query('history', base).flush(history(base));
    fixture.detectChanges();
    expect(element('diff-status').textContent).toContain('Sin historial Git disponible');
    http().expectNone((r) => r.url === '/api/artifact/content');
    click('tab-raw');
    expect(element('content-raw').textContent).toContain('# Hola');
    click('tab-preview');
    expect(element('content-preview').querySelector('h1')?.textContent).toBe('Hola');
  });

  it('distingue artefacto objetivo ausente de una revisión obsoleta', () => {
    openDiff(true);
    query('history', base).flush(history(base, 'a'));
    query('history', target).flush({}, { status: 404, statusText: 'No encontrado' });
    fixture.detectChanges();
    expect(element('diff-status').textContent).toContain('etapa objetivo');
    http().expectNone((r) => r.url === '/api/artifact/content');
  });

  it('anuncia un objetivo ausente aunque todavía no se haya elegido su revisión', () => {
    fixture.componentRef.setInput('basePath', base);
    fixture.componentRef.setInput('baseVersion', 'a');
    fixture.componentRef.setInput('targetPath', target);
    openDiff();
    query('history', base).flush(history(base, 'a'));
    query('history', target).flush({}, { status: 404, statusText: 'No encontrado' });
    fixture.detectChanges();
    expect(element('diff-status').getAttribute('role')).toBe('status');
    expect(element('diff-status').textContent).toContain(`etapa objetivo: ${target}`);
    http().expectNone((r) => r.url === '/api/artifact/content');
    click('tab-raw');
    expect(element('content-raw').textContent).toContain('# Hola');
    click('tab-preview');
    expect(element('content-preview').querySelector('h1')?.textContent).toBe('Hola');
  });

  it('muestra un error accesible para una revisión obsoleta, no usa el texto actual y permite reintentar', () => {
    openDiff(true);
    query('history', base).flush(history(base, 'a'));
    query('history', target).flush(history(target, 'b'));
    query('content', base).flush({ content: 'histórico', revision: 'a' });
    query('content', target).flush({}, { status: 404, statusText: 'No encontrado' });
    fixture.detectChanges();
    expect(element('diff-error').getAttribute('role')).toBe('alert');
    expect(element('diff-error').textContent).toContain('La revisión ya no está disponible');
    expect(element('diff-result')).toBeNull();
    http().expectNone((r) => r.url === '/api/file');
    click('diff-refresh');
    query('history', base).flush(history(base));
    query('history', target).flush(history(target));
  });

  it('pinta el texto histórico inerte y anuncia el total truncado', () => {
    openDiff(true);
    query('history', base).flush(history(base, 'a'));
    query('history', target).flush(history(target, 'b'));
    query('content', base).flush({ content: '', revision: 'a' });
    query('content', target).flush({ content: '<script>texto</script>\n' + 'línea\n'.repeat(1000), revision: 'b' });
    fixture.detectChanges();
    expect(element('diff-result').textContent).toContain('+ <script>texto</script>');
    expect(element('diff-result').querySelector('script')).toBeNull();
    expect(element('diff-status').textContent).toContain('1.000 de 1001 líneas');
  });

  it('etiqueta los tres tipos de hunk y mantiene contraste WCAG AA en ambos temas', () => {
    openDiff(true);
    query('history', base).flush(history(base, 'a'));
    query('history', target).flush(history(target, 'b'));
    query('content', base).flush({ content: 'igual\nantes', revision: 'a' });
    query('content', target).flush({ content: 'igual\ndespués', revision: 'b' });
    fixture.detectChanges();
    const diff = element('diff-result');
    expect(Array.from(diff.querySelectorAll('strong'), (label) => label.textContent)).toEqual([
      'Contexto',
      'Eliminadas',
      'Añadidas',
    ]);
    const luminance = (hex: string) => {
      const digits = hex.slice(1);
      const rgb = digits.length === 3 ? [...digits].map((digit) => digit.repeat(2)) : (digits.match(/../g) ?? []);
      return rgb.reduce((sum, channel, index) => {
        const value = parseInt(channel, 16) / 255;
        return (
          sum + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
        );
      }, 0);
    };
    for (const dark of [false, true]) {
      fixture.nativeElement.classList.toggle('dark', dark);
      const css = getComputedStyle(diff);
      const colors = ['--color-ink', '--color-panel'].map((name) => css.getPropertyValue(name).trim());
      expect(colors.every((color) => /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color))).toBeTrue();
      const values = colors.map(luminance);
      expect((Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
    expect(element('diff-status').getAttribute('role')).toBe('status');
  });

  it('reutiliza el historial activo y anuncia igualdad al cambiar la selección', () => {
    openDiff();
    query('history', base).flush(history(base, 'a'));
    for (const input of ['basePath', 'targetPath']) fixture.componentRef.setInput(input, base);
    for (const input of ['baseVersion', 'targetVersion']) fixture.componentRef.setInput(input, 'a');
    fixture.detectChanges();
    expect(element('diff-status').textContent).toContain('Sin diferencias');
    http().expectNone((r) => r.url.startsWith('/api/artifact/'));
  });
});
describe('Previa contextual integrada', () => {
  let workspace: ComponentFixture<WorkspaceViewComponent>;
  let data: jasmine.SpyObj<ViewerDataService>;
  const path = 'aidlc/prueba-u5.md';
  const markdown = '# Padre\n\n## Igual\n\nUno\n\n## Igual\n\nDos\n\n# Fuera\n\nPrivado';
  const root = (): HTMLElement => workspace.nativeElement;
  const find = (id: string): HTMLButtonElement => root().querySelector(`[data-testid="${id}"]`)!;
  const trigger = (line: number): HTMLButtonElement =>
    root().querySelector(`[data-source-start="${line}"] [data-testid="block-trigger"]`)!;
  const click = (button: HTMLButtonElement) => {
    button.click();
    workspace.detectChanges();
  };

  beforeEach(() => {
    data = jasmine.createSpyObj<ViewerDataService>('ViewerDataService', [
      'getDocument',
      'saveDocument',
      'getIntentState',
      'getStageFiles',
    ]);
    data.getDocument.and.returnValue(of({ path, kind: 'markdown', content: markdown, editable: true, mtimeMs: 45 }));
    data.getIntentState.and.returnValue(of({ id: 'demo', stages: [], activeStage: '' } as unknown as IntentDetail));
    data.getStageFiles.and.returnValue(of([]));
    TestBed.configureTestingModule({
      providers: [
        { provide: ViewerDataService, useValue: data },
        { provide: VersionHistoryClient, useValue: { history: () => of({ branch: null, versions: [], meta: {} }) } },
        {
          provide: AiActionsService,
          useValue: {
            active: () => false,
            pendingIntent: () => null,
            requestQuickQuery: () => true,
            notice: () => '',
          },
        },
      ],
    });
    workspace = TestBed.createComponent(WorkspaceViewComponent);
    workspace.componentRef.setInput('path', path);
    workspace.detectChanges();
  });

  it('muestra el disparador del bloque solo con hover o foco, con tokens del tema y alcanzable por teclado', () => {
    const button = trigger(9);
    const block = button.closest('[data-testid="preview-block"]')!;
    expect(block.classList).toContain('group');
    ['opacity-0', 'group-hover:opacity-100', 'group-focus-within:opacity-100', 'aria-expanded:opacity-100'].forEach(
      (name) => expect(button.classList).toContain(name),
    );
    ['text-dim', 'rounded-md', 'border-border', 'bg-panel', 'hover:text-brand', 'hover:border-brand'].forEach((name) =>
      expect(button.classList).toContain(name),
    );
    expect(button.outerHTML).not.toMatch(/#f4f7ff|#65778d/i);
    expect(button.classList).not.toContain('hidden');
    expect(button.classList).not.toContain('invisible');
    expect(button.disabled).toBeFalse();
    expect(button.tabIndex).toBeGreaterThanOrEqual(0);
    button.focus();
    expect(document.activeElement).toBe(button);
  });

  it('solo entrega el bloque al pulsar IA, sin red ni acceso al documento completo', () => {
    const deliver = jasmine.createSpy();
    workspace.componentRef.setInput('blockAiConsumer', deliver);
    workspace.detectChanges();
    click(trigger(9));
    click(find('block-verify'));
    expect(deliver).not.toHaveBeenCalled();
    click(find('block-ask'));
    click(find('block-summarize'));
    click(trigger(5));
    expect(deliver.calls.allArgs()).toEqual([
      [{ kind: 'ask', path, blockText: '## Igual\n\nDos\n' }],
      [{ kind: 'summarize', path, blockText: '## Igual\n\nDos\n' }],
    ]);
    expect(data.getDocument).toHaveBeenCalledTimes(1);
    expect(data.saveDocument).not.toHaveBeenCalled();
  });

  it('cierra con Escape, devuelve el foco al botón y respeta el cambio a Raw', () => {
    trigger(9).focus();
    click(trigger(9));
    expect(trigger(9).getAttribute('aria-expanded')).toBe('true');
    find('block-verify').focus();
    find('block-verify').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    workspace.detectChanges();
    expect(document.activeElement).toBe(trigger(9));
    expect(trigger(9).getAttribute('aria-expanded')).toBe('false');
    click(trigger(9));
    find('tab-raw').focus();
    click(find('tab-raw'));
    expect(find('block-verify')).toBeNull();
    expect(document.activeElement).toBe(find('tab-raw'));
  });

  it('tras recargar descarta selección, eventos anteriores y restaura foco en la pestaña', () => {
    const component = workspace.componentInstance;
    const revision = String(component.contentRevision);
    click(trigger(9));
    find('block-verify').focus();
    data.getDocument.and.returnValue(
      of({
        path,
        kind: 'markdown',
        content: `${markdown.replace('## Igual', 'Texto').replace('Dos', 'Nuevo')}\nFinal`,
        editable: false,
        mtimeMs: 46,
      }),
    );
    component.load(path);
    workspace.detectChanges();
    component.selectBlock({ path, contentRevision: revision, startLine: 9, endLine: 9 });
    workspace.detectChanges();
    expect(find('block-verify')).toBeNull();
    expect(document.activeElement).toBe(find('tab-preview'));
    click(trigger(9));
    expect(find('block-edit')).toBeNull();
  });

  it('al invalidar el menú devuelve el foco al activador que permanece disponible', () => {
    click(trigger(9));
    find('block-verify').focus();
    data.getDocument.and.returnValue(
      of({ path, kind: 'markdown', content: `${markdown}\n\nOtro texto`, editable: false, mtimeMs: 46 }),
    );
    workspace.componentInstance.load(path);
    workspace.detectChanges();
    expect(find('block-verify')).toBeNull();
    expect(document.activeElement).toBe(trigger(9));
  });

  it('acepta una sección vigente desde un panel y abre el editor U3 sin escribir', () => {
    const component = workspace.componentInstance;
    component.selectBlock({ path, contentRevision: String(component.contentRevision), startLine: 7, endLine: 7 });
    workspace.detectChanges();
    click(find('block-edit'));
    const textarea = root().querySelector<HTMLTextAreaElement>('[data-testid="editor-source"]')!;
    expect(document.activeElement).toBe(textarea);
    expect(textarea.selectionStart).toBe(markdown.lastIndexOf('## Igual'));
    expect(data.saveDocument).not.toHaveBeenCalled();
  });

  it('conserva el borrador divergente y no salta aunque el título todavía exista', () => {
    const drafts = TestBed.inject(ArtifactDraftService);
    const content = `Nueva entrada\n${markdown}`;
    drafts.setDraft(path, content, 22);
    click(trigger(9));
    const jump = spyOn(HTMLTextAreaElement.prototype, 'setSelectionRange').and.callThrough();
    click(find('block-edit'));
    expect(document.activeElement).toBe(find('editor-source'));
    expect(jump).not.toHaveBeenCalled();
    expect(find('editor-status').textContent).toContain('sin salto');
    expect(drafts.getDraft(path)).toEqual(jasmine.objectContaining({ content, baseMtime: 22 }));
    expect(data.saveDocument).not.toHaveBeenCalled();
  });

  it('al guardar explícitamente publica la nueva revisión e invalida la selección anterior', () => {
    const component = workspace.componentInstance;
    const revision = component.contentRevision;
    data.saveDocument.and.returnValue(of(81));
    click(trigger(9));
    click(find('block-edit'));
    click(find('editor-template'));
    expect(data.saveDocument).not.toHaveBeenCalled();
    click(find('editor-save'));
    expect(data.saveDocument).toHaveBeenCalledTimes(1);
    expect(component.mtimeMs).toBe(81);
    expect(component.contentRevision).toBeGreaterThan(revision);
    // El editor sustituye a la previa mientras está abierto: la nueva revisión se ve al cerrarlo.
    click(find('editor-close'));
    expect(find('block-verify')).toBeNull();
    expect(find('content-preview').textContent).toContain('Interpretations');
  });

  it('en Chrome a 1024 px localiza un encabezado anidado y mantiene visibles las acciones con texto largo', async () => {
    const frame = document.createElement('iframe');
    frame.title = 'Prueba U5 a 1024 píxeles';
    frame.style.cssText = 'width: 1024px; height: 580px; border: 0';
    document.body.append(frame);
    const host = root();
    const originalParent = host.parentNode!;
    const frameDoc = frame.contentDocument!;
    try {
      frameDoc.body.style.cssText = 'margin: 0; overflow-y: auto';
      frameDoc.body.append(host);
      const content = Array.from({ length: 500 }, (_, index) => {
        if (index % 50 === 0) return `# Parte ${index}`;
        if (index % 50 === 10) return `## Objetivo ${index}`;
        if (index === 411) return 'Texto'.repeat(400);
        return `Párrafo ${index}.`;
      }).join('\n');
      data.getDocument.and.returnValue(of({ path, kind: 'markdown', content, editable: true, mtimeMs: 45 }));
      workspace.componentInstance.load(path);
      workspace.detectChanges();
      const copyStyles = () => {
        frameDoc.head.replaceChildren(
          ...Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map((element) =>
            element.cloneNode(true),
          ),
        );
      };
      copyStyles();
      const viewport = frame.contentWindow!;
      expect(viewport.innerWidth).toBe(1024);
      const target = frameDoc.getElementById('objetivo-410')!;
      expect(target.getBoundingClientRect().top).toBeGreaterThan(viewport.innerHeight);
      const started = performance.now();
      click(find('outline-item-objetivo-410'));
      const visible = () => {
        const { top, bottom } = target.getBoundingClientRect();
        return top >= 0 && bottom <= viewport.innerHeight;
      };
      while (!visible() && performance.now() - started < 2900) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      const elapsed = performance.now() - started;
      expect(visible()).toBeTrue();
      expect(elapsed).toBeLessThan(3000);
      console.info(`[U5 · NFR1.1] Índice ya cargado, 500 líneas, 1024 px: ${elapsed.toFixed(1)} ms`);
      const button = trigger(411);
      button.focus();
      click(button);
      copyStyles();
      const verify = find('block-verify');
      expect(verify.getBoundingClientRect().right).toBeLessThanOrEqual(viewport.innerWidth);
      verify.focus();
      expect(frameDoc.activeElement).toBe(verify);
      click(verify);
      expect(find('block-status').textContent).toContain('No hay marcas');
      expect(frameDoc.activeElement).toBe(verify);
    } finally {
      originalParent.appendChild(host);
      frame.remove();
    }
  });
});
