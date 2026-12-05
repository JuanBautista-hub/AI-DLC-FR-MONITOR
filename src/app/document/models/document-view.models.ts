/**
 * Render seguro de documentos (US2.2, NFR4.3, NFR4.4). Todo el texto se escapa
 * antes de insertar etiquetas, así que el HTML del documento nunca se ejecuta:
 * solo se emite el subconjunto de Markdown que el visor entiende.
 */
import type { ViewStatus } from '../../intents/models/intent-view.models';

/** Escapa los caracteres peligrosos para insertar texto como HTML. */
export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inline(text: string): string {
  const codes: string[] = [];
  let out = escapeHtml(text).replace(/`([^`]+)`/g, (_, code: string) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>');
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  return out.replace(/\u0000(\d+)\u0000/g, (_, index: string) => `<code>${codes[Number(index)]}</code>`);
}

const RE_FENCE = /^\s*```(\S*)/;
const RE_HEAD = /^(#{1,6})\s+(.*)$/;
const RE_LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const RE_HR = /^\s*([-*_])\1\1+\s*$/;
const RE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function startsBlock(line: string, next?: string): boolean {
  return (
    RE_FENCE.test(line) ||
    RE_HEAD.test(line) ||
    RE_LIST.test(line) ||
    RE_HR.test(line) ||
    /^\s*>/.test(line) ||
    (line.includes('|') && next !== undefined && RE_SEP.test(next))
  );
}

/**
 * Convierte Markdown a HTML seguro. El HTML bruto del documento se escapa y se
 * muestra como texto; nunca se interpreta como etiquetas ni scripts.
 */
export function renderMarkdown(text: string): string {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (/^\s*$/.test(line)) {
      index += 1;
      continue;
    }

    const fence = line.match(RE_FENCE);
    if (fence) {
      const buffer: string[] = [];
      index += 1;
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        buffer.push(lines[index]);
        index += 1;
      }
      index += 1;
      out.push(`<pre class="code"><code>${escapeHtml(buffer.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = line.match(RE_HEAD);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (RE_HR.test(line)) {
      out.push('<hr>');
      index += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const buffer: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        buffer.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      out.push(`<blockquote>${renderMarkdown(buffer.join('\n'))}</blockquote>`);
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && RE_SEP.test(lines[index + 1])) {
      const head = cells(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].includes('|') && !/^\s*$/.test(lines[index])) {
        rows.push(cells(lines[index]));
        index += 1;
      }
      const headHtml = head.map((cell) => `<th>${inline(cell)}</th>`).join('');
      const bodyHtml = rows
        .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`)
        .join('');
      out.push(`<table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`);
      continue;
    }

    if (RE_LIST.test(line)) {
      const items: Array<{ indent: number; tag: 'ul' | 'ol'; text: string }> = [];
      while (index < lines.length) {
        const match = lines[index].match(RE_LIST);
        if (match) {
          items.push({
            indent: match[1].length,
            tag: /\d/.test(match[2]) ? 'ol' : 'ul',
            text: match[3],
          });
          index += 1;
        } else if (/^\s{2,}\S/.test(lines[index]) && items.length > 0 && !startsBlock(lines[index])) {
          items[items.length - 1].text += ` ${lines[index].trim()}`;
          index += 1;
        } else {
          break;
        }
      }
      out.push(renderList(items));
      continue;
    }

    const paragraph: string[] = [];
    while (
      index < lines.length &&
      !/^\s*$/.test(lines[index]) &&
      (paragraph.length === 0 || !startsBlock(lines[index], lines[index + 1]))
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    out.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }

  return out.join('\n');
}

function renderList(items: ReadonlyArray<{ indent: number; tag: 'ul' | 'ol'; text: string }>): string {
  const stack: Array<{ indent: number; tag: 'ul' | 'ol' }> = [];
  let html = '';
  for (const item of items) {
    while (stack.length > 0 && item.indent < stack[stack.length - 1].indent) {
      html += `</li></${(stack.pop() as { tag: string }).tag}>`;
    }
    const top = stack[stack.length - 1];
    const task = item.text.match(/^\[([ xX])\]\s+(.*)$/);
    const body = task ? `<span>${task[1] === ' ' ? '☐' : '☑'}</span> ${inline(task[2])}` : inline(item.text);
    const cssClass = task ? ' class="task"' : '';
    if (!top || item.indent > top.indent) {
      html += `<${item.tag}><li${cssClass}>${body}`;
      stack.push({ indent: item.indent, tag: item.tag });
    } else {
      html += `</li><li${cssClass}>${body}`;
    }
  }
  while (stack.length > 0) {
    html += `</li></${(stack.pop() as { tag: string }).tag}>`;
  }
  return html;
}

/** Estado de la vista de documento: vacío (sin contenido) o éxito. */
export function documentViewStatus(content: string): ViewStatus {
  return content.trim().length === 0 ? 'empty' : 'success';
}

/** Pretty-print tolerante de JSON (si no es JSON válido, devuelve el texto tal cual). */
export function prettyJson(content: string): string {
  try {
    return JSON.stringify(JSON.parse(content), null, 2);
  } catch {
    return content;
  }
}

/** Filas de una tabla TSV/CSV (`separator` por defecto: tabulador). */
export function tableRows(content: string, separator = '\t'): string[][] {
  return String(content || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => line.length > 0)
    .slice(0, 501)
    .map((line) => line.split(separator));
}

/** Nombre de archivo visible de un documento. */
export function documentFileLabel(path: string): string {
  const parts = String(path || '').split('/');
  return parts[parts.length - 1] || path;
}
