import { renderMarkdown } from './document-view.models';
import { resolveMarkdownReference } from './markdown-file-reference';

describe('Citas de archivos en Markdown', () => {
  it('enlaza rutas de una revisión y conserva la sección citada', () => {
    const citation = 'aidlc/spaces/default/intents/demo/intent-statement.md';
    const html = renderMarkdown(`| Location |\n| --- |\n| ${citation} > Success Metrics, viñeta 3 |`, true);
    const href = `${citation}#success-metrics`;
    expect(html).toContain(`#archivo:${encodeURIComponent(href)}`);
    expect(html).toContain('viñeta 3');
    expect(
      resolveMarkdownReference('spaces/default/intents/demo/reviews/review.md', href, { documentOnly: true }),
    ).toEqual({ path: citation.slice('aidlc/'.length), anchor: 'success-metrics' });
  });

  it('admite rutas absolutas del proyecto sin aceptar rutas de otros proyectos', () => {
    const root = 'C:\\Mis documentos\\proyecto';
    const current = 'aidlc/spaces/review.md';
    const target = `${root}\\aidlc\\spaces\\plan.md`;
    expect(renderMarkdown(`Consultar \`${target}\``, true)).toContain('#archivo:');
    expect(resolveMarkdownReference(current, target, { projectRoot: root })).toEqual({
      path: 'aidlc/spaces/plan.md',
      anchor: '',
    });
    expect(resolveMarkdownReference(current, 'C:\\otro\\plan.md', { projectRoot: root })).toBeNull();
  });
});
