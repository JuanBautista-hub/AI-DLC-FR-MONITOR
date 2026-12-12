import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TerminalViewComponent } from './terminal-view.component';

describe('TerminalViewComponent', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TerminalViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('ofrece un área de salida acotada y controles identificables', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview').flush({ token: 'token' });
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: '.' }, buffer: '' });
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement.querySelector('[aria-label="Salida de terminal"]');
    expect(host.className).toContain('h-[');
    expect(host.clientHeight).toBeGreaterThan(0);
    expect(host.clientWidth).toBeGreaterThan(0);
    const terminal = host.querySelector('.xterm-screen');
    expect(terminal).not.toBeNull();
    expect(fixture.componentInstance['terminal']?.rows).toBeGreaterThan(0);
    expect(fixture.componentInstance['terminal']?.cols).toBeGreaterThan(0);
    expect(fixture.nativeElement.textContent).toContain('Iniciar terminal');
    fixture.componentInstance.ngOnDestroy();
  });
  it('mantiene accesible la terminal y comunica que PTY no está disponible', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview').flush({ token: 'viewer-token' });
    http
      .expectOne('/api/agent')
      .flush({ info: { available: false, running: false, cwd: '', ptyError: 'node-pty no disponible' }, buffer: '' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('node-pty no disponible');
    expect(fixture.nativeElement.querySelector('h1')).not.toBeNull();
    fixture.componentInstance.ngOnDestroy();
  });

  it('envía el token local al iniciar el PTY', () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview').flush({ token: 'viewer-token' });
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: '' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const start = page.querySelector<HTMLButtonElement>('[data-testid="start-terminal"]')!;
    const stop = page.querySelector<HTMLButtonElement>('[data-testid="stop-terminal"]')!;
    expect(page.querySelector('.console-hint')?.textContent).toContain('Iniciar terminal');
    expect(stop.disabled).toBeTrue();
    start.click();
    const request = http.expectOne('/api/agent/start');
    expect(request.request.headers.get('x-viewer-token')).toBe('viewer-token');
    request.flush({ info: { available: true, running: true, cwd: '.' } });
    const resize = http.expectOne('/api/agent/resize');
    expect(resize.request.body.cols).toBeGreaterThan(0);
    expect(resize.request.body.rows).toBeGreaterThan(0);
    resize.flush({});
    fixture.detectChanges();
    expect(page.querySelector('.console-hint')).toBeNull();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('En ejecución');
    expect(start.disabled).toBeTrue();
    expect(stop.disabled).toBeFalse();
    fixture.componentInstance.ngOnDestroy();
  });

  it('serializa la ráfaga de entrada y espera su drenaje antes de detener', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview').flush({ token: 'viewer-token' });
    http.expectOne('/api/agent').flush({ info: { available: true, running: true, cwd: '.' }, buffer: '' });
    const component = fixture.componentInstance;
    const first = component.queueInput('a');
    const second = component.queueInput('b');
    const stop = component.stop();
    await Promise.resolve();
    const request = http.expectOne('/api/agent/input');
    expect(request.request.body.data).toBe('a');
    http.expectNone('/api/agent/stop');
    request.flush({});
    await first;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const next = http.expectOne('/api/agent/input');
    expect(next.request.body.data).toBe('b');
    next.flush({});
    await second;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    http.expectOne('/api/agent/stop').flush({ info: { available: true, running: false, cwd: '.' } });
    await stop;
    component.ngOnDestroy();
  });

  it('muestra fallos de escritura y permite detener después de drenar la cola', async () => {
    const fixture = TestBed.createComponent(TerminalViewComponent);
    fixture.detectChanges();
    http.expectOne('/api/overview').flush({ token: 'viewer-token' });
    http.expectOne('/api/agent').flush({ info: { available: true, running: true, cwd: '.' }, buffer: '' });
    const component = fixture.componentInstance;
    const write = component.queueInput('a');
    const stop = component.stop();
    await Promise.resolve();
    const request = http.expectOne('/api/agent/input');
    request.flush({ error: 'fallo de entrada' }, { status: 500, statusText: 'Error' });
    await expectAsync(write).toBeRejected();
    expect(component.error).toContain('fallo de entrada');
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    http.expectOne('/api/agent/stop').flush({ info: { available: true, running: false, cwd: '.' } });
    await stop;
    component.ngOnDestroy();
  });
});
