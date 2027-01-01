import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TerminalSearchBarComponent } from './terminal-search-bar.component';

describe('TerminalSearchBarComponent', () => {
  let fixture: ComponentFixture<TerminalSearchBarComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TerminalSearchBarComponent] }).compileComponents();
    fixture = TestBed.createComponent(TerminalSearchBarComponent);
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

  it('cerrada no renderiza nada; abierta expone role=search, etiqueta visible y controles accesibles', () => {
    expect(page.querySelector('[role="search"]')).toBeNull();
    render({ open: true });
    const search = page.querySelector('[role="search"]')!;
    expect(search).not.toBeNull();
    const label = page.querySelector<HTMLLabelElement>('label[for="terminal-search-input"]')!;
    expect(label).not.toBeNull();
    expect(label.textContent?.trim()).toBe('Buscar');
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    expect(input).not.toBeNull();
    expect(input.getAttribute('aria-label')).toBe('Buscar en la salida de la terminal');
    expect(input.getAttribute('placeholder')).toBe('Buscar en la salida...');
    const previous = page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-previous"]')!;
    const next = page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-next"]')!;
    const close = page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-close"]')!;
    expect(previous.textContent?.trim()).toBe('Anterior');
    expect(previous.getAttribute('aria-label')).toBe('Coincidencia anterior');
    expect(next.textContent?.trim()).toBe('Siguiente');
    expect(next.getAttribute('aria-label')).toBe('Coincidencia siguiente');
    expect(close.getAttribute('aria-label')).toBe('Cerrar búsqueda');
    expect(close.querySelector('.fa-xmark')).not.toBeNull();
    expect(search.textContent).not.toContain('Exportar buffer');
  });

  it('mantiene montada la región viva del contador y actualiza 1 de 3, 0 resultados y vacío al cambiar', () => {
    render({ open: true, query: '', resultCount: 0, currentIndex: null });
    const counter = page.querySelector<HTMLElement>('[data-testid="terminal-search-counter"]')!;
    expect(counter).not.toBeNull();
    expect(counter.textContent?.trim()).toBe('');
    expect(counter.getAttribute('aria-live')).toBe('polite');

    render({ query: 'foo', resultCount: 3, currentIndex: 1 });
    expect(page.querySelector('[data-testid="terminal-search-counter"]')).toBe(counter);
    expect(counter.textContent?.trim()).toBe('1 de 3');

    render({ resultCount: 0, currentIndex: null });
    expect(page.querySelector('[data-testid="terminal-search-counter"]')).toBe(counter);
    expect(counter.textContent?.trim()).toBe('0 resultados');

    render({ query: '', resultCount: 0, currentIndex: null });
    expect(page.querySelector('[data-testid="terminal-search-counter"]')).toBe(counter);
    expect(counter.textContent?.trim()).toBe('');
  });

  it('mantiene montado el error en role=status con aria-live=polite, con precedencia sobre el contador', () => {
    render({ open: true, query: '', resultCount: 0, currentIndex: null });
    const error = page.querySelector<HTMLElement>('[data-testid="terminal-search-error"]')!;
    const counter = page.querySelector<HTMLElement>('[data-testid="terminal-search-counter"]')!;
    expect(error).not.toBeNull();
    expect(counter).not.toBeNull();
    expect(error.getAttribute('role')).toBe('status');
    expect(error.getAttribute('aria-live')).toBe('polite');
    expect(error.textContent?.trim()).toBe('');

    render({
      query: 'foo',
      resultCount: 0,
      currentIndex: null,
      errorMessage: 'No se pudo inicializar la búsqueda en la terminal.',
    });
    expect(page.querySelector('[data-testid="terminal-search-error"]')).toBe(error);
    expect(error.textContent?.trim()).toBe('No se pudo inicializar la búsqueda en la terminal.');
    expect(page.querySelector('[data-testid="terminal-search-counter"]')).toBe(counter);
    expect(counter.textContent?.trim()).toBe('');
    expect(page.textContent).not.toContain('0 resultados');
  });

  it('escribir en el campo emite search con el valor actual', () => {
    const search = jasmine.createSpy('search');
    fixture.componentInstance.search.subscribe(search);
    render({ open: true });
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    input.value = 'src/app';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(search).toHaveBeenCalledOnceWith('src/app');
  });

  it('Anterior, Siguiente, Enter y Shift+Enter emiten next y previous', () => {
    const next = jasmine.createSpy('next');
    const previous = jasmine.createSpy('previous');
    fixture.componentInstance.next.subscribe(next);
    fixture.componentInstance.previous.subscribe(previous);
    render({ open: true, query: 'foo' });
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-next"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-previous"]')!.click();
    expect(next).toHaveBeenCalledTimes(1);
    expect(previous).toHaveBeenCalledTimes(1);

    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(next).toHaveBeenCalledTimes(2);

    const shiftEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(shiftEnter);
    expect(shiftEnter.defaultPrevented).toBe(true);
    expect(previous).toHaveBeenCalledTimes(2);
  });

  it('Escape emite close sin propagarse y el botón de cierre también emite close', () => {
    const close = jasmine.createSpy('close');
    fixture.componentInstance.close.subscribe(close);
    const parentListener = jasmine.createSpy('parentKeydown');
    page.addEventListener('keydown', parentListener);
    try {
      render({ open: true, query: 'foo' });
      const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(close).toHaveBeenCalledTimes(1);
      expect(parentListener).not.toHaveBeenCalled();
      page.querySelector<HTMLButtonElement>('[data-testid="terminal-search-close"]')!.click();
      expect(close).toHaveBeenCalledTimes(2);
    } finally {
      page.removeEventListener('keydown', parentListener);
    }
  });

  it('al abrir enfoca el campo de búsqueda y al reabrir vuelve a enfocarlo', async () => {
    render({ open: true });
    await Promise.resolve();
    fixture.detectChanges();
    const input = page.querySelector<HTMLInputElement>('#terminal-search-input')!;
    expect(document.activeElement).toBe(input);

    render({ open: false });
    render({ open: true });
    await Promise.resolve();
    fixture.detectChanges();
    expect(document.activeElement).toBe(page.querySelector('#terminal-search-input'));
  });
});
