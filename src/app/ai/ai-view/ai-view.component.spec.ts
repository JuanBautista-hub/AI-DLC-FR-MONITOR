import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AiViewComponent } from './ai-view.component';
import { AiActionsService } from '../ai-actions.service';

describe('AiViewComponent: configuración y documentos existentes', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AiViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('carga configuración sin exponer la clave y prepara historial conversacional', () => {
    const fixture = TestBed.createComponent(AiViewComponent);
    fixture.detectChanges();
    http
      .expectOne('/api/ai/config')
      .flush({ config: { provider: 'openai', model: 'm', baseUrl: '', hasKey: true, providers: [] } });
    http.expectOne('/api/overview').flush({ token: 'secret-token', space: 'default' });
    http.expectOne('/api/ls?path=spaces/default').flush({
      items: [
        { name: 'requirements.md', dir: false },
        { name: '.env', dir: false },
        { name: '.env.local', dir: false },
        { name: 'intents', dir: true },
      ],
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Clave configurada');
    expect(fixture.nativeElement.querySelector('[aria-label="Conversación"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('secret-token');
    expect(fixture.nativeElement.textContent).toContain('requirements.md');
    expect(fixture.nativeElement.textContent).toContain('intents');
    expect(fixture.nativeElement.textContent).not.toContain('.env');
    fixture.componentInstance.toggleDocument('spaces/default/requirements.md', {
      target: { checked: true },
    } as unknown as Event);
    fixture.componentInstance.openDirectory('intents');
    http.expectOne('/api/ls?path=spaces/default/intents').flush({ items: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('spaces/default/requirements.md');
    const remove = fixture.nativeElement.querySelector('[aria-label="Quitar spaces/default/requirements.md"]');
    expect(remove).not.toBeNull();
    remove.click();
    expect(fixture.componentInstance.paths).toEqual([]);
    fixture.componentInstance.history = [
      { role: 'user', content: 'dato' },
      { role: 'assistant', content: 'respuesta' },
    ];
    expect(fixture.componentInstance.history.length).toBe(2);
  });
});

describe('AiViewComponent: integración C4', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<AiViewComponent>>;
  let http: HttpTestingController;
  let actions: AiActionsService;
  let stream: ReadableStreamDefaultController<Uint8Array>;
  let fetchSpy: jasmine.Spy;
  const start = { type: 'start', provider: 'local', model: 'm', files: [] };
  const emit = (event: object) => stream.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));
  const settle = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  };
  function configure(tokenFirst = false, provider = 'local') {
    const config = http.expectOne('/api/ai/config');
    const token = http.expectOne('/api/overview');
    const flushConfig = () =>
      config.flush({ config: { provider, model: provider ? 'm' : '', baseUrl: '', providers: [] } });
    const flushToken = () => token.flush({ token: 'TOKEN_FICTICIO', space: 'default' });
    if (tokenFirst) {
      flushToken();
      flushConfig();
    } else {
      flushConfig();
      flushToken();
    }
    http.expectOne('/api/ls?path=spaces/default').flush({ items: [] });
    fixture.detectChanges();
  }
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AiViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    actions = TestBed.inject(AiActionsService);
    http = TestBed.inject(HttpTestingController);
    fetchSpy = spyOn(window, 'fetch').and.callFake(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              stream = controller;
            },
          }),
        ),
    );
    fixture = TestBed.createComponent(AiViewComponent);
    fixture.detectChanges();
  });
  afterEach(() => {
    http.verify();
    fixture.destroy();
  });

  it('pide consentimiento, muestra fuentes reales y aísla el chat al abrir otro proyecto', async () => {
    configure();
    const component = fixture.componentInstance;
    component.projectContext = { id: 'uno', name: 'Uno', enabled: false };
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="ai-project-context"]').click();
    http.expectNone('/api/ai/project-context');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('puede ser externo');
    fixture.nativeElement.querySelector('[data-testid="ai-context-confirm"]').click();
    const setting = http.expectOne('/api/ai/project-context');
    expect(setting.request.body).toEqual({ projectId: 'uno', enabled: true });
    setting.flush({ projectContext: { id: 'uno', name: 'Uno', enabled: true } });
    const pending = component.send(new Event('submit'), 'pagos');
    await settle();
    expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body)).toEqual(
      jasmine.objectContaining({ projectId: 'uno', useProjectContext: true }),
    );
    emit({ ...start, sources: [{ path: 'pagos.md', origin: 'automatic' }] });
    emit({ type: 'delta', text: 'Respuesta' });
    emit({ type: 'usage', usage: { tokens: 2 } });
    emit({ type: 'done' });
    stream.close();
    await pending;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="ai-sources"]').textContent).toContain('pagos.md');
    window.dispatchEvent(new Event('viewer-project-changed'));
    http.expectOne('/api/ai/config').flush({ config: { projectContext: { id: 'dos', name: 'Dos', enabled: false } } });
    http.expectOne('/api/overview').flush({ space: 'default' });
    http.expectOne('/api/ls?path=spaces/default').flush({ items: [] });
    expect(component.history).toEqual([]);
    expect(component.projectContext?.enabled).toBeFalse();
  });

  it('espera pregunta explícita y aísla bloque de selección e historial no vacíos', async () => {
    configure();
    fixture.componentInstance.paths = ['privado.md'];
    fixture.componentInstance.history = [{ role: 'user', content: 'HISTORIAL_PRIVADO' }];
    actions.request({ kind: 'ask', path: 'origen.md', blockText: '<script>bloque</script>' });
    fixture.detectChanges();
    expect(fetchSpy).not.toHaveBeenCalled();
    const pending = fixture.componentInstance.send(new Event('submit'), '¿Qué significa?');
    await settle();
    const init = fetchSpy.calls.mostRecent().args[1];
    const body = JSON.parse(init.body);
    expect(body.paths).toEqual([]);
    expect(body.history).toEqual([]);
    expect(body.prompt).toContain('<script>bloque</script>');
    expect(init.headers['x-viewer-token']).toBe('TOKEN_FICTICIO');
    emit(start);
    emit({ type: 'delta', text: '<img src=x onerror=alert(1)>' });
    emit({ type: 'done' });
    stream.close();
    await pending;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(actions.pendingIntent()?.status).toBe('done');
  });

  for (const tokenFirst of [true, false]) {
    it(`resume una sola vez con orden de carga tokenPrimero=${tokenFirst}`, async () => {
      actions.request({ kind: 'summarize', path: 'a.md', blockText: '# Inmutable' });
      fixture.detectChanges();
      expect(fetchSpy).not.toHaveBeenCalled();
      configure(tokenFirst);
      await settle();
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body).prompt).toContain('Resume');
      emit(start);
      emit({ type: 'done' });
      stream.close();
      await settle();
      expect(actions.pendingIntent()?.status).toBe('done');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  }

  it('reintenta HTTP fallido con instantánea idéntica e identificador nuevo', async () => {
    configure();
    fetchSpy.and.resolveTo(new Response(JSON.stringify({ detail: 'Fallo HTTP' }), { status: 500 }));
    const trigger = document.createElement('button');
    actions.request({ kind: 'ask', path: 'a.md', blockText: '# Instantánea' }, trigger);
    fixture.detectChanges();
    const id = actions.pendingIntent()!.id;
    await fixture.componentInstance.send(new Event('submit'), 'Pregunta');
    fixture.detectChanges();
    expect(actions.pendingIntent()?.status).toBe('error');
    const retry = fixture.nativeElement.querySelector('[data-testid="ai-retry"]') as HTMLButtonElement;
    expect(retry).not.toBeNull();
    retry.click();
    await settle();
    expect(actions.pendingIntent()?.id).not.toBe(id);
    expect(actions.trigger).toBe(trigger);
    const bodies = fetchSpy.calls.allArgs().map((args) => JSON.parse(args[1].body));
    expect(bodies[1]).toEqual(bodies[0]);
  });

  it('rechaza acciones durante chat general, cancela sin esperar al proveedor e ignora respuesta tardía', async () => {
    configure();
    const pending = fixture.componentInstance.send(new Event('submit'), 'General');
    await settle();
    emit(start);
    await settle();
    expect(actions.request({ kind: 'ask', path: 'b.md', blockText: 'otro' })).toBeFalse();
    expect(actions.notice()).toContain('activa');
    fixture.componentInstance.cancel();
    expect(fixture.componentInstance.busy).toBeFalse();
    emit({ type: 'delta', text: 'TARDÍO' });
    emit({ type: 'done' });
    stream.close();
    await pending;
    expect(fixture.componentInstance.history.at(-1)?.content).not.toContain('TARDÍO');
  });

  it('marca cierre prematuro e inicia reintento con acumulador vacío', async () => {
    configure();
    actions.request({ kind: 'ask', path: 'a.md', blockText: 'fijo' });
    fixture.detectChanges();
    const pending = fixture.componentInstance.send(new Event('submit'), 'Pregunta');
    await settle();
    emit(start);
    emit({ type: 'delta', text: 'PARCIAL' });
    stream.close();
    await pending;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('terminal');
    expect(fixture.componentInstance.history.at(-1)?.content).toContain('incompleta');
    fixture.nativeElement.querySelector('[data-testid="ai-retry"]').click();
    await settle();
    expect(fixture.componentInstance.history.at(-1)?.content).toBe('');
    emit(start);
    emit({ type: 'done' });
    stream.close();
    await settle();
  });

  it('precarga consulta rápida una sola vez y comunica IA no configurada sin petición', async () => {
    configure(false, '');
    actions.requestQuickQuery('Consulta rápida');
    fixture.detectChanges();
    expect(fixture.componentInstance.draft).toBe('Consulta rápida');
    expect(fetchSpy).not.toHaveBeenCalled();
    await fixture.componentInstance.send(new Event('submit'), 'Consulta rápida');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(fixture.componentInstance.error).toContain('IA no configurada');
  });

  it('finaliza en done aunque el servidor no cierre la conexión', async () => {
    configure();
    actions.request({ kind: 'ask', path: 'a.md', blockText: 'fijo' });
    fixture.detectChanges();
    void fixture.componentInstance.send(new Event('submit'), 'Pregunta');
    await settle();
    emit(start);
    emit({ type: 'delta', text: 'Respuesta' });
    emit({ type: 'done' });
    await settle();
    expect(fixture.componentInstance.busy).toBeFalse();
    expect(actions.active()).toBeFalse();
    expect(actions.pendingIntent()?.status).toBe('done');
  });

  it('una respuesta HTTP tardía no limpia ni completa el reintento activo', async () => {
    configure();
    let resolveOld!: (response: Response) => void;
    fetchSpy.and.returnValue(
      new Promise<Response>((resolve) => {
        resolveOld = resolve;
      }),
    );
    actions.request({ kind: 'ask', path: 'a.md', blockText: 'instantánea' });
    fixture.detectChanges();
    const old = fixture.componentInstance.send(new Event('submit'), 'Consulta');
    fixture.componentInstance.cancel();
    fetchSpy.and.callFake(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              stream = controller;
            },
          }),
        ),
    );
    fixture.componentInstance.retry();
    await settle();
    const id = actions.pendingIntent()!.id;
    resolveOld(new Response('data: {"type":"done"}\n\n'));
    await old;
    expect(actions.pendingIntent()?.id).toBe(id);
    expect(actions.active()).toBeTrue();
    expect(fixture.componentInstance.history.at(-1)?.content).toBe('');
    emit(start);
    emit({ type: 'done' });
    stream.close();
    await settle();
  });

  for (const terminal of ['error', 'aborted', 'cancel']) {
    it(`conserva contexto y permite reintentar después de ${terminal}`, async () => {
      configure();
      actions.request({ kind: 'ask', path: 'a.md', blockText: 'BLOQUE_FIJO' });
      fixture.detectChanges();
      const pending = fixture.componentInstance.send(new Event('submit'), 'Consulta');
      await settle();
      emit(start);
      emit({ type: 'delta', text: 'PARCIAL' });
      await settle();
      expect(actions.requestQuickQuery('Segunda')).toBeFalse();
      if (terminal === 'cancel') fixture.componentInstance.cancel();
      else emit(terminal === 'error' ? { type: 'error', error: 'Fallo' } : { type: 'aborted' });
      stream.close();
      await pending;
      fixture.detectChanges();
      expect(actions.pendingIntent()?.status).toBe('error');
      const id = actions.pendingIntent()!.id;
      fixture.nativeElement.querySelector('[data-testid="ai-retry"]').click();
      await settle();
      expect(actions.pendingIntent()?.id).not.toBe(id);
      expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body).paths).toEqual([]);
      expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body).history).toEqual([]);
      expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body).prompt).toContain('BLOQUE_FIJO');
      expect(fixture.componentInstance.history.at(-1)?.content).toBe('');
      emit(start);
      emit({ type: 'done' });
      stream.close();
      await settle();
    });
  }
});
