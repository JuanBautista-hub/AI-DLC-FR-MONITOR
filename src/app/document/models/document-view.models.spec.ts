import {
  documentFileLabel,
  documentViewStatus,
  escapeHtml,
  prettyJson,
  renderMarkdown,
  renderMarkdownBlocks,
  tableRows,
} from './document-view.models';

describe('document-view.models', () => {
  describe('escapeHtml', () => {
    it('escapa caracteres peligrosos', () => {
      expect(escapeHtml('<a href="x">&\'</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
    });
  });

  describe('renderMarkdown', () => {
    it('renderiza encabezados y párrafos', () => {
      const html = renderMarkdown('# Título\n\nTexto plano');
      expect(html).toContain('<h1 id="titulo">Título</h1>');
      expect(html).toContain('<p>Texto plano</p>');
    });

    it('genera ids estables para encabezados y deduplica repetidos', () => {
      const html = renderMarkdown('## Hola Mundo\n\n## Hola Mundo');
      expect(html).toContain('<h2 id="hola-mundo">Hola Mundo</h2>');
      expect(html).toContain('<h2 id="hola-mundo-1">Hola Mundo</h2>');
    });

    it('no genera id para un documento sin encabezados', () => {
      const html = renderMarkdown('solo texto');
      expect(html).not.toContain('<h1');
      expect(html).toContain('<p>solo texto</p>');
    });

    it('ignora encabezados dentro de bloques de código', () => {
      const html = renderMarkdown('```\n# no es encabezado\n```');
      expect(html).not.toContain('<h1');
      expect(html).toContain('<pre class="code">');
    });

    it('escapa el título del encabezado', () => {
      const html = renderMarkdown('# <b>hola</b>');
      expect(html).toContain('id="b-hola-b"');
      expect(html).toContain('&lt;b&gt;hola&lt;/b&gt;');
      expect(html).not.toContain('<b>hola</b>');
    });

    it('renderiza énfasis, código en línea y tachado', () => {
      const html = renderMarkdown('**negrita** *cursiva* `code` ~~tachado~~');
      expect(html).toContain('<strong>negrita</strong>');
      expect(html).toContain('<em>cursiva</em>');
      expect(html).toContain('<code>code</code>');
      expect(html).toContain('<del>tachado</del>');
    });

    it('solo enlaza destinos http(s) y escapa el resto', () => {
      const html = renderMarkdown('[ok](https://ejemplo.test)\n\n[malo](javascript:alert(1))');
      expect(html).toContain('<a href="https://ejemplo.test" target="_blank" rel="noopener noreferrer">ok</a>');
      expect(html).not.toContain('href="javascript');
    });

    it('renderiza bloques de código escapando su contenido', () => {
      const html = renderMarkdown('```js\nconst x = "<b>";\n```');
      expect(html).toContain('<pre class="code"><code>');
      expect(html).toContain('&lt;b&gt;');
      expect(html).not.toContain('<b>');
    });

    it('renderiza listas desordenadas y ordenadas', () => {
      const unordered = renderMarkdown('- uno\n- dos');
      expect(unordered).toContain('<ul><li>uno</li><li>dos</li></ul>');

      const ordered = renderMarkdown('1. primero\n2. segundo');
      expect(ordered).toContain('<ol><li>primero</li><li>segundo</li></ol>');
    });

    it('renderiza listas de tareas', () => {
      const html = renderMarkdown('- [x] hecho\n- [ ] pendiente');
      expect(html).toContain('☑');
      expect(html).toContain('☐');
      expect(html).toContain('class="task"');
    });

    it('renderiza tablas Markdown', () => {
      const html = renderMarkdown('| name | value |\n| --- | --- |\n| a | 1 |');
      expect(html).toContain('<th>name</th>');
      expect(html).toContain('<td>a</td>');
    });

    it('renderiza citas y separadores', () => {
      const quote = renderMarkdown('> cita');
      expect(quote).toContain('<blockquote><p>cita</p></blockquote>');

      const rule = renderMarkdown('---');
      expect(rule).toContain('<hr>');
    });

    it('escapa el HTML crudo del documento', () => {
      const html = renderMarkdown('<script>alert(1)</script>');
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;');
    });

    it('devuelve vacío para contenido vacío', () => {
      expect(renderMarkdown('')).toBe('');
    });

    it('expone bloques mermaid al solicitarlos y conserva el código como fallback por defecto', () => {
      const text = [
        '# Guía',
        '',
        '```mermaid',
        'flowchart LR',
        '  A[Autocobro] -->|Datos| T[TicketVenta]',
        '```',
        '',
        '```ts',
        'const x = 1;',
        '```',
      ].join('\n');

      const blocks = renderMarkdownBlocks(text, false, true);
      expect(blocks.map((block) => block.kind)).toEqual(['heading', 'mermaid', 'code']);
      expect(blocks[1].html).toBe('');
      expect(blocks[1].source).toBe('flowchart LR\n  A[Autocobro] -->|Datos| T[TicketVenta]');
      expect(renderMarkdown(text)).toContain('<pre class="code"><code>flowchart LR');
    });
  });

  describe('estado y utilidades', () => {
    it('deriva vacío cuando no hay contenido', () => {
      expect(documentViewStatus('   ')).toBe('empty');
      expect(documentViewStatus('# algo')).toBe('success');
    });

    it('formatea JSON válido y respeta el inválido', () => {
      expect(prettyJson('{"a":1}')).toBe('{\n  "a": 1\n}');
      expect(prettyJson('no-json')).toBe('no-json');
    });

    it('separa tablas TSV y CSV', () => {
      expect(tableRows('a\tb\n1\t2')).toEqual([
        ['a', 'b'],
        ['1', '2'],
      ]);
      expect(tableRows('a,b\n1,2', ',')).toEqual([
        ['a', 'b'],
        ['1', '2'],
      ]);
    });

    it('obtiene el nombre del archivo', () => {
      expect(documentFileLabel('aidlc/spaces/x/spec.md')).toBe('spec.md');
    });
  });
});
