import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WindowMenuComponent } from './window-menu.component';

describe('WindowMenuComponent', () => {
  let fixture: ComponentFixture<WindowMenuComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WindowMenuComponent] }).compileComponents();
    fixture = TestBed.createComponent(WindowMenuComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function render(inputs: Record<string, unknown>): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  function items(): HTMLButtonElement[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  }

  async function openWith(sessionActive: boolean, disabledReason: string | null = null): Promise<void> {
    render({ open: true, sessionActive, disabledReason });
    await Promise.resolve();
    fixture.detectChanges();
  }

  it('cerrado no renderiza nada; abierto muestra role=menu, aria-label y los cinco ítems en orden', async () => {
    expect(page.querySelector('[role="menu"]')).toBeNull();
    await openWith(true);
    const menu = page.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu).not.toBeNull();
    expect(menu.getAttribute('aria-label')).toBe('Menú de ventana');
    expect(items().map((item) => item.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Exportar buffer',
      'Copiar selección',
      'Limpiar terminal',
      'Buscar en la terminal Ctrl+F',
      'Detener sesión',
    ]);
    expect(items().map((item) => item.getAttribute('data-testid'))).toEqual([
      'window-menu-item-export',
      'window-menu-item-copy',
      'window-menu-item-clear',
      'window-menu-item-search',
      'window-menu-item-stop',
    ]);
    expect(menu.querySelector('[data-testid="agent-terminal-window-menu"]')).toBeNull();
  });

  it('sin sesión deshabilita los cinco ítems con aria-disabled, sin disabled nativo y tooltips exactos', async () => {
    await openWith(false);
    const list = items();
    expect(list.length).toBe(5);
    for (const item of list) {
      expect(item.getAttribute('aria-disabled')).toBe('true');
      expect(item.hasAttribute('disabled')).toBeFalse();
      const describedBy = item.getAttribute('aria-describedby')!;
      expect(describedBy).toBeTruthy();
      const tooltip = page.querySelector<HTMLElement>(`#${describedBy}`)!;
      expect(tooltip).not.toBeNull();
    }
    expect(page.querySelector('#window-menu-tooltip-search')?.textContent?.trim()).toBe(
      'Inicia una sesión para buscar en la salida.',
    );
    for (const action of ['export', 'copy', 'clear', 'stop']) {
      expect(page.querySelector(`#window-menu-tooltip-${action}`)?.textContent?.trim()).toBe(
        'Inicia una sesión para usar este control.',
      );
    }
  });

  it('respeta disabledReason personalizado solo en las acciones generales', async () => {
    await openWith(false, 'Motivo personalizado');
    expect(page.querySelector('#window-menu-tooltip-export')?.textContent?.trim()).toBe('Motivo personalizado');
    expect(page.querySelector('#window-menu-tooltip-stop')?.textContent?.trim()).toBe('Motivo personalizado');
    expect(page.querySelector('#window-menu-tooltip-search')?.textContent?.trim()).toBe(
      'Inicia una sesión para buscar en la salida.',
    );
  });

  it('con sesión habilita los cinco ítems con su atajo Ctrl+F visible', async () => {
    await openWith(true);
    for (const item of items()) {
      expect(item.getAttribute('aria-disabled')).toBeNull();
      expect(item.getAttribute('aria-describedby')).toBeNull();
    }
    expect(page.querySelector('#window-menu-tooltip-search')).toBeNull();
    expect(page.querySelector('[data-testid="window-menu-item-search"]')?.textContent).toContain('Ctrl+F');
  });

  it('clic en cada ítem habilitado emite su acción y en deshabilitados no emite nada', async () => {
    const outputs = {
      search: jasmine.createSpy('search'),
      export: jasmine.createSpy('export'),
      copy: jasmine.createSpy('copy'),
      clear: jasmine.createSpy('clear'),
      stop: jasmine.createSpy('stop'),
    };
    fixture.componentInstance.search.subscribe(outputs.search);
    fixture.componentInstance.export.subscribe(outputs.export);
    fixture.componentInstance.copy.subscribe(outputs.copy);
    fixture.componentInstance.clear.subscribe(outputs.clear);
    fixture.componentInstance.stop.subscribe(outputs.stop);

    await openWith(false);
    for (const item of items()) item.click();
    for (const spy of Object.values(outputs)) expect(spy).not.toHaveBeenCalled();

    await openWith(true);
    page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-export"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-copy"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-clear"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-search"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-stop"]')!.click();
    expect(outputs.export).toHaveBeenCalledTimes(1);
    expect(outputs.copy).toHaveBeenCalledTimes(1);
    expect(outputs.clear).toHaveBeenCalledTimes(1);
    expect(outputs.search).toHaveBeenCalledTimes(1);
    expect(outputs.stop).toHaveBeenCalledTimes(1);
  });

  it('al abrir enfoca el primer ítem y las flechas recorren con salto circular; Escape emite close', async () => {
    const close = jasmine.createSpy('close');
    fixture.componentInstance.close.subscribe(close);
    await openWith(true);
    const list = items();
    expect(document.activeElement).toBe(list[0]);

    list[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[1]);
    list[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[0]);
    list[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[4]);
    list[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[0]);
    list[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[4]);
    list[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[0]);

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    list[0].dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('ancla el role=menu bajo el botón con absolute top-full right-0 mt-1 z-50', async () => {
    await openWith(true);
    const menu = page.querySelector<HTMLElement>('[role="menu"]')!;
    for (const name of ['absolute', 'top-full', 'right-0', 'mt-1', 'z-50']) {
      expect(menu.classList.contains(name)).withContext(`menu.${name}`).toBeTrue();
    }
    expect(getComputedStyle(menu).position).toBe('absolute');
    expect(getComputedStyle(menu).zIndex).toBe('50');
    expect(menu.classList.contains('min-w-[15rem]')).toBeTrue();
  });

  it('Enter y Espacio activan un ítem habilitado e ignoran los deshabilitados', async () => {
    const exportSpy = jasmine.createSpy('export');
    const stopSpy = jasmine.createSpy('stop');
    fixture.componentInstance.export.subscribe(exportSpy);
    fixture.componentInstance.stop.subscribe(stopSpy);

    await openWith(false);
    const disabledStop = page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-stop"]')!;
    disabledStop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    disabledStop.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    disabledStop.click();
    expect(stopSpy).not.toHaveBeenCalled();

    await openWith(true);
    const exportItem = page.querySelector<HTMLButtonElement>('[data-testid="window-menu-item-export"]')!;
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    exportItem.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    exportItem.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect(exportSpy).toHaveBeenCalledTimes(2);
  });
});
