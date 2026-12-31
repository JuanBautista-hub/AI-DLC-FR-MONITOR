import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { TerminalXtermAreaComponent, type TerminalDimensions } from './terminal-xterm-area.component';
import { TERMINAL_COPY } from './terminal-api.models';

interface FakeResizeObserverEntry {
  callback: ResizeObserverCallback;
  target: Element | null;
  disconnected: boolean;
}

describe('TerminalXtermAreaComponent', () => {
  let fixture: ComponentFixture<TerminalXtermAreaComponent>;
  let page: HTMLElement;
  let observers: FakeResizeObserverEntry[];
  let originalResizeObserver: typeof ResizeObserver | undefined;

  beforeEach(async () => {
    localStorage.clear();
    observers = [];
    originalResizeObserver = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    class FakeResizeObserver {
      private readonly entry: FakeResizeObserverEntry;

      constructor(callback: ResizeObserverCallback) {
        this.entry = { callback, target: null, disconnected: false };
        observers.push(this.entry);
      }

      observe(target: Element): void {
        this.entry.target = target;
      }

      unobserve(): void {}

      disconnect(): void {
        this.entry.disconnected = true;
      }
    }
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
    await TestBed.configureTestingModule({ imports: [TerminalXtermAreaComponent] }).compileComponents();
    fixture = TestBed.createComponent(TerminalXtermAreaComponent);
    page = fixture.nativeElement;
  });

  afterEach(() => {
    fixture.destroy();
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = originalResizeObserver;
    localStorage.clear();
  });

  function render(state: 'idle' | 'loading' | 'active' | 'error', extra: Record<string, unknown> = {}): void {
    fixture.componentRef.setInput('state', state);
    for (const [key, value] of Object.entries(extra)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
  }

  it('en idle muestra el mensaje de dos líneas exacto dentro de main accesible', () => {
    render('idle');
    const main = page.querySelector('main[aria-label="Salida de la terminal"]')!;
    expect(main).not.toBeNull();
    expect(main.textContent).toContain(TERMINAL_COPY.idleLine1);
    expect(main.textContent).toContain(TERMINAL_COPY.idleLine2);
    expect(page.querySelector('[role="status"]')).toBeNull();
  });

  it('en loading muestra Cargando estado de la terminal con role=status', () => {
    render('loading');
    const loading = page.querySelector('[role="status"]')!;
    expect(loading).not.toBeNull();
    expect(loading.getAttribute('aria-live')).toBe('polite');
    expect(loading.textContent).toContain(TERMINAL_COPY.loading);
  });

  it('en error muestra Sesión no disponible y el botón Reintentar emite retry', () => {
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    render('error');
    expect(page.textContent).toContain(TERMINAL_COPY.errorUnavailable);
    const button = page.querySelector<HTMLButtonElement>('[data-testid="terminal-xterm-retry"]')!;
    expect(button.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    button.click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('en active crea xterm, escribe el buffer y agent/data sin persistir salida', () => {
    const writeSpy = spyOn(Terminal.prototype, 'write').and.callThrough();
    const disposeSpy = spyOn(Terminal.prototype, 'dispose').and.callThrough();
    render('active', { buffer: 'inicial', sessionActive: true });
    const main = page.querySelector('main[aria-label="Salida de la terminal"]')!;
    expect(main.querySelector('.xterm')).not.toBeNull();
    expect(writeSpy).toHaveBeenCalledWith('inicial');

    const component = fixture.componentInstance;
    component.writeOutput(' salida');
    expect(writeSpy).toHaveBeenCalledWith(' salida');

    fixture.componentRef.setInput('buffer', 'inicial salida extra');
    fixture.detectChanges();
    expect(writeSpy).toHaveBeenCalledWith(' extra');

    expect(localStorage.length).toBe(0);
    fixture.destroy();
    expect(disposeSpy).toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
  });

  it('emite commandSubmitted solo con líneas no vacías enviadas con Enter', () => {
    render('active', { sessionActive: true });
    const component = fixture.componentInstance;
    const inputs: string[] = [];
    const submitted: string[] = [];
    component.terminalInput.subscribe((data) => inputs.push(data));
    component.commandSubmitted.subscribe((line) => submitted.push(line));

    component.handleInput('ls');
    expect(inputs).toEqual(['ls']);
    expect(submitted).toEqual([]);
    component.handleInput('\r');
    expect(submitted).toEqual(['ls']);

    component.handleInput('\r');
    component.handleInput('   ');
    component.handleInput('\r');
    expect(submitted).toEqual(['ls']);

    component.handleInput('abc');
    component.handleInput('\u007f');
    component.handleInput('\r');
    expect(submitted).toEqual(['ls', 'ab']);
  });

  it('insertar desde el historial emite la entrada sin Enter y enfoca xterm', () => {
    const focusSpy = spyOn(Terminal.prototype, 'focus').and.callThrough();
    render('active', { sessionActive: true });
    const component = fixture.componentInstance;
    const inputs: string[] = [];
    const submitted: string[] = [];
    component.terminalInput.subscribe((data) => inputs.push(data));
    component.commandSubmitted.subscribe((line) => submitted.push(line));
    component.insertCommand('echo hola');
    expect(inputs.join('')).toBe('echo hola');
    expect(submitted).toEqual([]);
    expect(focusSpy).toHaveBeenCalled();
  });

  it('vuelve a idle tras una sesión activa sin dejar sesión falsa', () => {
    render('active', { sessionActive: true });
    expect(page.querySelector('.xterm')).not.toBeNull();
    render('idle', { sessionActive: false });
    expect(page.textContent).toContain(TERMINAL_COPY.idleLine1);
    expect(page.querySelector('.xterm')).toBeNull();
  });

  it('al volver de idle a active recrea xterm y pinta la nueva salida en el contenedor visible', () => {
    const writeSpy = spyOn(Terminal.prototype, 'write').and.callThrough();
    const disposeSpy = spyOn(Terminal.prototype, 'dispose').and.callThrough();
    render('active', { buffer: 'primera salida', sessionActive: true });
    const firstMount = page.querySelector('[data-testid="terminal-xterm-screen"]');
    const firstTerminal = fixture.componentInstance['terminal'];
    expect(firstMount?.querySelector('.xterm')).not.toBeNull();
    expect(writeSpy).toHaveBeenCalledWith('primera salida');

    render('idle', { sessionActive: false });
    expect(disposeSpy).toHaveBeenCalled();
    expect(page.querySelector('.xterm')).toBeNull();
    expect(fixture.componentInstance['terminal']).toBeUndefined();

    writeSpy.calls.reset();
    render('active', { buffer: 'segunda salida', sessionActive: true });
    const secondMount = page.querySelector('[data-testid="terminal-xterm-screen"]');
    const secondTerminal = fixture.componentInstance['terminal'];
    expect(secondMount).not.toBeNull();
    expect(secondMount).not.toBe(firstMount);
    expect(secondTerminal).toBeDefined();
    expect(secondTerminal).not.toBe(firstTerminal);
    expect(secondMount?.querySelector('.xterm')).not.toBeNull();
    expect((secondMount?.querySelector('.xterm') as HTMLElement).isConnected).toBeTrue();
    expect(writeSpy).toHaveBeenCalledWith('segunda salida');

    fixture.componentInstance.writeOutput(' y nueva');
    expect(writeSpy).toHaveBeenCalledWith(' y nueva');
    expect(writeSpy.calls.mostRecent().object).toBe(secondTerminal as Terminal);
  });

  it('reajusta xterm con FitAddon al redimensionar el contenedor y emite las nuevas dimensiones', () => {
    const proposeSpy = spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 90, rows: 25 });
    const fitSpy = spyOn(FitAddon.prototype, 'fit').and.callThrough();
    const emitted: TerminalDimensions[] = [];
    fixture.componentInstance.resized.subscribe((dimensions) => emitted.push(dimensions));

    render('active', { sessionActive: true });
    expect(fitSpy).toHaveBeenCalledTimes(1);
    expect(emitted).toEqual([{ cols: 90, rows: 25 }]);
    expect(observers.length).toBe(1);
    expect(observers[0].target).toBe(page.querySelector('[data-testid="terminal-xterm-screen"]'));

    proposeSpy.and.returnValue({ cols: 64, rows: 18 });
    observers[0].callback([], {} as ResizeObserver);
    expect(fitSpy).toHaveBeenCalledTimes(2);
    expect(emitted[emitted.length - 1]).toEqual({ cols: 64, rows: 18 });
    expect(fixture.componentInstance.dimensions()).toEqual({ cols: 64, rows: 18 });

    proposeSpy.and.returnValue({ cols: 50, rows: 15 });
    window.dispatchEvent(new Event('resize'));
    expect(fitSpy).toHaveBeenCalledTimes(3);
    expect(emitted[emitted.length - 1]).toEqual({ cols: 50, rows: 15 });

    render('idle', { sessionActive: false });
    expect(observers[0].disconnected).toBeTrue();
    expect(fitSpy).toHaveBeenCalledTimes(3);
    expect(fixture.componentInstance.dimensions()).toEqual({ cols: 50, rows: 15 });
  });
});
