import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { AiActionsService } from '../../ai/ai-actions.service';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { VersionHistoryClient } from '../services/version-history-client.service';
import { WorkspaceViewComponent } from './workspace-view.component';

class ViewerDataStub {
  response: unknown;
  error: unknown;
  getDocument(): unknown {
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

  it('carga un .md, deriva secciones y queda listo', () => {
    data.response = { path: 'a.md', content: '# Uno\n\ntexto', kind: 'markdown' };
    load('a.md');
    const component = fixture.componentInstance;
    expect(component.state).toBe('ready');
    expect(component.sections.map((s) => s.id)).toEqual(['uno']);
    expect(fixture.nativeElement.querySelector('[data-testid="content-preview"]')).toBeTruthy();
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

  it('muestra Editar para Markdown editable y abre el panel con ruta y versión', () => {
    data.response = { path: 'editable.md', content: '# Base', kind: 'markdown', editable: true, mtimeMs: 45 };
    load('editable.md');
    fixture.nativeElement.querySelector('[data-testid="workspace-edit"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="editor-panel"]')).toBeTruthy();
    expect(fixture.componentInstance.mtimeMs).toBe(45);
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
