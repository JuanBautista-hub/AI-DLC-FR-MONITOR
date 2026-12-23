import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, Observable, of, throwError } from 'rxjs';

import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { CodekbService } from '../services/codekb.service';
import type { CodekbFile, CodekbIndex } from '../models/codekb.models';
import type { ViewerEvent } from '../../intents/models/intent-view.models';
import { CodekbViewComponent } from './codekb-view.component';

class CodekbStub {
  index: CodekbIndex = sampleIndex();
  fileCalls: Array<{ project: string; path: string }> = [];
  indexError: unknown = null;
  fileError: unknown = null;
  fileOverride: CodekbFile | null = null;
  getIndex(): Observable<CodekbIndex> {
    return this.indexError ? throwError(() => this.indexError) : of(this.index);
  }
  getFile(project: string, path: string): Observable<CodekbFile> {
    this.fileCalls.push({ project, path });
    if (this.fileError) return throwError(() => this.fileError);
    return of(this.fileOverride ?? sampleFile(project, path));
  }
}

class ViewerDataStub {
  subscribeEvents(): Observable<ViewerEvent> {
    return NEVER;
  }
}

function sampleIndex(): CodekbIndex {
  return {
    space: 'default',
    projectRoot: 'C:/proyectos/alpha',
    codekbRoot: 'spaces/default/codekb',
    activeProject: 'alpha',
    projects: [
      {
        id: 'alpha',
        name: 'Alpha',
        updatedAt: Date.UTC(2026, 11, 19),
        documents: [
          {
            path: 'business-overview.md',
            name: 'business-overview.md',
            title: 'Business Overview - Alpha',
            size: 4096,
            mtimeMs: Date.UTC(2026, 11, 19),
            category: 'vision',
            categoryLabel: 'Visión',
            order: 10,
            headings: [
              { level: 1, text: 'Business Overview - Alpha', id: 'business-overview-alpha' },
              { level: 2, text: 'Propósito', id: 'proposito' },
            ],
          },
          {
            path: 'notes/custom-guide.md',
            name: 'custom-guide.md',
            title: 'Guía propia',
            size: 2048,
            mtimeMs: Date.UTC(2026, 11, 18),
            category: 'other',
            categoryLabel: 'Otros documentos',
            order: 90,
            headings: [{ level: 2, text: 'Detalle', id: 'detalle' }],
          },
        ],
        run: {
          date: '2026-12-19',
          commit: '1aeef5df0b428f2be008e7c24b2efd230ae7106e',
          shortCommit: '1aeef5d',
          scopeKind: 'partial',
          intent: 'alpha-intent',
          analyzedPaths: 3,
          shallowPaths: 5,
          sourcePath: 'notes/custom-guide.md',
          sourceTitle: 'Guía propia',
        },
      },
      {
        id: 'beta',
        name: 'Beta',
        updatedAt: Date.UTC(2026, 10, 1),
        documents: [
          {
            path: 'architecture.md',
            name: 'architecture.md',
            title: 'Architecture - Beta',
            size: 1024,
            mtimeMs: Date.UTC(2026, 10, 1),
            category: 'architecture',
            categoryLabel: 'Arquitectura',
            order: 20,
            headings: [{ level: 2, text: 'Resumen', id: 'resumen' }],
          },
        ],
        run: null,
      },
    ],
  };
}

function sampleFile(project: string, path: string): CodekbFile {
  return {
    project,
    path,
    name: path.split('/').pop() ?? path,
    title: path === 'business-overview.md' ? 'Business Overview - Alpha' : `Documento ${path}`,
    content: `# ${path}\n\n## Propósito\n\nTexto dinámico de ${path}.\n`,
    size: 2048,
    mtimeMs: Date.UTC(2026, 11, 19),
    headings: [
      { level: 1, text: path, id: 'titulo' },
      { level: 2, text: 'Propósito', id: 'proposito' },
    ],
    category: 'other',
    categoryLabel: 'Otros documentos',
  };
}

