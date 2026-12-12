import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AiViewComponent } from './ai-view.component';

describe('AiViewComponent', () => {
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
