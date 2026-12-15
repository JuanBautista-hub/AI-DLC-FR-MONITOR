import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { ArtifactDraftService } from '../services/artifact-draft.service';
import { EditorPanelComponent } from './editor-panel.component';

describe('EditorPanelComponent', () => {
  let fixture: ComponentFixture<EditorPanelComponent>;
  let data: { saveDocument: jasmine.Spy; getDocument: jasmine.Spy };
  let drafts: ArtifactDraftService;
  const find = (id: string): HTMLElement | null => fixture.nativeElement.querySelector(`[data-testid="${id}"]`);

  beforeEach(async () => {
    data = {
      saveDocument: jasmine.createSpy().and.returnValue(of(200)),
      getDocument: jasmine
        .createSpy()
        .and.returnValue(of({ path: 'a.md', content: '# Recargado', kind: 'markdown', editable: true, mtimeMs: 300 })),
    };
    drafts = new ArtifactDraftService();
    await TestBed.configureTestingModule({
      imports: [EditorPanelComponent],
      providers: [
        { provide: ViewerDataService, useValue: data },
        { provide: ArtifactDraftService, useValue: drafts },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EditorPanelComponent);
    fixture.componentRef.setInput('path', 'a.md');
    fixture.componentRef.setInput('content', '# Base');
    fixture.componentRef.setInput('baseMtime', 100);
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
  });

  function change(value: string): void {
    const textarea = find('editor-source') as HTMLTextAreaElement;
    textarea.value = value;
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('aplica los estilos del tema al editor: textarea monoespaciado, previa md y sin colores fijos', () => {
    const textarea = find('editor-source') as HTMLTextAreaElement;
    for (const cls of ['rounded-lg', 'border-border', 'bg-panel-2', 'font-mono', 'text-ink']) {
      expect(textarea.classList).withContext(cls).toContain(cls);
    }
    const preview = find('editor-preview') as HTMLElement;
    expect(preview.classList).toContain('md');
    expect(preview.classList).toContain('border-border');
    expect(find('editor-panel')?.classList).toContain('bg-panel');
    expect(fixture.nativeElement.innerHTML).not.toContain('#2563eb');
  });
  it('renderiza preview Markdown seguro', () => {
    change('# <img src=x onerror=alert(1)>');
    expect(find('editor-preview')?.querySelector('img')).toBeNull();
  });
  it('marca dirty y guarda solo ante acción explícita', () => {
    change('# Cambio');
    expect((find('editor-save') as HTMLButtonElement).disabled).toBeFalse();
    expect(data.saveDocument).not.toHaveBeenCalled();
    find('editor-save')?.click();
    expect(data.saveDocument).toHaveBeenCalledOnceWith('a.md', '# Cambio', 100);
  });
  it('limpia borrador y actualiza versión al guardar correctamente', () => {
    change('# Cambio');
    find('editor-save')?.click();
    expect(drafts.getDraft('a.md')).toBeNull();
    expect(fixture.componentInstance.baseMtime).toBe(200);
  });
  it('conserva borrador ante 403 y refresca permisos solo por acción explícita', () => {
    data.saveDocument.and.returnValue(
      throwError(() => new ViewerProblemError({ type: 'about:blank', title: 'No autorizado', status: 403 })),
    );
    change('# Cambio');
    find('editor-save')?.click();
    fixture.detectChanges();
    expect(drafts.getDraft('a.md')?.baseMtime).toBe(100);
    expect(find('editor-refresh-permissions')).not.toBeNull();
    expect(data.getDocument).not.toHaveBeenCalled();
    find('editor-refresh-permissions')?.click();
    expect(data.getDocument).toHaveBeenCalledOnceWith('a.md');
  });
  it('conserva el borrador y versión original ante 409 sin segundo guardado', () => {
    data.saveDocument.and.returnValue(
      throwError(() => new ViewerProblemError({ type: 'about:blank', title: 'Conflicto', status: 409 })),
    );
    change('# Cambio');
    find('editor-save')?.click();
    fixture.detectChanges();
    expect(drafts.getDraft('a.md')?.baseMtime).toBe(100);
    expect(data.saveDocument).toHaveBeenCalledTimes(1);
    expect(find('editor-reload')).not.toBeNull();
  });
  it('limpia el borrador con confirmación explícita al recargar', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    change('# Cambio');
    data.saveDocument.and.returnValue(
      throwError(() => new ViewerProblemError({ type: 'about:blank', title: 'Conflicto', status: 409 })),
    );
    find('editor-save')?.click();
    fixture.detectChanges();
    find('editor-reload')?.click();
    expect(drafts.getDraft('a.md')).toBeNull();
    expect(fixture.componentInstance.content).toBe('# Recargado');
  });
  it('anuncia estado y proporciona controles accesibles de teclado', () => {
    expect(find('editor-status')?.getAttribute('aria-live')).toBe('polite');
    expect(find('editor-source')).not.toBeNull();
    expect(find('editor-close')?.tagName).toBe('BUTTON');
  });

  for (const name of ['Interpretations', 'Deviations', 'Tradeoffs', 'Open questions']) {
    it(`inserta ${name} en el cursor, conserva la selección original y no escribe hasta Guardar`, () => {
      fixture.componentRef.setInput('blockTarget', { line: 1 });
      change('Antes\nDespués');
      const textarea = find('editor-source') as HTMLTextAreaElement;
      textarea.setSelectionRange(6, 9);
      const button = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[data-testid="editor-template"]'),
      ).find((element) => element.textContent?.trim() === name);
      expect(button).toBeDefined();
      button?.click();
      fixture.detectChanges();
      expect(textarea.value.startsWith('Antes\n')).toBeTrue();
      expect(textarea.value.endsWith('Después')).toBeTrue();
      expect(textarea.value).toContain(`## ${name}\n`);
      expect(find('editor-preview')?.textContent ?? '').toContain(name);
      expect(document.activeElement).toBe(textarea);
      expect(textarea.selectionStart).toBe(textarea.value.indexOf('Después'));
      expect(data.saveDocument).not.toHaveBeenCalled();
      find('editor-save')?.click();
      expect(data.saveDocument).toHaveBeenCalledOnceWith('a.md', textarea.value, 100);
    });
  }

  it('no ofrece plantillas al abrir el editor general o perder permiso', () => {
    expect(find('editor-template')).toBeNull();
    fixture.componentRef.setInput('blockTarget', { line: 1 });
    fixture.componentRef.setInput('editable', false);
    fixture.detectChanges();
    expect(find('editor-template')).toBeNull();
  });

  function openContextualEditor(source: string): void {
    fixture.destroy();
    fixture = TestBed.createComponent(EditorPanelComponent);
    fixture.componentRef.setInput('path', 'a.md');
    fixture.componentRef.setInput('content', source);
    fixture.componentRef.setInput('baseMtime', 150);
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('blockTarget', { line: 2 });
    fixture.detectChanges();
  }

  it('enfoca la línea en CRLF y conserva los saltos y la versión base al insertar', () => {
    const source = '# Inicio\r\n## Sección\r\nTexto';
    drafts.setDraft('a.md', source, 100);
    openContextualEditor(source);
    const textarea = find('editor-source') as HTMLTextAreaElement;
    expect(document.activeElement).toBe(textarea);
    expect(textarea.selectionStart).toBe('# Inicio\n'.length);
    expect(textarea.selectionEnd).toBe(textarea.selectionStart);

    find('editor-template')?.click();
    fixture.detectChanges();
    const stored = drafts.getDraft('a.md');
    expect(stored?.content).toBe(
      '# Inicio\r\n\r\n\r\n## Interpretations\r\n\r\n- Describe la interpretación y su fundamento.\r\n\r\n## Sección\r\nTexto',
    );
    expect(stored?.baseMtime).toBe(100);
    expect(textarea.selectionStart).toBe(textarea.value.indexOf('## Sección'));
    expect(data.saveDocument).not.toHaveBeenCalled();
    find('editor-save')?.click();
    expect(data.saveDocument).toHaveBeenCalledOnceWith('a.md', stored?.content, 100);
  });

  it('avisa sin reposicionar el cursor ni modificar un borrador divergente al abrir', () => {
    const source = '# Inicio\n## Sección\nTexto';
    drafts.setDraft('a.md', source.replace('Texto', 'Texto editado'), 100);
    const stored = drafts.getDraft('a.md');
    const jump = spyOn(HTMLTextAreaElement.prototype, 'setSelectionRange').and.callThrough();
    openContextualEditor(source);
    expect(document.activeElement).toBe(find('editor-source'));
    expect(find('editor-status')?.textContent).toContain('sin salto');
    expect(jump).not.toHaveBeenCalled();
    expect(drafts.getDraft('a.md')).toBe(stored);
    expect(data.saveDocument).not.toHaveBeenCalled();
  });

  it('conserva CRLF al editar después de insertar una plantilla', () => {
    const source = '# Inicio\r\n## Sección\r\nTexto';
    drafts.setDraft('a.md', source, 100);
    openContextualEditor(source);
    find('editor-template')?.click();
    const textarea = find('editor-source') as HTMLTextAreaElement;
    textarea.value += ' añadido';
    textarea.dispatchEvent(new Event('input'));
    const saved = drafts.getDraft('a.md')?.content ?? '';
    expect(saved).toContain('Texto añadido');
    expect(saved.replace(/\r\n/g, '')).not.toContain('\n');
  });

  it('conserva los saltos mixtos fuera de la edición', () => {
    const source = '# Inicio\r\n## Sección\nTexto';
    drafts.setDraft('a.md', source, 100);
    openContextualEditor(source);
    const textarea = find('editor-source') as HTMLTextAreaElement;
    textarea.value = textarea.value.replace('Texto', 'Texto editado');
    textarea.dispatchEvent(new Event('input'));
    expect(drafts.getDraft('a.md')?.content).toBe('# Inicio\r\n## Sección\nTexto editado');
  });
});
