import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { provideRouter, Router } from '@angular/router';

import { AiActionsService } from '../../ai/ai-actions.service';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { VersionHistoryClient } from '../services/version-history-client.service';
import { WorkspaceViewComponent } from './workspace-view.component';

class ViewerDataStub {
  response: unknown;
  error: unknown;
  readonly events = new Subject<{ type: string }>();
  subscribeEvents(): unknown {
    return this.events.asObservable();
  }
  getDocument(_path?: string): unknown {
    return this.error ? throwError(() => this.error) : of(this.response);
  }
  getIntentState(): unknown {
    return of({ id: 'demo', stages: [], activeStage: '' });
  }
  getStageFiles(): unknown {
    return of([]);
  }
}

describe('WorkspaceViewComponent', () => {
  let fixture: ComponentFixture<WorkspaceViewComponent>;
  let data: ViewerDataStub;

  beforeEach(async () => {
    data = new ViewerDataStub();
    await TestBed.configureTestingModule({
      imports: [WorkspaceViewComponent],
      providers: [
        provideRouter([]),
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
    }).compileComponents();
    fixture = TestBed.createComponent(WorkspaceViewComponent);
  });

  function load(path: string): void {
    fixture.componentRef.setInput('path', path);
    fixture.detectChanges();
  }

  it('mantiene las herramientas cerradas y oculta controles sin función', () => {
    data.response = { path: 'a.md', content: '# Uno', kind: 'markdown' };
    load('a.md');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-search"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="toggle-history"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="tools-panel"]')).toBeNull();
    fixture.nativeElement.querySelector('[data-testid="toggle-tools"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="tools-panel"]')).not.toBeNull();
  });

  it('identifica el archivo abierto y distingue un documento vacío de una selección vacía', () => {
    data.response = { path: 'carpeta/vacio.md', content: '  ', kind: 'markdown' };
    load('carpeta/vacio.md');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-file-name"]').textContent).toContain(
      'vacio.md',
    );
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-empty-document"]').textContent).toContain(
      'El documento está vacío',
    );
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-empty"]')).toBeNull();
  });

  it('carga un .md, deriva secciones y queda listo', () => {
    data.response = { path: 'a.md', content: '# Uno\n\ntexto', kind: 'markdown' };
    load('a.md');
    const component = fixture.componentInstance;
    expect(component.state).toBe('ready');
    expect(component.sections.map((s) => s.id)).toEqual(['uno']);
    expect(fixture.nativeElement.querySelector('[data-testid="content-preview"]')).toBeTruthy();
  });

  it('muestra estado vacío accionable y retorna con destino local seguro', async () => {
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigateByUrl').and.resolveTo(true);
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-empty"]')?.textContent).toContain(
      'No hay un artefacto',
    );
    fixture.nativeElement.querySelector('[data-testid="workspace-empty"] button').click();
    expect(navigate).toHaveBeenCalledWith('/intents');
  });

  it('ofrece un acceso identificable a Intents desde el estado vacío', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('[data-testid="workspace-empty-return"]') as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(button.textContent).toContain('Volver a Intents');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-return"]')).toBeNull();
  });

  it('vuelve a la lista de origen guardada desde «Volver a artefactos»', () => {
    data.response = { path: 'a.md', content: '# Uno', kind: 'markdown' };
    fixture.componentRef.setInput('returnTo', '/pipeline');
    load('a.md');
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    const button = fixture.nativeElement.querySelector('[data-testid="workspace-return"]') as HTMLButtonElement;
    expect(button.textContent).toContain('Volver a artefactos');
    button.click();
    expect(navigate).toHaveBeenCalledWith('/pipeline');
  });

  it('no activa la pantalla completa del navegador al abrir un documento', () => {
    const fullscreen = spyOn(document.documentElement, 'requestFullscreen').and.resolveTo();
    data.response = { path: 'a.md', content: '# Uno', kind: 'markdown' };
    load('a.md');
    expect(fixture.componentInstance.state).toBe('ready');
    expect(fullscreen).not.toHaveBeenCalled();
  });

  it('rechaza un destino de retorno externo', () => {
    fixture.componentRef.setInput('returnTo', 'https://example.org');
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fixture.componentInstance.returnToList();
    expect(navigate).toHaveBeenCalledWith('/intents');
  });

  it('acepta /terminal como destino de retorno al abrir un artefacto desde la terminal', () => {
    data.response = { path: 'aidlc/a.md', content: '# Uno', kind: 'markdown' };
    fixture.componentRef.setInput('returnTo', '/terminal');
    load('aidlc/a.md');
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fixture.nativeElement.querySelector('[data-testid="workspace-return"]').click();
    expect(navigate).toHaveBeenCalledWith('/terminal');
  });

  it('rechaza cualquier returnTo fuera de la allowlist interna y cae a /intents', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    for (const returnTo of ['https://evil.example', '//evil.example', '/terminal/otro', 'javascript:alert(1)']) {
      navigate.calls.reset();
      fixture.componentRef.setInput('returnTo', returnTo);
      fixture.componentInstance.returnToList();
      expect(navigate).toHaveBeenCalledOnceWith('/intents');
    }
  });

  it('mantiene los destinos internos previos /pipeline, /codekb e /intents', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    for (const allowed of ['/pipeline', '/codekb', '/intents']) {
      navigate.calls.reset();
      fixture.componentRef.setInput('returnTo', allowed);
      fixture.componentInstance.returnToList();
      expect(navigate).toHaveBeenCalledOnceWith(allowed);
    }
  });

  it('muestra error cuando la carga falla', () => {
    data.error = new ViewerProblemError({ type: 'about:blank', title: 'Ruta inválida', status: 400 });
    load('malo.md');
    const component = fixture.componentInstance;
    expect(component.state).toBe('error');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-error"]').textContent).toContain(
      'Ruta inválida',
    );
  });

  it('refresca el documento abierto al recibir una invalidación change sin ruta', () => {
    data.response = { path: 'a.md', content: '# Inicial', kind: 'markdown' };
    load('a.md');
    const getDocument = spyOn(data, 'getDocument').and.returnValue(
      of({ path: 'a.md', content: '# Actualizado', kind: 'markdown' }),
    );
    data.events.next({ type: 'change' });
    expect(getDocument).toHaveBeenCalledOnceWith('a.md');
    expect(fixture.componentInstance.content).toBe('# Actualizado');
  });

  it('ignora eventos sync que no invalidan el artefacto abierto', () => {
    data.response = { path: 'a.md', content: '# Inicial', kind: 'markdown' };
    load('a.md');
    const getDocument = spyOn(data, 'getDocument').and.returnValue(
      of({ path: 'a.md', content: '# Nuevo', kind: 'markdown' }),
    );
    data.events.next({ type: 'sync' });
    expect(getDocument).not.toHaveBeenCalled();
    expect(fixture.componentInstance.content).toBe('# Inicial');
  });

  it('conserva contenido y modo Raw al fallar un refresco y muestra un aviso seguro', () => {
    data.response = { path: 'a.md', content: '# Contenido previo', kind: 'markdown' };
    load('a.md');
    fixture.nativeElement.querySelector('[data-testid="tab-raw"]').click();
    fixture.detectChanges();
    spyOn(data, 'getDocument').and.returnValue(
      throwError(
        () =>
          new ViewerProblemError({
            type: 'about:blank',
            title: 'Servicio temporalmente no disponible',
            status: 503,
            detail: 'dato confidencial',
          }),
      ),
    );
    spyOn(console, 'error');
    data.events.next({ type: 'change' });
    fixture.detectChanges();
    expect(fixture.componentInstance.state).toBe('partial');
    expect(fixture.componentInstance.content).toBe('# Contenido previo');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-partial"]').textContent).toContain(
      'No se pudo actualizar',
    );
    expect(fixture.nativeElement.querySelector('[data-testid="content-raw"]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('dato confidencial');
  });

  it('limpia el aviso tras un refresco correcto y conserva el modo Raw seleccionado', () => {
    data.response = { path: 'a.md', content: '# Contenido previo', kind: 'markdown' };
    load('a.md');
    fixture.nativeElement.querySelector('[data-testid="tab-raw"]').click();
    fixture.detectChanges();
    spyOn(data, 'getDocument').and.returnValues(
      throwError(() => new ViewerProblemError({ type: 'about:blank', title: 'Temporal', status: 503 })),
      of({ path: 'a.md', content: '# Nuevo contenido', kind: 'markdown' }),
    );
    data.events.next({ type: 'change' });
    expect(fixture.componentInstance.state).toBe('partial');
    data.events.next({ type: 'change' });
    fixture.detectChanges();
    expect(fixture.componentInstance.state).toBe('ready');
    expect(fixture.componentInstance.content).toBe('# Nuevo contenido');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-partial"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="content-raw"]')).toBeTruthy();
  });

  it('marca vacío cuando el documento no tiene contenido', () => {
    data.response = { path: 'vacio.md', content: '   ', kind: 'markdown' };
    load('vacio.md');
    expect(fixture.componentInstance.state).toBe('empty-doc');
  });

  it('deja listo un documento de imagen sin índice', () => {
    data.response = { path: 'img.png', content: '', kind: 'image' };
    load('img.png');
    expect(fixture.componentInstance.state).toBe('ready');
    expect(fixture.componentInstance.sections).toEqual([]);
  });

  it('muestra conteo de invariantes y filtros en documentos Markdown', () => {
    data.response = {
      path: 'checks.md',
      content: '<!-- INVARIANT: regla -->\n- [ ] pendiente',
      kind: 'markdown',
    };
    load('checks.md');
    expect(fixture.nativeElement.querySelector('[data-testid="invariant-count"]').textContent).toContain('1');
    expect(fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="filter-invariants"]')).toBeTruthy();
  });

  it('resalta la línea pendiente al activar su filtro', () => {
    data.response = { path: 'todo.md', content: '## Lista\n- [ ] pendiente\n- [x] completa', kind: 'markdown' };
    load('todo.md');
    fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]').click();
    fixture.detectChanges();
    const highlighted = fixture.nativeElement.querySelectorAll('.is-highlighted');
    expect(highlighted.length).toBe(1);
    expect(highlighted[0].textContent).toContain('pendiente');
  });

  it('combina filtros AND y anuncia estado vacío cuando no comparten línea', () => {
    data.response = { path: 'separados.md', content: '- [ ] tarea\n<!-- INVARIANT: regla -->', kind: 'markdown' };
    load('separados.md');
    fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]').click();
    fixture.nativeElement.querySelector('[data-testid="filter-invariants"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="filter-empty"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.is-highlighted').length).toBe(0);
  });

  it('reemplaza los resultados de análisis cuando cambia el artefacto', () => {
    data.response = { path: 'uno.md', content: '<!-- INVARIANT: uno -->', kind: 'markdown' };
    load('uno.md');
    fixture.nativeElement.querySelector('[data-testid="filter-invariants"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.is-highlighted').length).toBe(1);

    data.response = { path: 'dos.md', content: '- [ ] nueva tarea', kind: 'markdown' };
    load('dos.md');
    expect(fixture.nativeElement.querySelector('[data-testid="invariant-count"]').textContent).toContain('0');
    expect(fixture.nativeElement.querySelectorAll('.is-highlighted').length).toBe(0);
  });

  it('mantiene el documento visible y muestra vacío cuando filtros activos no encuentran coincidencias', () => {
    data.response = { path: 'sin-coincidencias.md', content: '- [x] completa', kind: 'markdown' };
    load('sin-coincidencias.md');
    fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="filter-empty"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="content-preview"]')).toBeTruthy();
  });

  it('ubica un encabezado del índice en menos de tres segundos con un documento de 500 líneas', () => {
    const lines = Array.from({ length: 500 }, (_, index) =>
      index % 10 === 0 ? `## Sección ${index + 1}` : `Contenido de la línea ${index + 1}`,
    );
    data.response = { path: 'memoria-grande.md', content: lines.join('\n'), kind: 'markdown' };
    const target = { scrollIntoView: jasmine.createSpy('scrollIntoView') } as unknown as HTMLElement;
    spyOn(document, 'getElementById').and.returnValue(target);

    const startedAt = performance.now();
    load('memoria-grande.md');
    const firstEntry = fixture.nativeElement.querySelector('[data-testid^="outline-item-"]') as HTMLButtonElement;
    firstEntry.click();
    fixture.detectChanges();
    const elapsedMs = performance.now() - startedAt;

    expect(target.scrollIntoView).toHaveBeenCalled();
    expect(elapsedMs).toBeLessThan(3000);
  });

  it('salta desde Herramientas al encabezado seleccionado y lo hace visible en menos de tres segundos', async () => {
    const lines = Array.from({ length: 500 }, (_, index) =>
      index % 10 === 0 ? `## Sección ${index + 1}` : `Contenido de la línea ${index + 1}`,
    );
    const targetTitle = 'Sección 401';
    data.response = { path: 'memoria-grande.md', content: lines.join('\n'), kind: 'markdown' };
    load('memoria-grande.md');

    const component = fixture.componentInstance;
    const targetSection = component.sections.find((section) => section.title === targetTitle);
    expect(targetSection).toBeDefined();
    if (!targetSection) return;

    // Selección por la interfaz de bloques real; la navegación posterior entra por el botón del panel.
    component.selectBlock({
      path: 'memoria-grande.md',
      contentRevision: String(component.contentRevision),
      startLine: targetSection.line,
      endLine: targetSection.line,
    });
    fixture.componentInstance.toolsOpen = true;
    fixture.detectChanges();

    const heading = fixture.nativeElement.ownerDocument.getElementById(targetSection.id) as HTMLElement;
    expect(heading).toBeTruthy();
    const button = fixture.nativeElement.querySelector('[data-testid="section-jump"]') as HTMLButtonElement;
    expect(button).toBeTruthy();

    const startedAt = performance.now();
    button.click();
    fixture.detectChanges();
    let visible = false;
    while (!visible && performance.now() - startedAt < 2800) {
      await new Promise((resolve) => setTimeout(resolve, 25));
      const rect = heading.getBoundingClientRect();
      visible = rect.bottom > 0 && rect.top < window.innerHeight;
    }
    const elapsedMs = performance.now() - startedAt;

    console.info(
      `[NFR1.1-U7] Saltar desde el panel en Chrome Headless 1024 px, 500 líneas: ${elapsedMs.toFixed(1)} ms`,
    );
    expect(visible).toBeTrue();
    expect(elapsedMs).toBeLessThan(3000);
  });

  it('muestra Editar para Markdown editable y abre el panel con ruta y versión', () => {
    data.response = { path: 'editable.md', content: '# Base', kind: 'markdown', editable: true, mtimeMs: 45 };
    load('editable.md');
    fixture.nativeElement.querySelector('[data-testid="workspace-edit"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="editor-panel"]')).toBeTruthy();
    expect(fixture.componentInstance.mtimeMs).toBe(45);
  });

  it('muestra el editor dentro de la rejilla, en lugar del contenido, y restaura el contenido al cerrar', () => {
    data.response = { path: 'editable.md', content: '# Base', kind: 'markdown', editable: true, mtimeMs: 45 };
    load('editable.md');
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.layout aidlc-content-view')).toBeTruthy();
    expect(root.querySelector('aidlc-editor-panel')).toBeNull();

    (root.querySelector('[data-testid="workspace-edit"]') as HTMLElement).click();
    fixture.detectChanges();
    const layout = root.querySelector('.layout') as HTMLElement;
    const editor = root.querySelector('aidlc-editor-panel') as HTMLElement;
    expect(layout.contains(editor)).toBeTrue();
    expect(editor.parentElement).toBe(layout);
    expect(root.querySelector('aidlc-content-view')).toBeNull();
    expect(editor.previousElementSibling?.tagName.toLowerCase()).toBe('aidlc-outline-panel');

    (root.querySelector('[data-testid="editor-close"]') as HTMLElement).click();
    fixture.detectChanges();
    expect(root.querySelector('aidlc-editor-panel')).toBeNull();
    expect(root.querySelector('.layout aidlc-content-view')).toBeTruthy();
  });

  it('oculta Editar para documentos no editables y conserva lectura', () => {
    data.response = { path: 'protegido.md', content: '# Lectura', kind: 'markdown', editable: false, mtimeMs: 45 };
    load('protegido.md');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-edit"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="content-preview"]')).toBeTruthy();
  });

  it('oculta Editar para formatos no Markdown aunque fueran declarados editables', () => {
    data.response = { path: 'data.json', content: '{}', kind: 'json', editable: true, mtimeMs: 45 };
    load('data.json');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-edit"]')).toBeNull();
  });

  it('cambia el path sin habilitar edición usando el estado del documento anterior', () => {
    data.response = { path: 'uno.md', content: '# Uno', kind: 'markdown', editable: true, mtimeMs: 10 };
    load('uno.md');
    data.response = { path: 'dos.md', content: '# Dos', kind: 'markdown', editable: false, mtimeMs: 20 };
    load('dos.md');
    expect(fixture.componentInstance.path).toBe('dos.md');
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-edit"]')).toBeNull();
  });
});
