import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NEVER, of } from 'rxjs';
import { ActivityDataService } from '../../../activity/services/activity-data.service';
import { routes } from '../../../app.routes';
import { TerminalViewComponent } from '../terminal-view.component';

@Component({ standalone: true, template: 'Proyecto' })
class ProjectStubComponent {}

describe('aceptación: confirmación de cambio de espacio', () => {
  it('abre el diálogo, cancela con el foco restituido y conserva el borrador; confirmar navega al selector', async () => {
    const terminal = routes.find((route) => route.path === 'terminal')!;
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { ...terminal, component: TerminalViewComponent, loadComponent: undefined },
          { path: 'project', component: ProjectStubComponent },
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
    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    expect(dialog.open).toBeTrue();
    expect(document.activeElement).toBe(dialog.querySelector<HTMLButtonElement>('button'));
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    harness.detectChanges();
    expect(page.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(changeButton);
    expect(component['editor'].text).toBe('borrador');
    expect(TestBed.inject(Router).url).toBe('/terminal');
    changeButton.click();
    harness.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/project');
    for (const request of http.match('/api/overview?edited=1')) {
      if (!request.cancelled) request.flush({ token: 'local', project: 'p', editedFiles: [] });
    }
    http.verify();
  });
});
