import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BlockActionsComponent } from './block-actions.component';
import { resolveBlock, type BlockSource } from '../models/block-actions.models';
import { ArtifactAnalyzerService } from '../services/artifact-analyzer.service';

describe('BlockActionsComponent', () => {
  let fixture: ComponentFixture<BlockActionsComponent>;
  const query = (id: string): HTMLButtonElement => fixture.nativeElement.querySelector(`[data-testid="${id}"]`);
  const markdown =
    'Prólogo\r\n\r\n# Padre\r\n## Igual\r\nUno\r\n## Igual\r\n<!-- INVARIANT: válida -->\r\n<!-- INVARIANT inválida -->\r\n# Fuera';
  const source: BlockSource = {
    markdown,
    path: 'prueba.md',
    analysis: new ArtifactAnalyzerService().analyze(markdown, '1'),
  };
  const select = (line: number) => ({ path: source.path, contentRevision: '1', startLine: line, endLine: line });

  beforeEach(() => {
    fixture = TestBed.createComponent(BlockActionsComponent);
    fixture.componentRef.setInput('source', source);
    fixture.componentRef.setInput('context', resolveBlock(source, select(7)));
    fixture.detectChanges();
  });

  it('usa los tokens del tema en el contenedor y los botones, sin colores fijos', () => {
    const section = query('block-actions');
    ['bg-panel', 'border-border', 'rounded-lg', 'text-ink'].forEach((name) =>
      expect(section.classList).toContain(name),
    );
    const button = query('block-verify');
    ['rounded-md', 'border-border', 'bg-panel', 'text-ink', 'hover:bg-panel-2', 'focus-visible:outline-brand'].forEach(
      (name) => expect(button.classList).toContain(name),
    );
    expect(fixture.nativeElement.innerHTML).not.toMatch(/#f4f7ff|#65778d/i);
  });

  it('usa el rango más interno y distingue secciones repetidas; conserva el prólogo como bloque', () => {
    expect(resolveBlock(source, select(7))).toEqual(
      jasmine.objectContaining({ startLine: 6, endLine: 8, sectionId: 'igual-1' }),
    );
    expect(resolveBlock(source, select(3))?.endLine).toBe(8);
    expect(resolveBlock(source, select(1))?.blockText).toBe('Prólogo');
    expect(resolveBlock(source, select(9))?.endLine).toBe(9);
  });

  it('descarta una ruta anterior, revisión anterior o rango inválido', () => {
    expect(resolveBlock(source, { ...select(7), path: 'otro.md' })).toBeNull();
    expect(resolveBlock(source, { ...select(7), contentRevision: '0' })).toBeNull();
    expect(resolveBlock(source, { ...select(7), endLine: 99 })).toBeNull();
  });

  it('ofrece solo consultas en lectura y Editar cuando C1 lo permite', () => {
    expect(query('block-edit')).toBeNull();
    expect(query('block-ask')).toBeTruthy();
    expect(query('block-summarize')).toBeTruthy();
    expect(query('block-verify')).toBeTruthy();
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    const edit = jasmine.createSpy();
    fixture.componentInstance.edit.subscribe(edit);
    query('block-edit').click();
    expect(edit).toHaveBeenCalledTimes(1);
  });

  it('anuncia recuentos, línea y motivo sin emitir IA ni quitar foco', () => {
    const deliver = jasmine.createSpy();
    fixture.componentInstance.ai.subscribe(deliver);
    query('block-verify').focus();
    query('block-verify').click();
    fixture.detectChanges();
    expect(query('block-status').textContent).toContain('1 válidas, 1 inválidas');
    expect(fixture.nativeElement.textContent).toContain('Línea 8');
    expect(fixture.nativeElement.textContent).toContain('Falta');
    expect(document.activeElement).toBe(query('block-verify'));
    expect(deliver).not.toHaveBeenCalled();
  });

  it('informa la ausencia de marcas y de consumidor de IA', () => {
    fixture.componentRef.setInput('context', resolveBlock(source, select(1)));
    fixture.detectChanges();
    query('block-verify').click();
    fixture.detectChanges();
    expect(query('block-status').textContent).toContain('No hay marcas');
    expect(query('block-ask').disabled).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('no está disponible');
  });

  it('limpia los resultados al cambiar la revisión y no emite un contexto anterior', () => {
    const deliver = jasmine.createSpy();
    fixture.componentInstance.ai.subscribe(deliver);
    fixture.componentRef.setInput('aiAvailable', true);
    query('block-verify').click();
    fixture.componentRef.setInput('source', { ...source, analysis: { ...source.analysis, contentRevision: '2' } });
    fixture.detectChanges();
    expect(query('block-status').textContent?.trim()).toBe('');
    query('block-summarize').click();
    expect(deliver).not.toHaveBeenCalled();
  });
});
