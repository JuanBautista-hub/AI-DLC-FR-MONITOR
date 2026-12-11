import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import type { DocumentKind, DocumentView } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { DocumentViewerComponent } from './document-viewer.component';

class DataStub {
  readonly document$ = new Subject<DocumentView>();
  calls = 0;
  lastPath = '';
  readonly saveDocument = jasmine.createSpy('saveDocument').and.returnValue(of(456));
  readonly drafts = new Map<string, { content: string; baseMtime: number; error?: string }>();
  readonly cleared: string[] = [];

  getDocument(path: string) {
    this.calls += 1;
    this.lastPath = path;
    return this.document$.asObservable();
  }

  getDraft(path: string) {
    return this.drafts.get(path) ?? null;
  }

  setDraft(path: string, content: string, baseMtime: number): void {
    this.drafts.set(path, { content, baseMtime });
  }

  setDraftError(path: string, error: string): void {
    const draft = this.drafts.get(path);
    if (draft) this.drafts.set(path, { ...draft, error });
  }

  clearDraft(path: string): void {
    this.cleared.push(path);
    this.drafts.delete(path);
  }
}

const MARKDOWN_PATH = 'aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2/functional-spec.md';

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
    data.document$.error(new ViewerProblemError({ type: 'about:blank', title: 'No disponible', status: 404 }));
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

  it('cierra el visor reutilizable cuando cambia el contexto propietario', () => {
    fixture.componentRef.setInput('contextKey', 'intent-uno');
    render(MARKDOWN_PATH);
    const closed = jasmine.createSpy('closed');
    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentRef.setInput('contextKey', 'intent-dos');
    fixture.detectChanges();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('permite ampliar y restaurar el visor', () => {
    render(MARKDOWN_PATH);
    find('document-fullscreen')?.click();
    fixture.detectChanges();
    expect(find('document-viewer')?.classList.contains('document-fullscreen')).toBeTrue();
    find('document-fullscreen')?.click();
    fixture.detectChanges();
    expect(find('document-viewer')?.classList.contains('document-fullscreen')).toBeFalse();
  });

  it('agrupa las acciones arriba y permite ajustar y restablecer el zoom', () => {
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Texto'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    const toolbar = fixture.nativeElement.querySelector('header');
    expect(toolbar.querySelector('[data-testid="document-edit"]')).not.toBeNull();
    expect(toolbar.querySelector('[data-testid="document-fullscreen"]')).not.toBeNull();
    expect(toolbar.querySelector('[data-testid="document-bookmark"]')).not.toBeNull();
    find('document-zoom-in')?.click();
    fixture.detectChanges();
    expect(find('document-zoom-reset')?.textContent).toContain('110%');
    expect(find('document-zoom-content')?.style.getPropertyValue('zoom')).toBe('1.1');
    find('document-zoom-reset')?.click();
    fixture.detectChanges();
    expect(find('document-zoom-reset')?.textContent).toContain('100%');
  });

  it('recuerda la marca de un archivo y permite quitarla', () => {
    const key = `aidlc-viewer:bookmark:${MARKDOWN_PATH}`;
    localStorage.removeItem(key);
    render(MARKDOWN_PATH);
    find('document-bookmark')?.click();
    fixture.detectChanges();
    expect(localStorage.getItem(key)).toBe('1');
    expect(find('document-bookmark')?.getAttribute('aria-pressed')).toBe('true');
    find('document-bookmark')?.click();
    fixture.detectChanges();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('edita y guarda un documento editable con su versión original', () => {
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('# Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('header [data-testid="document-save"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('header [data-testid="document-cancel"]')).not.toBeNull();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = '# Nuevo';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();
    expect(data.saveDocument).toHaveBeenCalledWith(MARKDOWN_PATH, '# Nuevo', 123);
    expect(find('document-content')?.textContent).toContain('Nuevo');
  });

  it('conserva el borrador cuando el archivo cambió en disco', () => {
    data.saveDocument.and.returnValue(throwError(() => new Error('El archivo cambió en disco')));
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Mi cambio';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();
    expect(find('document-save-error')?.textContent).toContain('cambió en disco');
    expect((find('document-editor') as HTMLTextAreaElement).value).toBe('Mi cambio');
  });

  it('conserva el borrador sin guardar al cerrar el visor y lo recupera al reabrirlo', () => {
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Cambio sin guardar';
    editor.dispatchEvent(new Event('input'));
    fixture.destroy();

    const reopened = TestBed.createComponent(DocumentViewerComponent);
    reopened.componentRef.setInput('path', MARKDOWN_PATH);
    reopened.detectChanges();
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    reopened.detectChanges();

    expect(reopened.nativeElement.querySelector('[data-testid="document-draft-notice"]')).not.toBeNull();
    (reopened.nativeElement.querySelector('[data-testid="document-edit"]') as HTMLButtonElement).click();
    reopened.detectChanges();
    expect((reopened.nativeElement.querySelector('[data-testid="document-editor"]') as HTMLTextAreaElement).value).toBe(
      'Cambio sin guardar',
    );
    reopened.destroy();
  });

  it('descarta el borrador al cancelar la edición', () => {
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Temporal';
    editor.dispatchEvent(new Event('input'));
    find('document-cancel')?.click();
    fixture.detectChanges();
    expect(data.cleared).toContain(MARKDOWN_PATH);
    expect(find('document-draft-notice')).toBeNull();
  });

  it('deja terminar un guardado en curso aunque se cierre el visor', () => {
    const saving = new Subject<number>();
    data.saveDocument.and.returnValue(saving.asObservable());
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Guardado en curso';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.destroy();

    saving.next(456);
    saving.complete();
    expect(data.cleared).toContain(MARKDOWN_PATH);
  });

  it('guarda un borrador recuperado con la versión con la que se escribió', () => {
    data.drafts.set(MARKDOWN_PATH, { content: 'Borrador antiguo', baseMtime: 100 });
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 999 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    find('document-save')?.click();
    fixture.detectChanges();
    expect(data.saveDocument).toHaveBeenCalledWith(MARKDOWN_PATH, 'Borrador antiguo', 100);
  });

  it('recuerda el último fallo de guardado al reabrir el documento', () => {
    data.saveDocument.and.returnValue(throwError(() => new Error('El archivo cambió en disco')));
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Mi cambio';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();
    fixture.destroy();

    const reopened = TestBed.createComponent(DocumentViewerComponent);
    reopened.componentRef.setInput('path', MARKDOWN_PATH);
    reopened.detectChanges();
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    reopened.detectChanges();
    expect(reopened.nativeElement.querySelector('[data-testid="document-draft-error"]')?.textContent).toContain(
      'cambió en disco',
    );
    reopened.destroy();
  });

  it('reactiva Guardar cuando un guardado en curso termina en otro documento', () => {
    const saving = new Subject<number>();
    data.saveDocument.and.returnValue(saving.asObservable());
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Guardando';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();

    fixture.componentRef.setInput('path', 'aidlc/otro.md');
    fixture.detectChanges();
    data.document$.next({ path: 'aidlc/otro.md', content: 'Otro', kind: 'markdown', editable: true, mtimeMs: 500 });
    fixture.detectChanges();

    saving.next(456);
    saving.complete();
    fixture.detectChanges();

    find('document-edit')?.click();
    fixture.detectChanges();
    expect((find('document-save') as HTMLButtonElement).disabled).toBeFalse();
    expect((find('document-cancel') as HTMLButtonElement).disabled).toBeFalse();
  });

  it('rebasa el borrador tras un conflicto para poder volver a guardarlo', () => {
    data.saveDocument.and.returnValue(
      throwError(
        () => new ViewerProblemError({ type: 'about:blank', title: 'El archivo cambió en disco', status: 409 }),
      ),
    );
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Mi cambio';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();

    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 999 });
    fixture.detectChanges();
    expect(data.drafts.get(MARKDOWN_PATH)?.baseMtime).toBe(999);

    data.saveDocument.and.returnValue(of(1000));
    find('document-save')?.click();
    fixture.detectChanges();
    expect(data.saveDocument).toHaveBeenCalledWith(MARKDOWN_PATH, 'Mi cambio', 999);
  });

  it('no pierde el texto escrito durante un guardado en curso', () => {
    const saving = new Subject<number>();
    data.saveDocument.and.returnValue(saving.asObservable());
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Primera versión';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();

    // Mientras el guardado sigue en curso, la persona escribe más texto.
    const during = find('document-editor') as HTMLTextAreaElement;
    during.value = 'Texto escrito durante el guardado';
    during.dispatchEvent(new Event('input'));

    saving.next(456);
    saving.complete();
    fixture.detectChanges();

    expect(find('document-editor')).not.toBeNull();
    expect((find('document-editor') as HTMLTextAreaElement).value).toBe('Texto escrito durante el guardado');
    expect(data.drafts.get(MARKDOWN_PATH)?.content).toBe('Texto escrito durante el guardado');
    expect(data.drafts.get(MARKDOWN_PATH)?.baseMtime).toBe(456);
  });

  it('no borra un texto escrito después de reabrir el documento mientras el guardado seguía en curso', () => {
    const saving = new Subject<number>();
    data.saveDocument.and.returnValue(saving.asObservable());
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Texto enviado';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();
    fixture.destroy();

    // La persona reabre el mismo documento y escribe otra cosa antes de la respuesta.
    data.drafts.set(MARKDOWN_PATH, { content: 'Texto nuevo tras reabrir', baseMtime: 123 });
    saving.next(456);
    saving.complete();

    expect(data.drafts.get(MARKDOWN_PATH)?.content).toBe('Texto nuevo tras reabrir');
  });

  it('no sobrescribe un texto escrito tras reabrir el documento cuando el guardado en curso responde 409', () => {
    const saving = new Subject<number>();
    data.saveDocument.and.returnValue(saving.asObservable());
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 123 });
    fixture.detectChanges();
    find('document-edit')?.click();
    fixture.detectChanges();
    const editor = find('document-editor') as HTMLTextAreaElement;
    editor.value = 'Texto enviado';
    editor.dispatchEvent(new Event('input'));
    find('document-save')?.click();
    fixture.detectChanges();
    fixture.destroy();

    // La persona reabre el mismo documento y escribe otra cosa antes de la respuesta.
    data.drafts.set(MARKDOWN_PATH, { content: 'Texto nuevo tras reabrir', baseMtime: 123 });
    saving.error(new ViewerProblemError({ type: 'about:blank', title: 'El archivo cambió en disco', status: 409 }));
    // La rama de conflicto relee la versión actual del documento.
    data.document$.next({ ...documentView('Original'), editable: true, mtimeMs: 999 });

    expect(data.drafts.get(MARKDOWN_PATH)?.content).toBe('Texto nuevo tras reabrir');
    expect(data.drafts.get(MARKDOWN_PATH)?.baseMtime).toBe(123);
  });

  it('no permite editar archivos protegidos', () => {
    render(MARKDOWN_PATH);
    data.document$.next({ ...documentView('Protegido'), editable: false, mtimeMs: 123 });
    fixture.detectChanges();
    expect(find('document-edit')).toBeNull();
  });
});
