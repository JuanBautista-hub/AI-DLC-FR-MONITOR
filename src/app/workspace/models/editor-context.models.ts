export const TEMPLATE_NAMES = ['Interpretations', 'Deviations', 'Tradeoffs', 'Open questions'] as const;
export type TemplateName = (typeof TEMPLATE_NAMES)[number];

const PROMPTS: Record<TemplateName, string> = {
  Interpretations: 'Describe la interpretación y su fundamento.',
  Deviations: 'Describe qué cambió y por qué.',
  Tradeoffs: 'Describe la decisión, su beneficio y su costo.',
  'Open questions': 'Anota la pregunta pendiente.',
};

export function editorOffset(source: string, draft: string, line: number): number | null {
  if (source !== draft || !Number.isInteger(line) || line < 1) return null;
  const lines = draft.split(/\r\n|\r|\n/);
  if (line > lines.length) return null;
  return lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0);
}

export function insertTemplate(draft: string, cursor: number, name: TemplateName): { content: string; caret: number } {
  // El textarea cuenta los CRLF como un carácter; el borrador conserva sus bytes originales.
  let index = cursor;
  for (const match of draft.matchAll(/\r\n/g)) {
    if (match.index >= index) break;
    index++;
  }
  const newline = draft.match(/\r\n|\r|\n/)?.[0] ?? '\n';
  const template = `\n\n## ${name}\n\n- ${PROMPTS[name]}\n\n`;
  return {
    content: draft.slice(0, index) + template.replace(/\n/g, newline) + draft.slice(index),
    caret: cursor + template.length,
  };
}
