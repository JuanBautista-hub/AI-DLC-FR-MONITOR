import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NEVER, of } from 'rxjs';
import { ActivityDataService } from '../../activity/services/activity-data.service';
import { routes } from '../../app.routes';
import { TerminalViewComponent } from './terminal-view.component';
import { ACTIVE_SPACE_STORAGE_KEY, ViewerDataService } from '../../intents/services/viewer-data.service';
import { ApprovalsStateService } from '../../approvals/services/approvals-state.service';

@Component({ standalone: true, template: 'Proyecto' })
class ProjectStubComponent {}

class NavigationEventSource {
  static instances: NavigationEventSource[] = [];
  onmessage: ((event: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    NavigationEventSource.instances.push(this);
  }
  close(): void {
    this.closed = true;
  }
}

describe('retorno repetido a Terminal con servicios root', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
    NavigationEventSource.instances = [];
    spyOn(window, 'EventSource').and.callFake(function (url) {
      return new NavigationEventSource(String(url)) as unknown as EventSource;
    });
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'terminal', component: TerminalViewComponent },
          { path: 'intents', component: ProjectStubComponent },
        ]),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
  });

  for (const empty of [false, true]) {
    it(`regresa tres veces sin duplicar conexiones (${empty ? 'vacío' : 'con árbol'})`, async () => {
      const viewer = TestBed.inject(ViewerDataService);
      TestBed.inject(ApprovalsStateService).load();
      http.expectOne('/api/approvals').flush({ approvals: [] });
      const activity = TestBed.inject(ActivityDataService).subscribeEvents().subscribe();
      const harness = await RouterTestingHarness.create();
      for (let visit = 0; visit < 4; visit++) {
        const component = await harness.navigateByUrl('/terminal', TerminalViewComponent);
        http.expectOne('/api/overview?edited=1').flush({
          token: 'local',
          project: 'sintético',
          documentRoot: 'aidlc',
          space: 'default',
          intents: empty ? [] : [{ dirName: 'uno', active: true }],
          editedFiles: [],
        });
        http.expectOne('/api/activity').flush({ events: [], dropped: 0 });
        if (!empty) {
          http.expectOne((req) => req.url === '/api/ls').flush({ items: [{ name: 'plan.md', dir: false }] });
        }
        harness.detectChanges();
        expect(component['overviewLoading']).toBeFalse();
        expect(harness.routeNativeElement?.textContent).toContain(empty ? 'Todos los archivos' : 'plan.md');
        expect(harness.routeNativeElement?.textContent).toContain('0 con actividad histórica');
        expect(TestBed.inject(ViewerDataService)).toBe(viewer);
        expect(NavigationEventSource.instances.filter((source) => !source.closed).length).toBe(1);
        await harness.navigateByUrl('/intents');
        expect(NavigationEventSource.instances.filter((source) => !source.closed).length).toBe(1);
      }
      expect(NavigationEventSource.instances.length).toBe(1);
      activity.unsubscribe();
    }, 10000);
  }
});

describe('navegación desde terminal', () => {
  it('abre el diálogo de cambio, cancela con Escape y confirma sin perder silenciosamente el borrador', async () => {
    const terminal = routes.find((route) => route.path === 'terminal')!;
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { ...terminal, component: TerminalViewComponent, loadComponent: undefined },
          {
            path: 'project',
            component: ProjectStubComponent,
          },
        ]),
        {
          provide: ActivityDataService,
          useValue: { getActivity: () => of({ events: [], dropped: 0 }), subscribeEvents: () => NEVER },
        },
      ],
    }).compileComponents();
    const harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl('/terminal', TerminalViewComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    component['editor'].load({ path: 'notas.md', content: 'original', version: '1' });
    component['editor'].text = 'borrador';
    harness.detectChanges();
    const page = harness.routeNativeElement as HTMLElement;
    const changeButton = page.querySelector<HTMLButtonElement>('[aria-label="Cambiar espacio de trabajo"]')!;
    changeButton.focus();
    changeButton.click();
    harness.detectChanges();
    expect(page.querySelector('[role="dialog"]')).not.toBeNull();
    page.querySelector<HTMLElement>('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    harness.detectChanges();
    expect(page.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(changeButton);
    expect(component['editor'].text).toBe('borrador');
    page.querySelector<HTMLButtonElement>('[aria-label="Cambiar espacio de trabajo"]')!.click();
    harness.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/project');
    for (const request of http.match('/api/overview?edited=1')) {
      if (!request.cancelled) request.flush({ token: 'local', project: 'p', editedFiles: [] });
    }
    http.verify();
  });

  it('impide llegar al selector de proyecto al cancelar y permite salir al confirmar', async () => {
    const terminal = routes.find((route) => route.path === 'terminal')!;
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { ...terminal, component: TerminalViewComponent, loadComponent: undefined },
          {
            path: 'project',
            component: ProjectStubComponent,
          },
        ]),
        {
          provide: ActivityDataService,
          useValue: { getActivity: () => of({ events: [], dropped: 0 }), subscribeEvents: () => NEVER },
        },
      ],
    }).compileComponents();
    const harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl('/terminal', TerminalViewComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    component['editor'].load({ path: 'notas.md', content: 'original', version: '1' });
    component['editor'].text = 'borrador';
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    const router = TestBed.inject(Router);
    expect(await router.navigateByUrl('/project')).toBeFalse();
    expect(router.url).toBe('/terminal');
    expect(component['editor'].text).toBe('borrador');
    confirm.and.returnValue(true);
    expect(await router.navigateByUrl('/project')).toBeTrue();
    expect(router.url).toBe('/project');
    http.verify();
  });
});
