import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MoreCommandsMenuComponent } from './more-commands-menu.component';

describe('MoreCommandsMenuComponent', () => {
  let fixture: ComponentFixture<MoreCommandsMenuComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MoreCommandsMenuComponent] }).compileComponents();
    fixture = TestBed.createComponent(MoreCommandsMenuComponent);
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

  async function openActive(commands?: readonly string[]): Promise<void> {
    const inputs: Record<string, unknown> = { open: true, sessionActive: true };
    if (commands) inputs['commands'] = commands;
    render(inputs);
    await Promise.resolve();
    fixture.detectChanges();
  }

  it('con open=false no renderiza nada', () => {
    render({ open: false, sessionActive: true });
    expect(page.querySelector('[role="menu"]')).toBeNull();
  });

  it('con sessionActive=false no renderiza el menú aunque open sea true', () => {
    render({ open: true, sessionActive: false });
    expect(page.querySelector('[role="menu"]')).toBeNull();
    expect(items().length).toBe(0);
  });

  it('abierto con sesión muestra role=menu Más comandos y los seis comandos con su aria-label', async () => {
    await openActive();
    const menu = page.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu).not.toBeNull();
    expect(menu.getAttribute('aria-label')).toBe('Más comandos');
    const labels = ['Done', 'Go', 'aidlc --doctor', '/aidlc --status', '/aidlc --version', 'Park'];
    expect(items().map((item) => item.textContent?.trim())).toEqual(labels);
    expect(items().map((item) => item.getAttribute('aria-label'))).toEqual(
      labels.map((label) => `Enviar comando a la terminal: ${label}`),
    );
    expect(page.querySelector('[data-testid="quick-command-more"]')).toBeNull();
    expect(menu.querySelector('[data-testid="quick-command-more"]')).toBeNull();
  });

  it('clic en un ítem emite run con el texto ejecutable resuelto contra quick-commands', async () => {
    const run = jasmine.createSpy('run');
    fixture.componentInstance.run.subscribe(run);
    await openActive();
    items()[0].click();
    items()[5].click();
    items()[1].click();
    expect(run.calls.allArgs()).toEqual([['done'], ['/aidlc park'], ['go']]);
  });

  it('acepta comandos personalizados y envía tal cual una etiqueta desconocida', async () => {
    const run = jasmine.createSpy('run');
    fixture.componentInstance.run.subscribe(run);
    await openActive(['Done', 'Comando raro']);
    expect(items().map((item) => item.textContent?.trim())).toEqual(['Done', 'Comando raro']);
    items()[1].click();
    expect(run).toHaveBeenCalledOnceWith('Comando raro');
  });

  it('al abrir enfoca el primer ítem, las flechas recorren con salto circular y Escape emite close', async () => {
    const close = jasmine.createSpy('close');
    fixture.componentInstance.close.subscribe(close);
    await openActive();
    const list = items();
    expect(document.activeElement).toBe(list[0]);

    list[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[1]);
    list[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[0]);
    list[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[5]);
    list[5].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(list[0]);

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    list[0].dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('ancla el role=menu bajo el botón con absolute top-full right-0 mt-1 z-50', async () => {
    await openActive();
    const menu = page.querySelector<HTMLElement>('[role="menu"]')!;
    for (const name of ['absolute', 'top-full', 'right-0', 'mt-1', 'z-50']) {
      expect(menu.classList.contains(name)).withContext(`menu.${name}`).toBeTrue();
    }
    expect(getComputedStyle(menu).position).toBe('absolute');
    expect(getComputedStyle(menu).zIndex).toBe('50');
    expect(menu.classList.contains('min-w-[13rem]')).toBeTrue();
  });

  it('Enter y Espacio activan el ítem enfocado con el texto ejecutable', async () => {
    const run = jasmine.createSpy('run');
    fixture.componentInstance.run.subscribe(run);
    await openActive();
    const done = items()[0];
    const go = items()[1];
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    done.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    go.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect(run.calls.allArgs()).toEqual([['done'], ['go']]);
  });
});