describe('CodekbViewComponent', () => {
  let fixture: ComponentFixture<CodekbViewComponent>;
  let codekb: CodekbStub;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    codekb = new CodekbStub();
    await TestBed.configureTestingModule({
      imports: [CodekbViewComponent],
      providers: [
        provideRouter([]),
        { provide: CodekbService, useValue: codekb },
        { provide: ViewerDataService, useValue: new ViewerDataStub() },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CodekbViewComponent);
  });

  it('carga el CodeKB, selecciona el proyecto activo y su primer documento', () => {
    fixture.detectChanges();
    fixture.detectChanges();

    expect(codekb.fileCalls[0]).toEqual({ project: 'alpha', path: 'business-overview.md' });
    expect(find('codekb-view')).not.toBeNull();
    expect(find('codekb-doc-title')?.textContent).toContain('Business Overview - Alpha');
    expect(find('codekb-content')?.textContent).toContain('Texto dinámico');
    const groups = fixture.nativeElement.querySelectorAll('[data-testid="codekb-group"]');
    expect(groups.length).toBe(2);
    expect(groups[0].textContent).toContain('Visión');
    expect(groups[1].textContent).toContain('Otros documentos');
    expect(find('codekb-doc-count')?.textContent).toContain('2 archivos Markdown');
    expect(find('codekb-run-pill')?.textContent).toContain('Run 19 dic 2026');
    expect(find('codekb-run-pill')?.textContent).toContain('1aeef5d');
    expect(find('codekb-outline-item')?.textContent).toContain('Propósito');
  });

  it('cambia de proyecto y de documento de forma dinámica', () => {
    fixture.detectChanges();
    const select = find('codekb-project-select') as HTMLSelectElement;
    select.value = 'beta';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(codekb.fileCalls[codekb.fileCalls.length - 1]).toEqual({
      project: 'beta',
      path: 'architecture.md',
    });
    expect(find('codekb-doc-title')?.textContent).toContain('Documento architecture.md');
    expect(find('codekb-doc-count')?.textContent).toContain('1 archivo Markdown');
    expect(find('codekb-run-empty')).not.toBeNull();

    const docs = fixture.nativeElement.querySelectorAll('[data-testid="codekb-doc-item"]');
    expect(docs.length).toBe(1);

    select.value = 'alpha';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const alphaDocs = fixture.nativeElement.querySelectorAll('[data-testid="codekb-doc-item"]');
    expect(alphaDocs.length).toBe(2);
  });

  it('filtra por título, encabezados y muestra sin resultados', () => {
    fixture.detectChanges();
    const filter = find('codekb-filter') as HTMLInputElement;
    filter.value = 'guía';
    filter.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="codekb-doc-item"]').length).toBe(1);

    filter.value = 'zzz';
    filter.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(find('codekb-no-results')).not.toBeNull();

    filter.value = '';
    filter.dispatchEvent(new Event('input'));
    const search = find('codekb-search') as HTMLInputElement;
    search.value = 'propósito';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="codekb-doc-item"]').length).toBe(1);

    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(find('codekb-no-results')).not.toBeNull();
    (find('codekb-search-clear') as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="codekb-doc-item"]').length).toBe(2);
  });

  it('abre el documento fuente del último run y relaciona documentos', () => {
    fixture.detectChanges();
    (find('codekb-open-timestamp') as HTMLElement).click();
    fixture.detectChanges();
    expect(codekb.fileCalls[codekb.fileCalls.length - 1]).toEqual({
      project: 'alpha',
      path: 'notes/custom-guide.md',
    });
    const related = fixture.nativeElement.querySelectorAll('[data-testid="codekb-related-item"]');
    expect(related.length).toBe(1);
    expect(related[0].textContent).toContain('Business Overview');
  });

  it('muestra el estado vacío cuando el proyecto no tiene CodeKB', () => {
    codekb.index = { ...sampleIndex(), projects: [], activeProject: '' };
    fixture.detectChanges();
    expect(find('codekb-empty')).not.toBeNull();
    expect(find('codekb-loading')).toBeNull();
  });

  it('muestra el error de carga y permite reintentar', () => {
    codekb.indexError = new Error('API caída');
    fixture.detectChanges();
    expect(find('codekb-error')?.textContent).toContain('API caída');

    codekb.indexError = null;
    (find('codekb-retry') as HTMLElement).click();
    fixture.detectChanges();
    expect(find('codekb-document')).not.toBeNull();
  });

  it('muestra error al leer un documento y permite reintentar', () => {
    codekb.fileError = new Error('Documento ilegible');
    fixture.detectChanges();
    expect(find('codekb-file-error')?.textContent).toContain('Documento ilegible');

    codekb.fileError = null;
    (find('codekb-file-retry') as HTMLElement).click();
    fixture.detectChanges();
    expect(find('codekb-document')).not.toBeNull();
  });
});
