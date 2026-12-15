import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AppShellComponent } from './app-shell.component';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';
import { routes } from '../app.routes';
import { AiActionsService } from '../ai/ai-actions.service';

@Component({ template: '<p>Vista de trabajo</p>' })
class WorkspaceStub {}

describe('AppShellComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<AppShellComponent>>;
  const pending = signal<readonly unknown[]>([]);

  beforeEach(async () => {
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
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
  });

  it('renderiza Intents, Aprobaciones y Actividad como enlaces navegables', () => {
    const tabs = fixture.nativeElement.querySelectorAll('[data-testid^="tab-"]');
    expect(tabs.length).toBe(7);

    const intents = fixture.nativeElement.querySelector('[data-testid="tab-intents"]') as HTMLElement;
    expect(intents.textContent).toContain('Intents');
    expect(intents.getAttribute('aria-disabled')).toBeNull();
    const workspace = fixture.nativeElement.querySelector('[data-testid="tab-workspace"]') as HTMLAnchorElement;
    expect(workspace.textContent).toContain('Workspace');
    expect(workspace.getAttribute('href')).toBe('/workspace');

    for (const key of ['project', 'terminal']) {
      const link = fixture.nativeElement.querySelector(`[data-testid="tab-${key}"]`) as HTMLElement;
      expect(link.tagName.toLowerCase()).toBe('a');
      expect(link.getAttribute('aria-disabled')).toBeNull();
    }

    const approvals = fixture.nativeElement.querySelector('[data-testid="tab-approvals"]') as HTMLElement;
    expect(approvals.tagName.toLowerCase()).toBe('a');
    expect(approvals.getAttribute('aria-disabled')).toBeNull();

    const activity = fixture.nativeElement.querySelector('[data-testid="tab-activity"]') as HTMLElement;
    expect(activity.tagName.toLowerCase()).toBe('a');
    expect(activity.getAttribute('aria-disabled')).toBeNull();
  });

  it('incluye el router-outlet para las vistas', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('mantiene navegación disponible y adaptable sin desbordamiento horizontal', () => {
    fixture.nativeElement.style.width = '320px';
    const header = fixture.nativeElement.querySelector('header') as HTMLElement;
    const nav = fixture.nativeElement.querySelector('nav') as HTMLElement;
    expect(getComputedStyle(header).flexWrap).toBe('wrap');
    expect(getComputedStyle(nav).flexWrap).toBe('wrap');
    expect(nav.getAttribute('aria-label')).toBe('Secciones');
    for (const key of ['project', 'terminal']) {
      expect(fixture.nativeElement.querySelector(`[data-testid="tab-${key}"]`)?.tagName.toLowerCase()).toBe('a');
    }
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
    const trigger = page.querySelector<HTMLButtonElement>('[data-testid="tab-ai"]')!;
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
});
