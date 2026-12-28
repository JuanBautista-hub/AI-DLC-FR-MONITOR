import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AppShellComponent } from './app-shell.component';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';
import { routes } from '../app.routes';
import { AiActionsService } from '../ai/ai-actions.service';
import { ViewerStateService } from '../intents/services/viewer-state.service';
import {
  defaultConfiguration,
  type Applicability,
  type Problem,
} from '../pre-construction/models/pre-construction.models';
import { PreConstructionRemindersService } from '../pre-construction/services/pre-construction-reminders.service';

@Component({ template: '<p>Vista de trabajo</p>' })
class WorkspaceStub {}

const activeWorkspaceResponse = {
  project: 'C:/repo',
  root: 'C:/repo/aidlc',
  space: 'default',
  active: {
    path: 'C:/repo',
    name: 'repo',
    root: 'C:/repo/aidlc',
    lastOpenedAt: '2026-12-22T10:00:00.000Z',
    current: true,
  },
  workspaces: [],
};

describe('AppShellComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<AppShellComponent>>;
  const pending = signal<readonly unknown[]>([]);

  beforeEach(async () => {
    localStorage.removeItem('aidlc-viewer.space');
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([
          { path: 'terminal', component: WorkspaceStub },
          { path: 'intents', component: WorkspaceStub },
          { path: 'workspace', component: WorkspaceStub },
          { path: 'codekb', component: WorkspaceStub },
          { path: 'design', component: WorkspaceStub },
          routes.find((route) => route.path === 'ai')!,
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApprovalsStateService, useValue: { pending, load: () => {} } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http
      .match('/api/spaces')
      .forEach((request) => request.flush({ spaces: [{ name: 'default', default: true }], default: 'default' }));
    http.match('/api/workspaces').forEach((request) => request.flush(activeWorkspaceResponse));
    fixture.detectChanges();
  });

  it('renderiza la navegación con nombres descriptivos y enlaces accesibles', () => {
    const tabs = fixture.nativeElement.querySelectorAll('[data-testid^="tab-"]');
    expect(tabs.length).toBe(7);

    const live = fixture.nativeElement.querySelector('[data-testid="tab-live"]') as HTMLAnchorElement;
    expect(live.textContent).toContain('IA en vivo');
    expect(live.getAttribute('href')).toBe('/live');
    expect(live.getAttribute('aria-disabled')).toBeNull();

    const intents = fixture.nativeElement.querySelector('[data-testid="tab-intents"]') as HTMLElement;
    expect(intents.textContent).toContain('Intents');
    expect(intents.getAttribute('aria-disabled')).toBeNull();
    expect(intents.getAttribute('title')).toContain('etapas');
    expect(fixture.nativeElement.querySelector('[data-testid="tab-workspace"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="tab-project"]')).toBeNull();
    const codekb = fixture.nativeElement.querySelector('[data-testid="tab-codekb"]') as HTMLAnchorElement;
    expect(codekb.textContent).toContain('Base de código');
    expect(codekb.getAttribute('title')).toContain('conocimiento');
    expect(codekb.getAttribute('href')).toBe('/codekb');
    const design = fixture.nativeElement.querySelector('[data-testid="tab-design"]') as HTMLAnchorElement;
    expect(design.textContent).toContain('Diseño y mockups');
    expect(design.getAttribute('title')).toContain('mockups');
    expect(design.tagName.toLowerCase()).toBe('a');
    expect(design.getAttribute('aria-disabled')).toBeNull();
    expect(design.getAttribute('href')).toBe('/design');
    const activeProject = fixture.nativeElement.querySelector('[data-testid="active-project"]') as HTMLElement;
    expect(activeProject.textContent).toContain('Proyecto');
    expect(activeProject.textContent).toContain('repo');
    const changeProject = fixture.nativeElement.querySelector('[data-testid="change-project"]') as HTMLAnchorElement;
    expect(changeProject.getAttribute('aria-label')).toBe('Cambiar proyecto');
    expect(changeProject.getAttribute('href')).toBe('/project');
    expect(changeProject.querySelector('.fa-arrow-right-arrow-left')).not.toBeNull();
    const terminal = fixture.nativeElement.querySelector('[data-testid="tab-terminal"]') as HTMLElement;
    expect(terminal.textContent).toContain('Archivos y terminal');
    expect(terminal.getAttribute('title')).toContain('terminal');

    for (const key of ['terminal']) {
      const link = fixture.nativeElement.querySelector(`[data-testid="tab-${key}"]`) as HTMLElement;
      expect(link.tagName.toLowerCase()).toBe('a');
      expect(link.getAttribute('aria-disabled')).toBeNull();
    }

    const approvals = fixture.nativeElement.querySelector('[data-testid="tab-approvals"]') as HTMLElement;
    expect(approvals.textContent).toContain('Aprobaciones');
    expect(approvals.tagName.toLowerCase()).toBe('a');
    expect(approvals.getAttribute('aria-disabled')).toBeNull();

    const activity = fixture.nativeElement.querySelector('[data-testid="tab-activity"]') as HTMLElement;
    expect(activity.textContent).toContain('Actividad');
    expect(activity.tagName.toLowerCase()).toBe('a');
    expect(activity.getAttribute('aria-disabled')).toBeNull();

    expect(fixture.nativeElement.querySelector('[data-testid="new-intent-open"]')?.textContent).toContain(
      'Lanzar intent',
    );
    expect(fixture.nativeElement.querySelector('[data-testid="tab-ai"]')).toBeNull();
  });

  it('muestra «Carpeta del proyecto» en el menú solo cuando no hay proyecto seleccionado', () => {
    const http = TestBed.inject(HttpTestingController);
    window.dispatchEvent(new Event('viewer-project-changed'));
    http
      .expectOne('/api/workspaces')
      .flush({ project: null, root: null, space: 'default', active: null, workspaces: [] });
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    const projectTab = page.querySelector('[data-testid="tab-project"]') as HTMLAnchorElement;
    expect(projectTab).not.toBeNull();
    expect(projectTab.textContent).toContain('Carpeta del proyecto');
    expect(projectTab.getAttribute('href')).toBe('/project');
    expect(page.querySelector('[data-testid="change-project"]')).toBeNull();
    expect(page.querySelector('[data-testid="active-project"]')).toBeNull();

    window.dispatchEvent(new Event('viewer-project-changed'));
    http.expectOne('/api/workspaces').flush(activeWorkspaceResponse);
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="tab-project"]')).toBeNull();
    expect(page.querySelector('[data-testid="change-project"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="active-project"]')?.textContent).toContain('repo');
  });

  it('incluye el router-outlet para las vistas', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('muestra la pestaña «Diseño» operable por teclado y navega a /design con aria-current', async () => {
    const page: HTMLElement = fixture.nativeElement;
    const designTab = page.querySelector('[data-testid="tab-design"]') as HTMLAnchorElement;
    expect(designTab).not.toBeNull();
    expect(designTab.textContent).toContain('Diseño');
    expect(designTab.getAttribute('href')).toBe('/design');
    expect(designTab.tabIndex).toBeGreaterThanOrEqual(0);

    designTab.focus();
    expect(document.activeElement).toBe(designTab);
    designTab.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/design');
    expect(designTab.getAttribute('aria-current')).toBe('page');
  });

  it('integra el banner de Pre-Construction fuera del router-outlet sin bloquear la navegación', async () => {
    const page: HTMLElement = fixture.nativeElement;
    const bannerElement = page.querySelector('app-pre-construction-banner');
    expect(bannerElement).not.toBeNull();
    expect(bannerElement?.closest('main')).toBeNull();

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/terminal');
    fixture.detectChanges();
    expect(router.url).toBe('/terminal');
    const terminalTab = page.querySelector('[data-testid="tab-terminal"]') as HTMLAnchorElement;
    expect(terminalTab.getAttribute('aria-disabled')).toBeNull();
  });

  it('carga el intent seleccionado en el servicio de recordatorios', () => {
    const service = TestBed.inject(PreConstructionRemindersService);
    const loadSpy = spyOn(service, 'load');
    const viewer = TestBed.inject(ViewerStateService);
    const http = TestBed.inject(HttpTestingController);

    viewer.select('261217-demo');
    fixture.detectChanges();

    expect(loadSpy).toHaveBeenCalledWith('261217-demo');
    const intentRequest = http.expectOne(
      (candidate) => candidate.url === '/api/intent' && candidate.params.get('name') === '261217-demo',
    );
    intentRequest.flush({
      dirName: '261217-demo',
      slug: 'demo',
      current: 'requirements-analysis',
      phaseProgress: { inception: 'Active', construction: 'Pending' },
      stages: { inception: [{ name: 'requirements-analysis', status: 'running' }] },
      live: { stage: 'requirements-analysis', phase: 'inception' },
    });
  });

  it('mantiene navegación disponible y adaptable sin desbordamiento horizontal', () => {
    fixture.nativeElement.style.width = '320px';
    const header = fixture.nativeElement.querySelector('header') as HTMLElement;
    const nav = fixture.nativeElement.querySelector('nav') as HTMLElement;
    expect(getComputedStyle(header).flexWrap).toBe('wrap');
    expect(getComputedStyle(nav).flexWrap).toBe('wrap');
    expect(nav.getAttribute('aria-label')).toBe('Secciones');
    expect(fixture.nativeElement.querySelector('[data-testid="tab-terminal"]')?.tagName.toLowerCase()).toBe('a');
    expect(fixture.nativeElement.querySelector('[data-testid="change-project"]')).not.toBeNull();
    fixture.detectChanges();
    expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
    fixture.nativeElement.style.width = '1280px';
    fixture.detectChanges();
    expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
  });

  it('abre IA sobre la sección activa y conserva el borrador al minimizar y navegar', async () => {
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    await router.navigateByUrl('/terminal');
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const trigger = page.querySelector<HTMLButtonElement>('[data-testid="ai-launcher"]')!;
    const panel = page.querySelector<HTMLElement>('[role="dialog"]')!;
    http.expectNone('/api/ai/config');
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    http.expectOne('/api/ai/config').flush({ config: { provider: '', model: '', baseUrl: '', providers: [] } });
    http.expectOne('/api/overview').flush({ token: 'viewer-token', space: 'default' });
    http.expectOne('/api/ls?path=spaces/default').flush({ items: [] });
    fixture.detectChanges();
    expect(router.url).toBe('/terminal');
    expect(panel.hidden).toBeFalse();
    const draft = panel.querySelector<HTMLTextAreaElement>('textarea')!;
    draft.value = 'Mi pregunta pendiente';
    panel.querySelector<HTMLButtonElement>('[aria-label="Minimizar asistente"]')!.click();
    fixture.detectChanges();
    expect(panel.hidden).toBeTrue();
    await router.navigateByUrl('/intents');
    page.querySelector<HTMLButtonElement>('[data-testid="ai-launcher"]')!.click();
    fixture.detectChanges();
    expect(panel.hidden).toBeFalse();
    expect(panel.querySelector('textarea')?.value).toBe('Mi pregunta pendiente');
    panel.querySelector<HTMLButtonElement>('[aria-label="Cerrar asistente"]')!.click();
    await router.navigateByUrl('/ai');
    fixture.detectChanges();
    expect(router.url).toBe('/intents?assistant=1');
    expect(panel.hidden).toBeFalse();
    http.verify();
  });

  it('muestra el número de aprobaciones pendientes en el menú', () => {
    pending.set([{}, {}]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="approvals-count"]')?.textContent).toContain('2');
    pending.set([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="approvals-count"]')).toBeNull();
  });

  it('abre una intención diferida, enfoca consulta y restaura activador contextual o alternativa', async () => {
    const actions = TestBed.inject(AiActionsService);
    const http = TestBed.inject(HttpTestingController);
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    actions.requestQuickQuery('Pregunta preparada', trigger);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    http.expectOne('/api/ai/config').flush({ config: { provider: 'local', model: 'm', baseUrl: '', providers: [] } });
    http.expectOne('/api/overview').flush({ token: 't', space: 'default' });
    http.expectOne('/api/ls?path=spaces/default').flush({ items: [] });
    fixture.detectChanges();
    await fixture.whenStable();
    const panel = fixture.nativeElement.querySelector('#assistant-panel') as HTMLElement;
    expect(document.activeElement).toBe(panel.querySelector('textarea'));
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
    fixture.nativeElement.querySelector('[data-testid="ai-launcher"]').click();
    fixture.detectChanges();
    expect(panel.querySelector('textarea')?.value).toBe('Pregunta preparada');
    trigger.remove();
    panel.querySelector<HTMLButtonElement>('[aria-label="Cerrar asistente"]')!.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('[data-testid="ai-launcher"]'));
  });

  describe('con el banner de Pre-Construction visible', () => {
    let visibleFixture: ReturnType<typeof TestBed.createComponent<AppShellComponent>>;

    beforeEach(async () => {
      localStorage.removeItem('aidlc-viewer.space');
      const serviceStub = {
        configuration: signal(defaultConfiguration()),
        applicability: signal<Applicability>({ database: 'applies', uiMockups: 'applies' }),
        bannerVisible: signal(true),
        notice: signal<string | null>(null),
        error: signal<Problem | null>(null),
        connectionState: signal<'connecting' | 'connected' | 'reconnecting'>('connected'),
        intent: signal('261217-demo'),
        copyPrompt: async () => {},
        continueToConstruction: async () => {},
        disableReminder: async () => {},
        approveReminder: async () => {},
        load: () => {},
        retry: () => {},
      };
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [AppShellComponent],
        providers: [
          provideRouter([
            { path: 'terminal', component: WorkspaceStub },
            { path: 'intents', component: WorkspaceStub },
            { path: 'workspace', component: WorkspaceStub },
            routes.find((route) => route.path === 'ai')!,
          ]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: ApprovalsStateService, useValue: { pending, load: () => {} } },
          { provide: PreConstructionRemindersService, useValue: serviceStub },
        ],
      }).compileComponents();
      visibleFixture = TestBed.createComponent(AppShellComponent);
      visibleFixture.detectChanges();
      TestBed.inject(HttpTestingController)
        .match('/api/spaces')
        .forEach((request) => request.flush({ spaces: [{ name: 'default', default: true }], default: 'default' }));
      TestBed.inject(HttpTestingController)
        .match('/api/workspaces')
        .forEach((request) => request.flush(activeWorkspaceResponse));
    });

    it('muestra un único banner no modal y mantiene la navegación disponible', async () => {
      const page: HTMLElement = visibleFixture.nativeElement;
      const banner = page.querySelector('[data-testid="pre-construction-banner"]') as HTMLElement | null;
      expect(banner).not.toBeNull();
      expect(banner?.tagName.toLowerCase()).toBe('aside');
      expect(banner?.getAttribute('aria-modal')).toBeNull();
      expect(page.querySelector('[data-testid="pre-construction-label"]')?.textContent).toContain(
        'Opcional / Sugerido',
      );

      const terminalTab = page.querySelector('[data-testid="tab-terminal"]') as HTMLAnchorElement;
      terminalTab.click();
      await visibleFixture.whenStable();
      visibleFixture.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/terminal');
    });
  });
});

