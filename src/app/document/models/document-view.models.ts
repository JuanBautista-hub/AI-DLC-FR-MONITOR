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

/** Convierte un título en un id/ slug estable (minúsculas, sin acentos, guiones). */
export function slugifyHeading(text: string): string {
  const base = String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base.length > 0 ? base : 'seccion';
}

function inline(text: string, localLinks = false): string {
  const codes: string[] = [];
  const links: string[] = [];
  if (localLinks) {
    const reserve = (href: string, labelHtml: string) => {
      links.push(`<a href="#archivo:${encodeURIComponent(href)}">${labelHtml}</a>`);
      return `\u0001${links.length - 1}\u0001`;
    };
    // Reservar los enlaces antes del formato para que sus destinos nunca se interpreten como HTML.
    text = text.replace(
      /`[^`]+`|(?<!!)\[([^\]\n]+)\]\((?:<([^>\n]+)>|([^\s)]+))\)/g,
      (match, label: string | undefined, angled: string | undefined, direct: string | undefined) => {
        const href = angled ?? direct;
        if (match.startsWith('`')) {
          const path = match.slice(1, -1);
          return /^(?:(?:[A-Za-z]:[\\/])?[^<>:"|?*\r\n]+[\\/])[^<>:"|?*\r\n]+\.[a-z0-9]{1,10}$/i.test(path)
            ? reserve(path, `<code>${escapeHtml(path)}</code>`)
            : match;
        }
        if (!href || !label || /^(?:[a-z][\w+.-]*:|[\\/]{2})/i.test(href)) return match;
        try {
          return reserve(href, inline(label));
        } catch {
          return match;
        }
      },
    );
    text = text.replace(
      /(^|[\s(])((?:aidlc|spaces)[\\/](?:[\w.@%+-]+[\\/])*[\w.@%+-]+\.[a-z0-9]{1,10})(?:\s+>\s+([^,;|"()]+))?/gi,
      (_, lead: string, path: string, section?: string) => {
        const heading = section?.trim();
        const href = heading ? `${path}#${slugifyHeading(heading)}` : path;
        return lead + reserve(href, escapeHtml(heading ? `${path} > ${heading}` : path));
      },
    );
  }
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
  return out
    .replace(/\u0000(\d+)\u0000/g, (_, index: string) => `<code>${codes[Number(index)]}</code>`)
    .replace(/\u0001(\d+)\u0001/g, (match, index: string) => links[Number(index)] ?? match);
}

const RE_FENCE = /^\s*```\s*([^\s`]*)/;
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

export type RenderedMarkdownBlockKind =
  'code' | 'mermaid' | 'heading' | 'thematic-break' | 'blockquote' | 'table' | 'list' | 'paragraph';

/** Fragmento de HTML generado por el renderer y su rango de líneas de origen. */
export interface RenderedMarkdownBlock {
  html: string;
  startLine: number;
  endLine: number;
  kind: RenderedMarkdownBlockKind;
  /** Código fuente del bloque cuando `kind` es `mermaid`. */
  source?: string;
}

/**
 * Convierte Markdown a fragmentos HTML seguros y conserva los rangos de líneas
 * durante el mismo recorrido que genera el HTML. El contenido del documento
 * nunca aporta los wrappers ni su metadata.
 */
export function renderMarkdownBlocks(text: string, localLinks = false, mermaid = false): RenderedMarkdownBlock[] {
  const lines = String(text || '')
    .replace(/\r\n/g, '\n')
    .split('\n');
  const out: RenderedMarkdownBlock[] = [];
  const headingIds = new Map<string, number>();
  let index = 0;
  const format = (value: string) => inline(value, localLinks);
  const emit = (html: string, kind: RenderedMarkdownBlockKind, startIndex: number, source?: string): void => {
    const endExclusive = Math.min(lines.length, index);
    const block: RenderedMarkdownBlock = {
      html,
      kind,
      startLine: startIndex + 1,
      endLine: Math.max(startIndex + 1, endExclusive),
    };
    if (source !== undefined) block.source = source;
    out.push(block);
  };

  while (index < lines.length) {
    const blockStart = index;
    const line = lines[index];
    if (/^\s*$/.test(line)) {
      index += 1;
      continue;
    }

    const fence = line.match(RE_FENCE);
    if (fence) {
      const language = (fence[1] || '').toLowerCase();
      const buffer: string[] = [];
      index += 1;
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        buffer.push(lines[index]);
        index += 1;
      }
      index += 1;
      const source = buffer.join('\n');
      if (mermaid && language === 'mermaid' && source.trim()) {
        emit('', 'mermaid', blockStart, source.trim());
      } else {
        emit(`<pre class="code"><code>${escapeHtml(source)}</code></pre>`, 'code', blockStart);
      }
      continue;
    }

    const heading = line.match(RE_HEAD);
    if (heading) {
      const level = heading[1].length;
      const slug = slugifyHeading(heading[2]);
      const seen = headingIds.get(slug) ?? 0;
      headingIds.set(slug, seen + 1);
      const id = seen === 0 ? slug : `${slug}-${seen}`;
      emit(`<h${level} id="${id}">${format(heading[2])}</h${level}>`, 'heading', blockStart);
      index += 1;
      continue;
    }

    if (RE_HR.test(line)) {
      emit('<hr>', 'thematic-break', blockStart);
      index += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const buffer: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        buffer.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      emit(`<blockquote>${renderMarkdown(buffer.join('\n'), localLinks)}</blockquote>`, 'blockquote', blockStart);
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
      const headHtml = head.map((cell) => `<th>${format(cell)}</th>`).join('');
      const bodyHtml = rows.map((row) => `<tr>${row.map((cell) => `<td>${format(cell)}</td>`).join('')}</tr>`).join('');
      emit(`<table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`, 'table', blockStart);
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
      emit(renderList(items, format), 'list', blockStart);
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
    emit(`<p>${format(paragraph.join(' '))}</p>`, 'paragraph', blockStart);
  }

  return out;
}

/** Convierte Markdown a HTML seguro, preservando la salida legacy del visor. */
export function renderMarkdown(text: string, localLinks = false): string {
  return renderMarkdownBlocks(text, localLinks)
    .map((block) => block.html)
    .join('\n');
}

function renderList(
  items: ReadonlyArray<{ indent: number; tag: 'ul' | 'ol'; text: string }>,
  format: (text: string) => string,
): string {
  const stack: Array<{ indent: number; tag: 'ul' | 'ol' }> = [];
  let html = '';
  for (const item of items) {
    while (stack.length > 0 && item.indent < stack[stack.length - 1].indent) {
      html += `</li></${(stack.pop() as { tag: string }).tag}>`;
    }
    const top = stack[stack.length - 1];
    const task = item.text.match(/^\[([ xX])\]\s+(.*)$/);
    const body = task ? `<span>${task[1] === ' ' ? '☐' : '☑'}</span> ${format(task[2])}` : format(item.text);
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
