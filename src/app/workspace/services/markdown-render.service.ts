import { Injectable } from '@angular/core';

import { renderMarkdownBlocks, type RenderedMarkdownBlock } from '../../document/models/document-view.models';

/**
 * Render Markdown seguro para el workspace (US2.1, US5.2). Reutiliza el
 * renderer escapado del proyecto y cachea el HTML por contenido, de modo que
 * conmutar Previa/Raw no vuelve a renderizar el mismo texto.
 */
@Injectable({ providedIn: 'root' })
export class MarkdownRenderService {
  private readonly cache = new Map<string, RenderedMarkdownBlock[]>();
  private readonly maxEntries = 8;

  render(markdown: string): string {
    return this.renderBlocks(markdown)
      .map((block) => block.html)
      .join('\n');
  }

  renderBlocks(markdown: string): RenderedMarkdownBlock[] {
    const key = String(markdown ?? '');
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached;
    const blocks = renderMarkdownBlocks(key);
    if (this.cache.size >= this.maxEntries) this.cache.clear();
    this.cache.set(key, blocks);
    return blocks;
  }
}
