import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FitAddon } from '@xterm/addon-fit';
import { SearchAddon } from '@xterm/addon-search';
import { Terminal } from '@xterm/xterm';
import {
  TerminalXtermAreaComponent,
  type TerminalActionResult,
  type TerminalDimensions,
  type TerminalSearchState,
} from './terminal-xterm-area.component';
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

  it('refit() reajusta xterm con FitAddon y emite resized solo cuando cambian las dimensiones', () => {
    const proposeSpy = spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 90, rows: 25 });
    const fitSpy = spyOn(FitAddon.prototype, 'fit').and.callThrough();
    const emitted: TerminalDimensions[] = [];
    fixture.componentInstance.resized.subscribe((dimensions) => emitted.push(dimensions));

    render('active', { sessionActive: true });
    expect(fitSpy).toHaveBeenCalledTimes(1);
    expect(emitted).toEqual([{ cols: 90, rows: 25 }]);
    emitted.length = 0;

    fixture.componentInstance.refit();
    expect(fitSpy).toHaveBeenCalledTimes(2);
    expect(emitted).toEqual([]);

    proposeSpy.and.returnValue({ cols: 70, rows: 20 });
    fixture.componentInstance.refit();
    expect(fitSpy).toHaveBeenCalledTimes(3);
    expect(emitted).toEqual([{ cols: 70, rows: 20 }]);
    expect(fixture.componentInstance.dimensions()).toEqual({ cols: 70, rows: 20 });
  });

  function flushTerminal(): Promise<void> {
    const terminal = (fixture.componentInstance as unknown as { terminal?: Terminal }).terminal;
    if (!terminal) return Promise.resolve();
    return new Promise((resolve) => {
      terminal.write('', () => resolve());
    });
  }

  function searchStates(): TerminalSearchState[] {
    const states: TerminalSearchState[] = [];
    fixture.componentInstance.searchStateChange.subscribe((state) => states.push(state));
    return states;
  }

  function actionResults(): TerminalActionResult[] {
    const results: TerminalActionResult[] = [];
    fixture.componentInstance.actionResult.subscribe((result) => results.push(result));
    return results;
  }

  it('busca de forma literal y sin distinguir mayúsculas con contador 1-based del addon', async () => {
    const findNextSpy = spyOn(SearchAddon.prototype, 'findNext').and.callThrough();
    const states = searchStates();
    render('active', { sessionActive: true, buffer: 'Hola Foo foo FOO\r\n' });
    await flushTerminal();
    fixture.componentInstance.applySearch('foo');
    expect(findNextSpy).toHaveBeenCalled();
    const term = findNextSpy.calls.mostRecent().args[0];
    const options = findNextSpy.calls.mostRecent().args[1] as Record<string, unknown>;
    expect(term).toBe('foo');
    expect(options['caseSensitive']).toBe(false);
    expect(options['regex']).toBe(false);
    expect(options['wholeWord']).toBe(false);
    expect(options['decorations']).toBeDefined();
    expect(states.length).toBeGreaterThan(0);
    expect(states[states.length - 1]).toEqual({ resultCount: 3, currentIndex: 1, errorMessage: null });
  });

  it('nextMatch y previousMatch avanzan y retroceden con salto circular', async () => {
    const states = searchStates();
    render('active', { sessionActive: true, buffer: 'foo uno foo\r\n' });
    await flushTerminal();
    fixture.componentInstance.applySearch('foo');
    expect(states[states.length - 1]).toEqual({ resultCount: 2, currentIndex: 1, errorMessage: null });
    fixture.componentInstance.nextMatch();
    expect(states[states.length - 1]).toEqual({ resultCount: 2, currentIndex: 2, errorMessage: null });
    fixture.componentInstance.nextMatch();
    expect(states[states.length - 1]).toEqual({ resultCount: 2, currentIndex: 1, errorMessage: null });
    fixture.componentInstance.previousMatch();
    expect(states[states.length - 1]).toEqual({ resultCount: 2, currentIndex: 2, errorMessage: null });
    fixture.componentInstance.previousMatch();
    expect(states[states.length - 1]).toEqual({ resultCount: 2, currentIndex: 1, errorMessage: null });
  });

  it('sin coincidencias devuelve 0 resultados y sin error; término vacío limpia resaltado y contador', async () => {
    const states = searchStates();
    render('active', { sessionActive: true, buffer: 'salida sin coincidencias\r\n' });
    await flushTerminal();
    fixture.componentInstance.applySearch('zzz');
    expect(states[states.length - 1]).toEqual({ resultCount: 0, currentIndex: null, errorMessage: null });

    const clearSpy = spyOn(SearchAddon.prototype, 'clearDecorations');
    fixture.componentInstance.applySearch('');
    expect(clearSpy).toHaveBeenCalled();
    expect(states[states.length - 1]).toEqual({ resultCount: 0, currentIndex: null, errorMessage: null });
  });

  it('si el addon falla al buscar emite el error exacto sin romper la terminal', async () => {
    const states = searchStates();
    render('active', { sessionActive: true, buffer: 'foo\r\n' });
    await flushTerminal();
    spyOn(SearchAddon.prototype, 'findNext').and.throwError('boom');
    fixture.componentInstance.applySearch('foo');
    expect(states[states.length - 1]).toEqual({
      resultCount: 0,
      currentIndex: null,
      errorMessage: 'No se pudo inicializar la búsqueda en la terminal.',
    });
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
  });

  it('si el addon no puede inicializarse emite el error exacto de búsqueda', async () => {
    spyOn(SearchAddon.prototype, 'activate').and.throwError('no init');
    const states = searchStates();
    render('active', { sessionActive: true, buffer: 'foo\r\n' });
    await flushTerminal();
    fixture.componentInstance.applySearch('foo');
    expect(states[states.length - 1]).toEqual({
      resultCount: 0,
      currentIndex: null,
      errorMessage: 'No se pudo inicializar la búsqueda en la terminal.',
    });
  });

  it('closeSearch limpia decoraciones y estado y enfoca xterm; al pasar a estado no activo también limpia', async () => {
    const focusSpy = spyOn(Terminal.prototype, 'focus').and.callThrough();
    const clearSpy = spyOn(SearchAddon.prototype, 'clearDecorations');
    const states = searchStates();
    render('active', { sessionActive: true, buffer: 'foo foo\r\n' });
    await flushTerminal();
    fixture.componentInstance.applySearch('foo');
    fixture.componentInstance.closeSearch();
    expect(clearSpy).toHaveBeenCalled();
    expect(states[states.length - 1]).toEqual({ resultCount: 0, currentIndex: null, errorMessage: null });
    expect(focusSpy).toHaveBeenCalled();

    fixture.componentInstance.applySearch('foo');
    render('idle', { sessionActive: false });
    fixture.detectChanges();
    expect(states[states.length - 1]).toEqual({ resultCount: 0, currentIndex: null, errorMessage: null });
  });

  it('superpone controles enfocables solo para rutas confinadas en orden y emite pathOpen con clic o teclado', async () => {
    const opened: string[] = [];
    fixture.componentInstance.pathOpen.subscribe((path) => opened.push(path));
    const root = 'C:\\Proyectos\\Alfa';
    render('active', {
      sessionActive: true,
      projectRoot: root,
      buffer: 'Abre src/app/a.ts y src/app/b.ts para revisar\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    const links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.length).toBe(2);
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual(['src/app/a.ts', 'src/app/b.ts']);
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['src/app/a.ts', 'src/app/b.ts']);
    expect(links[0].textContent).toContain('src/app/a.ts');
    expect(links[0].closest('[aria-hidden="true"]')).toBeNull();

    links[0].click();
    expect(opened).toEqual(['src/app/a.ts']);
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    links[1].dispatchEvent(enter);
    expect(enter.defaultPrevented).toBeTrue();
    expect(opened).toEqual(['src/app/a.ts', 'src/app/b.ts']);
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    links[1].dispatchEvent(space);
    expect(space.defaultPrevented).toBeTrue();
    expect(opened).toEqual(['src/app/a.ts', 'src/app/b.ts', 'src/app/b.ts']);
  });

  it('resuelve rutas absolutas dentro de la raíz y no presenta rutas hostiles fuera del proyecto', async () => {
    const opened: string[] = [];
    fixture.componentInstance.pathOpen.subscribe((path) => opened.push(path));
    const root = 'C:\\Proyectos\\Alfa';
    render('active', {
      sessionActive: true,
      projectRoot: root,
      buffer: 'Ruta C:\\Proyectos\\Alfa\\src\\app\\foo.ts lista\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    const links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['src/app/foo.ts']);

    render('active', {
      sessionActive: true,
      projectRoot: root,
      buffer: '..\\..\\fuera.txt C:\\Windows\\win.ini /etc/passwd file:///etc/passwd //servidor/share %2e%2e/fuera\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-path-link"]').length).toBe(0);
    expect(opened).toEqual([]);
  });

  it('reconoce archivos de la raíz listados en files y rutas completas con espacios sin recortarlas', async () => {
    const opened: string[] = [];
    fixture.componentInstance.pathOpen.subscribe((path) => opened.push(path));
    const root = 'C:\\Proyectos\\Alfa';
    render('active', {
      sessionActive: true,
      projectRoot: root,
      files: [
        { path: 'README.md', name: 'README.md' },
        { path: 'package.json', name: 'package.json' },
      ],
      buffer: 'Revisa README.md y package.json antes de seguir\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    let links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['README.md', 'package.json']);

    render('active', {
      sessionActive: true,
      projectRoot: root,
      files: [
        { path: 'src/app/mi archivo.ts', name: 'mi archivo.ts' },
        { path: 'src/app/otra carpeta/otro archivo.ts', name: 'otro archivo.ts' },
      ],
      buffer:
        'Abre C:\\Proyectos\\Alfa\\src\\app\\mi archivo.ts y src/app/otra carpeta/otro archivo.ts para revisar\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual([
      'src/app/mi archivo.ts',
      'src/app/otra carpeta/otro archivo.ts',
    ]);
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      'src/app/mi archivo.ts',
      'src/app/otra carpeta/otro archivo.ts',
    ]);
    links[0].click();
    expect(opened).toEqual(['src/app/mi archivo.ts']);

    render('active', {
      sessionActive: true,
      projectRoot: root,
      files: [{ path: 'docs/mi guía.md', name: 'mi guía.md' }],
      buffer: 'Ver docs/mi guía.md completo\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['docs/mi guía.md']);
    links[0].click();
    expect(opened).toEqual(['src/app/mi archivo.ts', 'docs/mi guía.md']);
  });

  it('separa dos rutas adyacentes con prosa y no absorbe el texto intermedio', async () => {
    const root = 'C:\\Proyectos\\Alfa';
    const files = [
      { path: 'src/app/a.ts', name: 'a.ts' },
      { path: 'package.json', name: 'package.json' },
      { path: 'README.md', name: 'README.md' },
    ];
    render('active', {
      sessionActive: true,
      projectRoot: root,
      files,
      buffer: 'Abre src/app/a.ts y package.json ahora\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    let links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['src/app/a.ts', 'package.json']);
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual(['src/app/a.ts', 'package.json']);

    render('active', {
      sessionActive: true,
      projectRoot: root,
      files,
      buffer: 'Revisa src/app/a.ts y README.md ahora\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['src/app/a.ts', 'README.md']);
  });

  it('solo enlaza archivos de raíz listados en files y no tokens como Node.js o example.com', async () => {
    const root = 'C:\\Proyectos\\Alfa';
    render('active', {
      sessionActive: true,
      projectRoot: root,
      files: [
        { path: 'package.json', name: 'package.json' },
        { path: 'README.md', name: 'README.md' },
      ],
      buffer: 'Node.js y example.com no son rutas; revisa package.json y README.md\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    let links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.map((link) => link.getAttribute('data-path'))).toEqual(['package.json', 'README.md']);

    render('active', {
      sessionActive: true,
      projectRoot: root,
      files: [],
      buffer: 'Node.js y example.com siguen sin ser rutas\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    links = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="terminal-path-link"]'));
    expect(links.length).toBe(0);
  });

  it('no reconstruye la lista normalizada de archivos ante cambios de buffer, scroll o refresco del overlay', async () => {
    const root = 'C:\\Proyectos\\Alfa';
    render('active', {
      sessionActive: true,
      projectRoot: root,
      files: [
        { path: 'src/app/a.ts', name: 'a.ts' },
        { path: 'src/app/b.ts', name: 'b.ts' },
      ],
      buffer: 'Abre src/app/a.ts\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as { knownPaths: () => readonly unknown[] };
    const firstList = component.knownPaths();
    expect(firstList.length).toBe(2);

    fixture.componentInstance.writeOutput('\r\nAbre src/app/b.ts\r\n');
    await flushTerminal();
    fixture.detectChanges();
    expect(component.knownPaths()).toBe(firstList);

    const terminal = (fixture.componentInstance as unknown as { terminal?: Terminal }).terminal;
    terminal?.scrollLines(-1);
    fixture.componentInstance['refreshPathOverlay']();
    fixture.detectChanges();
    expect(component.knownPaths()).toBe(firstList);

    fixture.componentRef.setInput('buffer', 'Abre src/app/a.ts y src/app/b.ts\r\n');
    await flushTerminal();
    fixture.detectChanges();
    expect(component.knownPaths()).toBe(firstList);

    fixture.componentRef.setInput('files', [{ path: 'src/app/a.ts', name: 'a.ts' }]);
    fixture.detectChanges();
    const secondList = component.knownPaths();
    expect(secondList).not.toBe(firstList);
    expect(secondList.length).toBe(1);
  });

  it('posiciona los controles del overlay compensando el origen real de .xterm-screen', async () => {
    render('active', {
      sessionActive: true,
      projectRoot: 'C:\\Proyectos\\Alfa',
      buffer: 'Abre src/app/a.ts\r\n',
    });
    await flushTerminal();
    fixture.detectChanges();
    const screen = page.querySelector<HTMLElement>('.xterm-screen')!;
    const overlay = page.querySelector<HTMLElement>('[data-testid="terminal-path-overlay"]')!;
    const screenRect = {
      left: 100,
      top: 50,
      width: 700,
      height: 300,
      right: 800,
      bottom: 350,
      x: 100,
      y: 50,
      toJSON: () => ({}),
    } as DOMRect;
    const overlayRect = {
      left: 90,
      top: 40,
      width: 720,
      height: 320,
      right: 810,
      bottom: 360,
      x: 90,
      y: 40,
      toJSON: () => ({}),
    } as DOMRect;
    spyOn(screen, 'getBoundingClientRect').and.returnValue(screenRect);
    spyOn(overlay, 'getBoundingClientRect').and.returnValue(overlayRect);
    const terminal = (fixture.componentInstance as unknown as { terminal?: Terminal }).terminal!;
    fixture.componentInstance['refreshPathOverlay']();
    fixture.detectChanges();
    const link = page.querySelector<HTMLButtonElement>('[data-testid="terminal-path-link"]')!;
    const cellWidth = 700 / terminal.cols;
    const cellHeight = 300 / terminal.rows;
    expect(parseFloat(link.style.left)).toBeCloseTo(10 + 5 * cellWidth, 3);
    expect(parseFloat(link.style.top)).toBeCloseTo(10, 3);
    expect(parseFloat(link.style.width)).toBeCloseTo(12 * cellWidth, 3);
    expect(parseFloat(link.style.height)).toBeCloseTo(cellHeight, 3);
  });

  it('sin projectRoot no presenta enlaces y limpia el overlay al limpiar, cambiar de estado o desmontar', async () => {
    const root = 'C:\\Proyectos\\Alfa';
    render('active', { sessionActive: true, projectRoot: null, buffer: 'Abre src/app/a.ts\r\n' });
    await flushTerminal();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-path-link"]').length).toBe(0);

    render('active', { sessionActive: true, projectRoot: root, buffer: 'Abre src/app/a.ts\r\n' });
    await flushTerminal();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-path-link"]').length).toBe(1);
    fixture.componentInstance.clearTerminal();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-path-link"]').length).toBe(0);

    render('active', { sessionActive: true, projectRoot: root, buffer: 'Abre src/app/b.ts\r\n' });
    await flushTerminal();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-path-link"]').length).toBe(1);
    render('idle', { sessionActive: false });
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-path-link"]').length).toBe(0);
    expect(() => fixture.destroy()).not.toThrow();
  });

  it('exportBuffer descarga texto plano con saltos de línea desde el buffer real, sin ANSI ni CSI, y limpia el objectURL', async () => {
    const createSpy = spyOn(URL, 'createObjectURL').and.returnValue('blob:mock');
    const revokeSpy = spyOn(URL, 'revokeObjectURL');
    const clickedAnchors: HTMLAnchorElement[] = [];
    const clickSpy = spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function (this: HTMLAnchorElement) {
      clickedAnchors.push(this);
    });
    const results = actionResults();
    render('active', {
      sessionActive: true,
      buffer: '\u001b[32mhola\u001b[0m mundo\r\nsegunda l\u00ednea\r\n',
    });
    await flushTerminal();
    fixture.componentInstance.exportBuffer();
    expect(createSpy).toHaveBeenCalledTimes(1);
    const blob = createSpy.calls.mostRecent().args[0] as Blob;
    expect(blob instanceof Blob).toBeTrue();
    expect(blob.type).toBe('text/plain;charset=utf-8');
    const text = await blob.text();
    expect(text).toContain('hola mundo');
    expect(text).toContain('segunda línea');
    expect(text).toContain('\n');
    expect(text).not.toContain('\u001b');
    expect(text).not.toMatch(/\[[0-9;?]*[ -/]*[@-~]/);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    const clickedAnchor = clickedAnchors[0];
    expect(clickedAnchor).toBeDefined();
    expect(clickedAnchor.download).toMatch(/^terminal-buffer-\d{8}-\d{6}\.txt$/);
    expect(clickedAnchor.getAttribute('href')).toBe('blob:mock');
    expect(clickedAnchor.isConnected).toBeFalse();
    await Promise.resolve();
    expect(revokeSpy).toHaveBeenCalledOnceWith('blob:mock');
    expect(results[results.length - 1]).toEqual({ kind: 'export', status: 'success', message: null });
  });

  it('exportBuffer incluye el scrollback completo en texto plano', async () => {
    const createSpy = spyOn(URL, 'createObjectURL').and.returnValue('blob:mock');
    spyOn(URL, 'revokeObjectURL');
    spyOn(HTMLAnchorElement.prototype, 'click');
    const results = actionResults();
    render('active', { sessionActive: true, buffer: '' });
    await flushTerminal();
    const lines = Array.from({ length: 90 }, (_, index) => `linea-${index}`);
    fixture.componentInstance.writeOutput(`${lines.join('\r\n')}\r\n`);
    await flushTerminal();
    fixture.componentInstance.exportBuffer();
    const blob = createSpy.calls.mostRecent().args[0] as Blob;
    const text = await blob.text();
    expect(text).toContain('linea-0');
    expect(text).toContain('linea-89');
    expect(text).not.toContain('\u001b');
    expect(text).not.toMatch(/\[[0-9;?]*[ -/]*[@-~]/);
    expect(results[results.length - 1]).toEqual({ kind: 'export', status: 'success', message: null });
  });

  it('exportBuffer emite error sin detener la sesión si no hay terminal disponible', async () => {
    const results = actionResults();
    render('active', { sessionActive: true, buffer: 'salida\r\n' });
    await flushTerminal();
    render('idle', { sessionActive: false });
    fixture.componentInstance.exportBuffer();
    expect(results[results.length - 1]).toEqual({ kind: 'export', status: 'error', message: null });
    render('active', { sessionActive: true, buffer: 'salida\r\n' });
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
  });

  function withClipboard<T>(value: unknown, fn: () => T): T {
    const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
    try {
      return fn();
    } finally {
      if (own) Object.defineProperty(navigator, 'clipboard', own);
      else delete (navigator as unknown as { clipboard?: unknown }).clipboard;
    }
  }

  it('copySelection copia la selección con el portapapeles y emite success', async () => {
    spyOn(Terminal.prototype, 'getSelection').and.returnValue('hola mundo');
    const writeText = jasmine.createSpy('writeText').and.resolveTo(undefined);
    const results = actionResults();
    render('active', { sessionActive: true, buffer: 'hola mundo\r\n' });
    await flushTerminal();
    await withClipboard({ writeText }, async () => {
      fixture.componentInstance.copySelection();
      await Promise.resolve();
      expect(writeText).toHaveBeenCalledOnceWith('hola mundo');
    });
    expect(results[results.length - 1]).toEqual({ kind: 'copy', status: 'success', message: null });
  });

  it('copySelection sin selección o con selección solo de espacios emite no-selection sin usar el portapapeles', async () => {
    spyOn(Terminal.prototype, 'getSelection').and.returnValue('   ');
    const writeText = jasmine.createSpy('writeText').and.resolveTo(undefined);
    const results = actionResults();
    render('active', { sessionActive: true, buffer: 'salida\r\n' });
    await flushTerminal();
    withClipboard({ writeText }, () => {
      fixture.componentInstance.copySelection();
      expect(writeText).not.toHaveBeenCalled();
    });
    expect(results[results.length - 1]).toEqual({ kind: 'copy', status: 'no-selection', message: null });
  });

  it('copySelection emite error si el portapapeles no existe o rechaza la escritura', async () => {
    spyOn(Terminal.prototype, 'getSelection').and.returnValue('texto');
    const results = actionResults();
    render('active', { sessionActive: true, buffer: 'texto\r\n' });
    await flushTerminal();
    withClipboard(undefined, () => {
      fixture.componentInstance.copySelection();
    });
    expect(results[results.length - 1]).toEqual({ kind: 'copy', status: 'error', message: null });

    await withClipboard({ writeText: () => Promise.reject(new Error('denegado')) }, async () => {
      fixture.componentInstance.copySelection();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(results[results.length - 1]).toEqual({ kind: 'copy', status: 'error', message: null });
  });

  it('clearTerminal borra vista y scrollback, sincroniza lastBuffer y emite success sin tocar la sesión', async () => {
    const writeSpy = spyOn(Terminal.prototype, 'write').and.callThrough();
    const clearSpy = spyOn(Terminal.prototype, 'clear').and.callThrough();
    const results = actionResults();
    render('active', { sessionActive: true, buffer: 'viejo' });
    writeSpy.calls.reset();
    fixture.componentInstance.clearTerminal();
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(results[results.length - 1]).toEqual({ kind: 'clear', status: 'success', message: null });
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();

    fixture.componentRef.setInput('buffer', 'viejo nuevo');
    fixture.detectChanges();
    expect(writeSpy).toHaveBeenCalledWith(' nuevo');
    expect(writeSpy).not.toHaveBeenCalledWith('viejo');
  });

  it('clearTerminal emite error si no puede limpiar y las acciones locales no realizan peticiones HTTP', async () => {
    const results = actionResults();
    render('active', { sessionActive: true, buffer: 'viejo' });
    await flushTerminal();
    spyOn(Terminal.prototype, 'clear').and.throwError('sin terminal');
    fixture.componentInstance.clearTerminal();
    expect(results[results.length - 1]).toEqual({ kind: 'clear', status: 'error', message: null });

    const fetchSpy = spyOn(window, 'fetch').and.callFake(() => Promise.reject(new Error('no debe llamarse')));
    fixture.componentInstance.applySearch('viejo');
    fixture.componentInstance.closeSearch();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