describe('AppShellComponent: nuevo intent', () => {
  beforeEach(async () => {
    localStorage.removeItem('aidlc-viewer.space');
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([
          { path: 'intents', component: WorkspaceStub },
          { path: 'terminal', component: WorkspaceStub },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApprovalsStateService, useValue: { pending: signal([]), load: () => {} } },
      ],
    }).compileComponents();
  });

  it('abre y cierra el diálogo Nuevo Intent desde la cabecera', () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/spaces').flush({ spaces: [{ name: 'default', default: true }], default: 'default' });
    http.expectOne('/api/workspaces').flush(activeWorkspaceResponse);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const open = page.querySelector<HTMLButtonElement>('[data-testid="new-intent-open"]')!;
    expect(open).not.toBeNull();
    open.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="new-intent-dialog"]')).not.toBeNull();
    http.expectOne('/api/cli/runners').flush({ runners: [] });
    http.expectOne('/api/agent').flush({ info: { available: true, running: false } });
    page.querySelector<HTMLButtonElement>('[data-testid="new-intent-close"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="new-intent-dialog"]')).toBeNull();
    http.verify();
  });
});

describe('AppShellComponent: selector de space', () => {
  beforeEach(async () => {
    localStorage.removeItem('aidlc-viewer.space');
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([
          { path: 'intents', component: WorkspaceStub },
          { path: 'terminal', component: WorkspaceStub },
          { path: 'workspace', component: WorkspaceStub },
          { path: 'codekb', component: WorkspaceStub },
          { path: 'design', component: WorkspaceStub },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApprovalsStateService, useValue: { pending: signal([]), load: () => {} } },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.removeItem('aidlc-viewer.space');
  });

  it('muestra el selector con varios spaces y cambia el space activo', async () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/spaces').flush({
      spaces: [
        { name: 'default', default: true },
        { name: 'alpha', default: false },
      ],
      default: 'default',
    });
    http.expectOne('/api/workspaces').flush(activeWorkspaceResponse);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('[data-testid="space-selector"]') as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(Array.from(select.options).map((option) => option.value)).toEqual(['default', 'alpha']);

    select.value = 'alpha';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(ViewerStateService).activeSpace()).toBe('alpha');
    expect(localStorage.getItem('aidlc-viewer.space')).toBe('alpha');
    const overview = http.expectOne(
      (request) => request.url === '/api/overview' && request.params.get('space') === 'alpha',
    );
    overview.flush({ space: 'alpha', intents: [], token: 't' });
    expect(TestBed.inject(Router).url).toContain('space=alpha');
  });
});
