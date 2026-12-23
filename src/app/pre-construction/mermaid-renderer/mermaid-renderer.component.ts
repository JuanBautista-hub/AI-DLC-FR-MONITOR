import { Component, OnChanges, SimpleChanges, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { isErDiagramSource } from '../models/pre-construction.models';

/** Asset vendor servido por el servidor existente desde node_modules/mermaid. */
export const MERMAID_VENDOR_URL = '/vendor/mermaid.js';
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.25;
export const PAN_STEP = 20;

interface MermaidVendorRenderResult {
  readonly svg?: string;
  readonly bindFunctions?: (element: Element) => void;
}

interface MermaidVendor {
  initialize?: (config?: Record<string, unknown>) => void;
  render: (
    id: string,
    source: string,
  ) => Promise<MermaidVendorRenderResult | string> | MermaidVendorRenderResult | string;
}

let diagramSequence = 0;
let vendorLoadPromise: Promise<MermaidVendor | null> | null = null;
const initializedVendors = new WeakSet<object>();

function getGlobalVendor(): MermaidVendor | null {
  const candidate = (globalThis as { mermaid?: MermaidVendor }).mermaid;
  return candidate && typeof candidate.render === 'function' ? candidate : null;
}

function prepareVendor(vendor: MermaidVendor): void {
  if (initializedVendors.has(vendor)) return;
  try {
    vendor.initialize?.({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false });
  } catch {
    // La inicialización es opcional; `render` sigue disponible.
  }
  initializedVendors.add(vendor);
}

function loadVendor(): Promise<MermaidVendor | null> {
  const existing = getGlobalVendor();
  if (existing) return Promise.resolve(existing);
  if (typeof document === 'undefined') return Promise.resolve(null);
  if (!vendorLoadPromise) {
    vendorLoadPromise = new Promise<MermaidVendor | null>((resolve) => {
      const script = document.createElement('script');
      script.src = MERMAID_VENDOR_URL;
      script.async = true;
      script.onload = () => resolve(getGlobalVendor());
      script.onerror = () => {
        vendorLoadPromise = null;
        resolve(null);
      };
      document.head.append(script);
    });
  }
  return vendorLoadPromise;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

const UNSAFE_CSS = /@import|expression\s*\(|javascript:|-moz-binding|behavior\s*:/i;

/** Un `url(...)` solo es seguro si apunta a un recurso interno del propio SVG. */
function isSafeLocalUrl(token: string): boolean {
  const match = token.match(/^url\s*\(\s*(['"]?)(.*?)\1\s*\)$/i);
  if (!match) return false;
  return /^#[A-Za-z0-9_.:-]+$/.test(match[2].trim());
}

/** Conserva los estilos de Mermaid solo cuando no abren recursos ni vectores activos. */
function sanitizeCss(css: string): string | null {
  if (UNSAFE_CSS.test(css)) return null;
  const urls = css.match(/url\s*\([^)]*\)/gi) ?? [];
  return urls.every(isSafeLocalUrl) ? css : null;
}

/** Keep Mermaid output inert before Angular is allowed to bind it as trusted HTML. */
export function sanitizeMermaidSvg(markup: string): string | null {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') return null;
  try {
    const document = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const root = document.documentElement;
    if (root.localName !== 'svg' || (root.namespaceURI && root.namespaceURI !== 'http://www.w3.org/2000/svg'))
      return null;
    if (!root.namespaceURI) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (document.querySelector('parsererror')) return null;

    const blockedElements = new Set([
      'script',
      'foreignobject',
      'iframe',
      'object',
      'embed',
      'audio',
      'video',
      'image',
      'a',
    ]);
    for (const element of [root, ...Array.from(root.querySelectorAll('*'))]) {
      if (blockedElements.has(element.localName.toLowerCase())) {
        element.remove();
        continue;
      }
      if (element.localName.toLowerCase() === 'style') {
        const css = sanitizeCss(element.textContent ?? '');
        if (css === null || !css.trim()) element.remove();
        else element.textContent = css;
      }
      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.name.toLowerCase();
        const value = attribute.value.trim();
        const urlTokens = value.match(/url\s*\([^)]*\)/gi) ?? [];
        if (
          name.startsWith('on') ||
          name === 'src' ||
          name === 'href' ||
          name.endsWith(':href') ||
          (name === 'style' && (UNSAFE_CSS.test(value) || urlTokens.some((token) => !isSafeLocalUrl(token)))) ||
          (name !== 'style' && urlTokens.some((token) => !isSafeLocalUrl(token)))
        ) {
          element.removeAttribute(attribute.name);
        }
      }
    }
    return new XMLSerializer().serializeToString(root);
  } catch {
    return null;
  }
}

/**
 * Renderiza bloques Mermaid `erDiagram` como SVG con zoom/pan accesibles y
 * fallback a código fuente si el bloque no es `erDiagram` o su render falla.
 * Carga el asset vendor `/vendor/mermaid.js` de forma perezosa y asíncrona.
 */
@Component({
  selector: 'app-mermaid-renderer',
  standalone: true,
  template: `
    <div class="mermaid-renderer flex flex-col gap-2" data-testid="mermaid-block" [attr.data-state]="renderState()">
      @if (renderState() === 'loading') {
        <p
          role="status"
          aria-live="polite"
          aria-busy="true"
          data-testid="mermaid-loading"
          class="mermaid-loading text-sm text-dim"
        >
          Cargando diagrama…
        </p>
      }
      @if (renderState() === 'svg') {
        <div
          class="mermaid-toolbar flex flex-wrap items-center gap-2"
          role="toolbar"
          aria-label="Controles del diagrama"
        >
          <button
            type="button"
            class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
            data-testid="mermaid-zoom-in"
            aria-label="Acercar diagrama"
            (click)="zoomIn()"
          >
            Acercar
          </button>
          <button
            type="button"
            class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
            data-testid="mermaid-zoom-out"
            aria-label="Alejar diagrama"
            (click)="zoomOut()"
          >
            Alejar
          </button>
          <button
            type="button"
            class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
            data-testid="mermaid-zoom-reset"
            aria-label="Restablecer zoom y desplazamiento"
            (click)="resetView()"
          >
            Restablecer
          </button>
          <span
            role="status"
            aria-live="polite"
            data-testid="mermaid-zoom-level"
            class="mermaid-zoom-level text-sm text-dim"
            >Zoom {{ zoomPercent() }} %</span
          >
        </div>
        <div
          class="mermaid-viewport overflow-auto border border-border rounded-md p-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          data-testid="mermaid-svg"
          role="img"
          [attr.aria-label]="diagramLabel()"
          tabindex="0"
          (keydown)="onKeydown($event)"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)"
        >
          <div
            class="mermaid-canvas"
            data-testid="mermaid-canvas"
            [style.transform]="transform()"
            [innerHTML]="svgHtml()"
          ></div>
        </div>
      }
      @if (renderState() === 'fallback') {
        <p data-testid="mermaid-fallback-message" class="mermaid-fallback-message text-sm text-dim">
          No se pudo renderizar el diagrama; se muestra el código fuente.
        </p>
        <pre
          data-testid="mermaid-fallback"
          class="mermaid-fallback overflow-auto border border-border rounded-md p-2 m-0 text-sm"
        ><code>{{ source() }}</code></pre>
      }
    </div>
  `,
})
export class MermaidRendererComponent implements OnChanges {
  private readonly sanitizer = inject(DomSanitizer);

  readonly source = input.required<string>();
  /** La vista de diseño solo acepta `erDiagram`; la lectura Markdown admite cualquier diagrama Mermaid. */
  readonly allowAnyDiagram = input(false);
  readonly kind = computed<'erDiagram' | 'other'>(() => (isErDiagramSource(this.source()) ? 'erDiagram' : 'other'));
  readonly diagramLabel = computed(() =>
    isErDiagramSource(this.source()) ? 'Diagrama entidad-relación' : 'Diagrama Mermaid',
  );
  readonly renderState = signal<'loading' | 'svg' | 'fallback'>('loading');
  readonly svg = signal<string | null>(null);
  readonly zoom = signal(1);
  readonly panX = signal(0);
  readonly panY = signal(0);
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  readonly svgHtml = computed<SafeHtml | null>(() => {
    const markup = this.svg();
    return markup ? this.sanitizer.bypassSecurityTrustHtml(markup) : null;
  });
  readonly transform = computed(() => `translate(${this.panX()}px, ${this.panY()}px) scale(${this.zoom()})`);

  private renderToken = 0;
  private drag: { startX: number; startY: number; panX: number; panY: number } | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['source'] || changes['allowAnyDiagram']) {
      const source = this.source();
      void this.renderSource(source);
    }
  }

  /** Renderiza el bloque indicado; el estado y los controles se actualizan de forma asíncrona. */
  async renderSource(source: string): Promise<void> {
    const token = ++this.renderToken;
    this.renderState.set('loading');
    this.svg.set(null);
    this.drag = null;
    this.resetView();
    if (this.allowAnyDiagram() ? !source.trim() : !isErDiagramSource(source)) {
      if (token === this.renderToken) this.renderState.set('fallback');
      return;
    }
    try {
      const vendor = await loadVendor();
      if (!vendor) throw new Error('El vendor de Mermaid no está disponible.');
      prepareVendor(vendor);
      const id = `mermaid-diagram-${++diagramSequence}`;
      const result = await vendor.render(id, source);
      if (token !== this.renderToken) return;
      const markup = typeof result === 'string' ? result : (result?.svg ?? '');
      if (!markup) throw new Error('El render de Mermaid no devolvió un SVG.');
      if (
        /Syntax error in text/i.test(markup) ||
        /aria-roledescription\s*=\s*["']error["']/i.test(markup) ||
        /class\s*=\s*["'][^"']*\berror-icon\b/i.test(markup)
      ) {
        throw new Error('Mermaid devolvió un diagrama con error de sintaxis.');
      }
      const sanitizedMarkup = sanitizeMermaidSvg(markup);
      if (!sanitizedMarkup) throw new Error('Mermaid devolvió un SVG no válido.');
      this.svg.set(sanitizedMarkup);
      this.renderState.set('svg');
    } catch {
      if (token !== this.renderToken) return;
      this.svg.set(null);
      this.renderState.set('fallback');
    }
  }

  zoomIn(): void {
    this.zoom.update((value) => clamp(round(value + ZOOM_STEP), ZOOM_MIN, ZOOM_MAX));
  }

  zoomOut(): void {
    this.zoom.update((value) => clamp(round(value - ZOOM_STEP), ZOOM_MIN, ZOOM_MAX));
  }

  resetView(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
  }

  panBy(dx: number, dy: number): void {
    this.panX.update((value) => round(value + dx));
    this.panY.update((value) => round(value + dy));
  }

  /** Procesa una tecla para desplazar o hacer zoom; devuelve `true` si la consumió. */
  handleKey(key: string): boolean {
    switch (key) {
      case 'ArrowLeft':
        this.panBy(-PAN_STEP, 0);
        return true;
      case 'ArrowRight':
        this.panBy(PAN_STEP, 0);
        return true;
      case 'ArrowUp':
        this.panBy(0, -PAN_STEP);
        return true;
      case 'ArrowDown':
        this.panBy(0, PAN_STEP);
        return true;
      case '+':
      case '=':
        this.zoomIn();
        return true;
      case '-':
      case '_':
        this.zoomOut();
        return true;
      case '0':
        this.resetView();
        return true;
      default:
        return false;
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.handleKey(event.key)) event.preventDefault();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.drag = { startX: event.clientX, startY: event.clientY, panX: this.panX(), panY: this.panY() };
    const target = event.currentTarget as HTMLElement | null;
    try {
      target?.setPointerCapture?.(event.pointerId);
    } catch {
      // La captura de puntero no está disponible en todos los entornos.
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.drag) return;
    this.panX.set(round(this.drag.panX + event.clientX - this.drag.startX));
    this.panY.set(round(this.drag.panY + event.clientY - this.drag.startY));
  }

  protected onPointerUp(event: PointerEvent): void {
    if (!this.drag) return;
    this.drag = null;
    const target = event.currentTarget as HTMLElement | null;
    try {
      target?.releasePointerCapture?.(event.pointerId);
    } catch {
      // La captura de puntero no está disponible en todos los entornos.
    }
  }
}
