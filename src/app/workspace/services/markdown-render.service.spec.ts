import { TestBed } from '@angular/core/testing';

import { MarkdownRenderService } from './markdown-render.service';

describe('MarkdownRenderService', () => {
  let service: MarkdownRenderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MarkdownRenderService);
  });

  it('renderiza encabezados con id', () => {
    const html = service.render('# Hola');
    expect(html).toContain('<h1 id="hola">Hola</h1>');
  });

  it('escapa el HTML crudo del documento', () => {
    const html = service.render('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('devuelve el mismo resultado cacheado para el mismo contenido', () => {
    const md = '## Repetido';
    expect(service.render(md)).toBe(service.render(md));
  });

  it('devuelve vacío para contenido vacío', () => {
    expect(service.render('')).toBe('');
  });

  it('devuelve fragmentos con rangos de línea para encabezados y párrafos', () => {
    const blocks = service.renderBlocks('# Título\n\nprimera línea\ncontinuación');
    expect(blocks.map(({ kind, startLine, endLine }) => ({ kind, startLine, endLine }))).toEqual([
      { kind: 'heading', startLine: 1, endLine: 1 },
      { kind: 'paragraph', startLine: 3, endLine: 4 },
    ]);
  });

  it('abarca todas las líneas de una cerca de código', () => {
    const [block] = service.renderBlocks('```md\n</script>\n- [ ] muestra\n```');
    expect(block.kind).toBe('code');
    expect(block.startLine).toBe(1);
    expect(block.endLine).toBe(4);
    expect(block.html).toContain('&lt;/script&gt;');
  });

  it('mantiene una lista completa como bloque para preservar anidación', () => {
    const [block] = service.renderBlocks('- [ ] padre\n  - [x] hijo\n- fin');
    expect(block.kind).toBe('list');
    expect(block.startLine).toBe(1);
    expect(block.endLine).toBe(3);
    expect(block.html).toContain('<ul>');
  });

  it('preserva la salida legacy concatenando los fragmentos en orden', () => {
    const markdown = '# Uno\n\ntexto\n\n> cita';
    expect(service.render(markdown)).toBe(
      service
        .renderBlocks(markdown)
        .map((block) => block.html)
        .join('\n'),
    );
  });

  it('incluye tablas y citas con rangos de fuente correctos', () => {
    const blocks = service.renderBlocks('> cita\n> continúa\n\n| A |\n|---|\n| B |');
    expect(blocks.map(({ kind, startLine, endLine }) => ({ kind, startLine, endLine }))).toEqual([
      { kind: 'blockquote', startLine: 1, endLine: 2 },
      { kind: 'table', startLine: 4, endLine: 6 },
    ]);
  });
});
