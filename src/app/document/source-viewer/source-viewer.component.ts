import { Component, computed, input, signal } from '@angular/core';
import { escapeHtml } from '../models/document-view.models';
import { sourceProfile } from '../models/source-file-type';

const MAX_LINES = 5000;
const MAX_FORMAT = 100_000;
const MAX_HIGHLIGHT = 32_000;

/** Cambia solo el espacio entre tokens; conserva números grandes, claves duplicadas y escapes. */
export function formatJsonSource(source: string): string | null {
  try {
    JSON.parse(source);
  } catch {
    return null;
  }
  if (source.length > MAX_FORMAT) return source;
  const tokens = source.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g) ?? [];
  let depth = 0;
  const indent = () => '\n' + '  '.repeat(Math.min(depth, 40));
  return tokens
    .map((token, index) => {
      const next = tokens[index + 1];
      const previous = tokens[index - 1];
      if (token === '{' || token === '[') {
        depth++;
        return token + (next === '}' || next === ']' ? '' : indent());
      }
      if (token === '}' || token === ']') {
        depth--;
        return (previous === '{' || previous === '[' ? '' : indent()) + token;
      }
      return token === ',' ? ',' + indent() : token === ':' ? ': ' : token;
    })
    .join('');
}

const COMMENTS = {
  json: '',
  slash: String.raw`\/\*[\s\S]*?\*\/|\/\/[^\n]*`,
  hash: '#[^\n]*',
  markup: '<!--[\\s\\S]*?-->',
  sql: String.raw`--[^\n]*|\/\*[\s\S]*?\*\/`,
};
const STRINGS = /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`/.source;
const KEYWORDS =
  /\b(?:as|async|await|break|case|catch|class|const|def|elif|else|enum|export|except|extends|false|False|fn|for|from|func|function|if|impl|import|in|interface|let|match|new|None|null|package|private|public|raise|return|self|static|struct|switch|throw|trait|true|True|try|type|undefined|use|var|void|while|with|yield)\b/
    .source;
const SQL =
  /\b(?:select|from|where|join|left|inner|on|as|insert|into|update|delete|group|order|by|and|or|null|values|having|limit|create|table|alter|distinct)\b/
    .source;

function highlighted(text: string, profile: ReturnType<typeof sourceProfile>): string {
  if (!profile || text.length > MAX_HIGHLIGHT) return escapeHtml(text);
  const comments = COMMENTS[profile];
  const keywords = profile === 'json' ? String.raw`\b(?:true|false|null)\b` : profile === 'sql' ? SQL : KEYWORDS;
  const marker = profile === 'markup' ? String.raw`<\/?[\w:-]+|\/?>` : profile === 'slash' ? String.raw`@[\w-]+` : '';
  const alternatives = [
    comments && `(?<comment>${comments})`,
    `(?<string>${STRINGS})`,
    `(?<keyword>${keywords})`,
    marker && `(?<marker>${marker})`,
    String.raw`(?<number>\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)`,
  ].filter(Boolean);
  let end = 0;
  const parts: string[] = [];
  for (const match of text.matchAll(new RegExp(alternatives.join('|'), profile === 'sql' ? 'gi' : 'g'))) {
    const token = Object.keys(match.groups ?? {}).find((key) => match.groups?.[key] !== undefined);
    parts.push(
      escapeHtml(text.slice(end, match.index)),
      `<span class="source-token-${token}">${escapeHtml(match[0])}</span>`,
    );
    end = match.index + match[0].length;
  }
  parts.push(escapeHtml(text.slice(end)));
  return parts.join('');
}

@Component({
  selector: 'app-source-viewer',
  standalone: true,
  host: { class: 'flex min-h-0 min-w-0 flex-1 flex-col' },
  template: `
    @if (isJson()) {
      <div class="flex flex-wrap items-center gap-2 border-b border-border px-3 py-1 text-xs">
        @if (formattedJson() === null) {
          <span role="status">JSON no válido. Se muestra el original.</span>
        } @else if (canFormat()) {
          <button type="button" class="btn" (click)="originalPath.set(showOriginal() ? null : path())">
            {{ showOriginal() ? 'Formatear JSON' : 'Ver original' }}
          </button>
        }
      </div>
    }
    <div class="min-h-0 flex-1 overflow-auto" tabindex="0" aria-label="Vista de código" data-testid="file-preview">
      <div class="mono grid grid-cols-[auto_minmax(max-content,1fr)] text-xs leading-5" [style.zoom]="zoom() / 100">
        <pre aria-hidden="true" class="m-0 select-none border-r border-border px-2 py-2 text-right text-dim">{{
          preview().numbers
        }}</pre>
        <pre class="source-code m-0 px-3 py-2" [innerHTML]="preview().html"></pre>
      </div>
    </div>
    @if (preview().truncated) {
      <p class="px-3 py-1 text-xs text-dim">Vista previa de las primeras 5.000 líneas.</p>
    }
  `,
})
export class SourceViewerComponent {
  readonly path = input.required<string>();
  readonly content = input.required<string>();
  readonly zoom = input(100);
  readonly format = input<'auto' | 'json'>('auto');
  protected readonly originalPath = signal<string | null>(null);
  protected readonly showOriginal = computed(() => this.originalPath() === this.path());
  private readonly profile = computed(() => (this.format() === 'json' ? 'json' : sourceProfile(this.path())));
  protected readonly isJson = computed(() => this.profile() === 'json');
  protected readonly canFormat = computed(() => this.content().length <= MAX_FORMAT);
  protected readonly formattedJson = computed(() =>
    !this.isJson() || !this.canFormat() ? this.content() : formatJsonSource(this.content()),
  );
  protected readonly preview = computed(() => {
    const text = this.showOriginal() ? this.content() : (this.formattedJson() ?? this.content());
    const lines = text.split(/\r\n|\n|\r/);
    const visible = lines.slice(0, MAX_LINES);
    return {
      truncated: lines.length > visible.length,
      html: highlighted(visible.join('\n') || '\u00a0', this.profile()),
      numbers: visible.map((_, index) => index + 1).join('\n'),
    };
  });
}
