import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  MERMAID_VENDOR_URL,
  MermaidRendererComponent,
  sanitizeMermaidSvg,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
} from './mermaid-renderer.component';

interface MermaidVendorStub {
  initialize: jasmine.Spy;
  render: jasmine.Spy;
}

describe('MermaidRendererComponent', () => {
  let renderSpy: jasmine.Spy;
  let initializeSpy: jasmine.Spy;
  let previousMermaid: PropertyDescriptor | undefined;

  beforeEach(async () => {
    previousMermaid = Object.getOwnPropertyDescriptor(globalThis, 'mermaid');
    initializeSpy = jasmine.createSpy('initialize');
    renderSpy = jasmine.createSpy('render').and.callFake(async (_id: string, source: string) => ({
      svg: `<svg data-source="${source.replace(/\s+/g, ' ')}"><g></g></svg>`,
    }));
    const vendor: MermaidVendorStub = { initialize: initializeSpy, render: renderSpy };
    Object.defineProperty(globalThis, 'mermaid', {
      configurable: true,
      writable: true,
      value: vendor,
    });
    await TestBed.configureTestingModule({
      imports: [MermaidRendererComponent],
    }).compileComponents();
  });

  afterEach(() => {
    if (previousMermaid) Object.defineProperty(globalThis, 'mermaid', previousMermaid);
    else delete (globalThis as { mermaid?: unknown }).mermaid;
  });

  async function flush(target: ComponentFixture<MermaidRendererComponent>): Promise<void> {
    await Promise.resolve();
    await target.whenStable();
    target.detectChanges();
    await Promise.resolve();
    target.detectChanges();
  }

  async function createRenderer(source: string): Promise<ComponentFixture<MermaidRendererComponent>> {
    const created = TestBed.createComponent(MermaidRendererComponent);
    created.componentRef.setInput('source', source);
    created.detectChanges();
    await flush(created);
    return created;
  }

  function query<T extends HTMLElement = HTMLElement>(
    target: ComponentFixture<MermaidRendererComponent>,
    testId: string,
  ): T | null {
    return target.nativeElement.querySelector(`[data-testid="${testId}"]`) as T | null;
  }

  it('renderiza un bloque erDiagram como SVG usando el vendor Mermaid', async () => {
    const target = await createRenderer('erDiagram\n  CLIENTE ||--o{ PEDIDO : tiene');
    const component = target.componentInstance;

    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(renderSpy.calls.mostRecent().args[1]).toContain('erDiagram');
    expect(component.renderState()).toBe('svg');
    expect(component.svg()).toContain('<svg');
    expect(component.zoom()).toBe(1);
    const viewport = query(target, 'mermaid-svg');
    expect(viewport).not.toBeNull();
    expect(viewport?.querySelector('svg')).not.toBeNull();
    expect(query(target, 'mermaid-block')?.getAttribute('data-state')).toBe('svg');
    expect(MERMAID_VENDOR_URL).toBe('/vendor/mermaid.js');
  });

  it('muestra un estado de carga accesible mientras el render está pendiente', async () => {
    let resolveRender!: (value: { svg: string }) => void;
    renderSpy.and.returnValue(
      new Promise<{ svg: string }>((resolve) => {
        resolveRender = resolve;
      }),
    );
    const target = TestBed.createComponent(MermaidRendererComponent);
    target.componentRef.setInput('source', 'erDiagram\n  A ||--o{ B : tiene');
    target.detectChanges();
    await Promise.resolve();
    target.detectChanges();

    const loading = query(target, 'mermaid-loading');
    expect(loading).not.toBeNull();
    expect(loading?.getAttribute('role')).toBe('status');
    expect(loading?.getAttribute('aria-live')).toBe('polite');
    expect(loading?.textContent).toContain('Cargando');
    expect(query(target, 'mermaid-block')?.getAttribute('data-state')).toBe('loading');

    resolveRender({ svg: '<svg data-ready="true"></svg>' });
    await flush(target);
    expect(query(target, 'mermaid-loading')).toBeNull();
    expect(target.componentInstance.renderState()).toBe('svg');
  });

  it('renderiza cualquier diagrama Mermaid cuando allowAnyDiagram está activo', async () => {
    const target = TestBed.createComponent(MermaidRendererComponent);
    target.componentRef.setInput('source', 'flowchart LR\n  A --> B');
    target.componentRef.setInput('allowAnyDiagram', true);
    target.detectChanges();
    await flush(target);

    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(renderSpy.calls.mostRecent().args[1]).toContain('flowchart LR');
    expect(target.componentInstance.renderState()).toBe('svg');
    expect(query(target, 'mermaid-svg')?.getAttribute('aria-label')).toBe('Diagrama Mermaid');
  });

  it('muestra el código fuente como fallback cuando el bloque no es erDiagram', async () => {
    const source = 'graph TD\n  A --> B';
    const target = await createRenderer(source);

    expect(target.componentInstance.renderState()).toBe('fallback');
    expect(renderSpy).not.toHaveBeenCalled();
    expect(query(target, 'mermaid-svg')).toBeNull();
    expect(query(target, 'mermaid-zoom-in')).toBeNull();
    expect(query(target, 'mermaid-fallback')?.textContent).toContain('graph TD');
    expect(query(target, 'mermaid-fallback-message')?.textContent).toContain('No se pudo renderizar el diagrama');
    expect(query(target, 'mermaid-block')?.getAttribute('data-state')).toBe('fallback');
  });

  it('muestra el código fuente como fallback si el render de un erDiagram lanza error', async () => {
    renderSpy.and.rejectWith(new Error('Sintaxis inválida'));
    const source = 'erDiagram\n  ESTO NO ES VALIDO';
    const target = await createRenderer(source);

    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(target.componentInstance.renderState()).toBe('fallback');
    expect(target.componentInstance.svg()).toBeNull();
    expect(query(target, 'mermaid-svg')).toBeNull();
    expect(query(target, 'mermaid-fallback')?.textContent).toContain('ESTO NO ES VALIDO');
  });

  it('elimina contenido SVG activo antes de enlazarlo como HTML confiable', async () => {
    const hostile =
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><foreignObject><img src="x" onerror="alert(2)" /></foreignObject><a href="javascript:alert(3)"><text onclick="alert(4)">X</text></a><g id="safe"/></svg>';
    const sanitized = sanitizeMermaidSvg(hostile);
    expect(sanitized).not.toBeNull();
    const parsed = new DOMParser().parseFromString(sanitized as string, 'image/svg+xml');
    expect(parsed.querySelector('script, foreignObject, img, a')).toBeNull();
    expect(parsed.documentElement.hasAttribute('onload')).toBeFalse();
    expect(parsed.querySelector('[onclick], [onerror], [href]')).toBeNull();
    expect(parsed.querySelector('g#safe')).not.toBeNull();
  });

  it('conserva los estilos internos de Mermaid y descarta CSS activo o externo', () => {
    const safe = sanitizeMermaidSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><style>#a .node{fill:#fff;filter:url(#shadow);}</style><g style="stroke:red"/><rect filter="url(#shadow)"/></svg>',
    );
    expect(safe).toContain('fill:#fff');
    expect(safe).toContain('url(#shadow)');
    expect(safe).toContain('stroke:red');

    const hostileImport = sanitizeMermaidSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://evil.test/x.css);</style><g/></svg>',
    );
    expect(hostileImport).not.toContain('@import');
    expect(hostileImport).not.toContain('evil.test');

    const hostileUrl = sanitizeMermaidSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><style>#a{background:url(https://evil.test/x.png);}</style><g style="background:url(https://evil.test/y)" marker-end="url(https://evil.test/z)"/></svg>',
    );
    expect(hostileUrl).not.toContain('evil.test');
  });

  it('usa fallback si Mermaid devuelve marcado que no es SVG válido', async () => {
    renderSpy.and.returnValue({ svg: '<div onclick="alert(1)">no es svg</div>' });
    const target = await createRenderer('erDiagram\n  A ||--o{ B : tiene');
    expect(target.componentInstance.renderState()).toBe('fallback');
    expect(target.componentInstance.svg()).toBeNull();
    expect(query(target, 'mermaid-fallback')).not.toBeNull();
  });

  it('trata un SVG de error de sintaxis de Mermaid como fallback al código fuente', async () => {
    renderSpy.and.returnValue({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-roledescription="error"><text>Syntax error in text</text><text>mermaid version 12.4.1</text></svg>',
    });
    const source = 'erDiagram\n  A ||--o{ B : tiene';
    const target = await createRenderer(source);

    expect(target.componentInstance.renderState()).toBe('fallback');
    expect(target.componentInstance.svg()).toBeNull();
    expect(query(target, 'mermaid-svg')).toBeNull();
    expect(query(target, 'mermaid-fallback')?.textContent).toContain('erDiagram');
  });

  it('acerca, aleja y restablece el zoom respetando los límites', async () => {
    const target = await createRenderer('erDiagram\n  A ||--o{ B : tiene');
    const component = target.componentInstance;

    (query<HTMLButtonElement>(target, 'mermaid-zoom-in') as HTMLButtonElement).click();
    target.detectChanges();
    expect(component.zoom()).toBe(1 + ZOOM_STEP);
    expect(query(target, 'mermaid-zoom-level')?.textContent).toContain('125 %');

    for (let i = 0; i < 30; i += 1) {
      (query<HTMLButtonElement>(target, 'mermaid-zoom-in') as HTMLButtonElement).click();
    }
    target.detectChanges();
    expect(component.zoom()).toBe(ZOOM_MAX);
    expect(query(target, 'mermaid-zoom-level')?.textContent).toContain('300 %');

    for (let i = 0; i < 30; i += 1) {
      (query<HTMLButtonElement>(target, 'mermaid-zoom-out') as HTMLButtonElement).click();
    }
    target.detectChanges();
    expect(component.zoom()).toBe(ZOOM_MIN);
    expect(query(target, 'mermaid-zoom-level')?.textContent).toContain('50 %');

    component.panBy(30, -15);
    (query<HTMLButtonElement>(target, 'mermaid-zoom-in') as HTMLButtonElement).click();
    (query<HTMLButtonElement>(target, 'mermaid-zoom-reset') as HTMLButtonElement).click();
    target.detectChanges();
    expect(component.zoom()).toBe(1);
    expect(component.panX()).toBe(0);
    expect(component.panY()).toBe(0);
    expect(query(target, 'mermaid-zoom-level')?.textContent).toContain('Zoom 100 %');
  });

  it('comunica el estado de zoom como texto accesible y aplica la transformación al SVG', async () => {
    const target = await createRenderer('erDiagram\n  A ||--o{ B : tiene');

    const level = query(target, 'mermaid-zoom-level');
    expect(level).not.toBeNull();
    expect(level?.getAttribute('role')).toBe('status');
    expect(level?.getAttribute('aria-live')).toBe('polite');
    expect(level?.textContent).toContain('Zoom 100 %');

    (query<HTMLButtonElement>(target, 'mermaid-zoom-in') as HTMLButtonElement).click();
    target.detectChanges();
    const canvas = query(target, 'mermaid-canvas') as HTMLElement;
    expect(canvas.style.transform).toContain('scale(1.25)');
  });

  it('permite desplazar el diagrama con el puntero (pan) y restablecerlo', async () => {
    const target = await createRenderer('erDiagram\n  A ||--o{ B : tiene');
    const viewport = query(target, 'mermaid-svg') as HTMLElement;

    viewport.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: 10, clientY: 10 }),
    );
    viewport.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, button: 0, pointerId: 1, clientX: 40, clientY: 30 }),
    );
    viewport.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1, clientX: 40, clientY: 30 }),
    );
    target.detectChanges();

    expect(target.componentInstance.panX()).toBe(30);
    expect(target.componentInstance.panY()).toBe(20);
    const canvas = query(target, 'mermaid-canvas') as HTMLElement;
    expect(canvas.style.transform).toContain('translate(30px, 20px)');

    (query<HTMLButtonElement>(target, 'mermaid-zoom-reset') as HTMLButtonElement).click();
    target.detectChanges();
    expect(target.componentInstance.panX()).toBe(0);
    expect(target.componentInstance.panY()).toBe(0);
  });

  it('permite desplazar y hacer zoom por teclado cuando el diagrama tiene foco', async () => {
    const target = await createRenderer('erDiagram\n  A ||--o{ B : tiene');
    const viewport = query(target, 'mermaid-svg') as HTMLElement;
    const component = target.componentInstance;

    const right = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    viewport.dispatchEvent(right);
    target.detectChanges();
    expect(component.panX()).toBe(20);
    expect(right.defaultPrevented).toBeTrue();

    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    target.detectChanges();
    expect(component.panY()).toBe(20);

    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: '=', bubbles: true, cancelable: true }));
    target.detectChanges();
    expect(component.zoom()).toBe(1 + ZOOM_STEP);

    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true, cancelable: true }));
    target.detectChanges();
    expect(component.zoom()).toBe(1);
    expect(component.panX()).toBe(0);
    expect(component.panY()).toBe(0);
  });

  it('expone controles por teclado con aria-label, foco visible y data-testid', async () => {
    const target = await createRenderer('erDiagram\n  A ||--o{ B : tiene');
    const buttons = Array.from(
      target.nativeElement.querySelectorAll('button[data-testid^="mermaid-zoom-"]') as NodeListOf<HTMLButtonElement>,
    );

    expect(buttons.length).toBe(3);
    for (const button of buttons) {
      expect(button.tagName.toLowerCase()).toBe('button');
      expect(button.type).toBe('button');
      expect(button.hasAttribute('disabled')).toBeFalse();
      expect((button.getAttribute('aria-label') ?? '').length).toBeGreaterThan(0);
      expect(button.getAttribute('data-testid')).toMatch(/^mermaid-zoom-(in|out|reset)$/);
      expect(button.className).toContain('focus-visible:');
    }

    const viewport = query(target, 'mermaid-svg') as HTMLElement;
    expect(viewport.getAttribute('role')).toBe('img');
    expect(viewport.getAttribute('aria-label')).toBeTruthy();
    expect(viewport.getAttribute('tabindex')).toBe('0');
    expect(query(target, 'mermaid-block')).not.toBeNull();
  });

  it('vuelve a renderizar cuando cambia source y cae a fallback si deja de ser erDiagram', async () => {
    const target = await createRenderer('erDiagram\n  PRIMERO ||--o{ X : tiene');
    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(target.componentInstance.svg()).toContain('PRIMERO');

    target.componentRef.setInput('source', 'erDiagram\n  SEGUNDO ||--o{ Y : tiene');
    target.detectChanges();
    await flush(target);
    expect(renderSpy).toHaveBeenCalledTimes(2);
    expect(renderSpy.calls.mostRecent().args[1]).toContain('SEGUNDO');
    expect(target.componentInstance.renderState()).toBe('svg');
    expect(target.componentInstance.svg()).toContain('SEGUNDO');

    target.componentRef.setInput('source', 'graph TD\n  A --> B');
    target.detectChanges();
    await flush(target);
    expect(renderSpy).toHaveBeenCalledTimes(2);
    expect(target.componentInstance.renderState()).toBe('fallback');
    expect(query(target, 'mermaid-fallback')?.textContent).toContain('graph TD');
  });
});
