import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';

import type { DocumentKind, DocumentView } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { DocumentViewerComponent } from './document-viewer.component';

class DataStub {
  readonly document$ = new Subject<DocumentView>();
  calls = 0;
  lastPath = '';

  getDocument(path: string) {
    this.calls += 1;
    this.lastPath = path;
    return this.document$.asObservable();
  }
}

const MARKDOWN_PATH = 'aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2/functional-spec.md';

/** Presupuesto de apertura de documento de NFR4.2: menos de 1 s. */
const DOCUMENT_OPEN_BUDGET_MS = 1000;

function documentView(content: string, kind: DocumentKind = 'markdown'): DocumentView {
  return { path: MARKDOWN_PATH, content, kind };
}

describe('DocumentViewerComponent', () => {
  let data: DataStub;
  let fixture: ComponentFixture<DocumentViewerComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  function render(path: string, kind?: DocumentKind): void {
    fixture.componentRef.setInput('path', path);
    if (kind) fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
  }

  /**
   * Ejecuta detección de cambios hasta que la vista cumple la condición o se
   * agota el presupuesto; devuelve el tiempo transcurrido desde `start`.
   */
  function renderUntil(isRendered: () => boolean, start: number, budgetMs: number): number {
    while (!isRendered() && performance.now() - start < budgetMs) {
      fixture.detectChanges();
    }
    return performance.now() - start;
  }

  beforeEach(async () => {
    data = new DataStub();
    await TestBed.configureTestingModule({
      imports: [DocumentViewerComponent],
      providers: [{ provide: ViewerDataService, useValue: data }],
    }).compileComponents();
    fixture = TestBed.createComponent(DocumentViewerComponent);
  });

  it('muestra el estado de carga al abrir un documento de texto', () => {
    render(MARKDOWN_PATH);
    expect(find('document-loading')).not.toBeNull();
    expect(data.lastPath).toBe(MARKDOWN_PATH);
  });

  it('renderiza Markdown escapando el HTML del documento', () => {
    render(MARKDOWN_PATH);
    data.document$.next(documentView("# Título\n\n**negrita**\n\n<script>alert('x')</script>"));
    fixture.detectChanges();

    const content = find('document-content');
    expect(content).not.toBeNull();
    expect(content?.querySelector('h1')?.textContent).toBe('Título');
    expect(content?.querySelector('strong')?.textContent).toBe('negrita');
    expect(content?.querySelector('script')).toBeNull();
    expect(content?.textContent).toContain("<script>alert('x')</script>");
  });

  it('muestra el estado vacío cuando el documento no tiene contenido', () => {
    render(MARKDOWN_PATH);
    data.document$.next(documentView(''));
    fixture.detectChanges();

    expect(find('document-empty')?.textContent).toContain('vacío');
  });

  it('muestra el error y permite reintentar sin bloquear', () => {
    render(MARKDOWN_PATH);
    data.document$.error(
      new ViewerProblemError({ type: 'about:blank', title: 'No disponible', status: 404 }),
    );
    fixture.detectChanges();

    expect(find('document-error')?.textContent).toContain('No disponible');
    const callsBefore = data.calls;
    find('document-retry')?.click();
    expect(data.calls).toBe(callsBefore + 1);
  });

  it('respeta la prop kind para renderizar JSON legible', () => {
    render('aidlc/doc.json', 'json');
    data.document$.next({ path: 'aidlc/doc.json', content: '{"a":1}', kind: 'json' });
    fixture.detectChanges();

    expect(find('document-json')?.textContent).toContain('"a": 1');
    expect(data.lastPath).toBe('aidlc/doc.json');
  });

  it('renderiza una tabla TSV', () => {
    render('aidlc/data.tsv', 'table');
    data.document$.next({ path: 'aidlc/data.tsv', content: 'name\tvalue\nalpha\t1', kind: 'table' });
    fixture.detectChanges();

    const table = find('document-table');
    expect(table).not.toBeNull();
    expect(table?.querySelectorAll('th').length).toBe(2);
    expect(table?.textContent).toContain('alpha');
  });

  it('rechaza una ruta fuera de la raíz sin pedir el documento', () => {
    render('../secreto.md');
    expect(find('document-error')).not.toBeNull();
    expect(data.calls).toBe(0);
  });

  it('renderiza imágenes desde /raw sin pedir el contenido', () => {
    render('aidlc/captura.png');
    expect(find('document-image')).not.toBeNull();
    expect(data.calls).toBe(0);
  });

  it('emite el cierre del documento', () => {
    render(MARKDOWN_PATH);
    const closed = jasmine.createSpy('closed');
    fixture.componentInstance.closed.subscribe(closed);
    find('document-close')?.click();
    expect(closed).toHaveBeenCalled();
  });

  it('T-DOC: abre el documento y renderiza su contenido en menos de 1 s (NFR4.2)', () => {
    // El reloj arranca al fijar el input `path`; la respuesta del doble de datos
    // llega sin latencia artificial y el tiempo medido se registra en la salida
    // del runner. El umbral no se relaja.
    const start = performance.now();
    fixture.componentRef.setInput('path', MARKDOWN_PATH);
    fixture.detectChanges();
    data.document$.next(documentView('# Título\n\nContenido del documento'));
    const elapsedMs = renderUntil(() => find('document-content') !== null, start, DOCUMENT_OPEN_BUDGET_MS);
    console.log(
      `[NFR4.2 · T-DOC apertura de documento] ${elapsedMs.toFixed(2)} ms (presupuesto < ${DOCUMENT_OPEN_BUDGET_MS} ms)`,
    );

    expect(find('document-content')?.textContent).toContain('Contenido del documento');
    expect(elapsedMs).toBeLessThan(DOCUMENT_OPEN_BUDGET_MS);
  });
});
