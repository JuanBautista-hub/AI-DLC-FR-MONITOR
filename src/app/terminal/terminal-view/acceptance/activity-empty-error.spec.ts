import { of, throwError } from 'rxjs';
import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: actividad vacía o fallida', () => {
  it('comunica el error de actividad sin impedir abrir archivos y se recupera al reintentar', async () => {
    const getActivity = jasmine.createSpy().and.returnValue(throwError(() => new Error('sin conexión')));
    const activity = { getActivity, subscribeEvents: () => of() };
    const { fixture, http } = await setupTerminalView(activity);
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path: 'a.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'a.md', content: '# Hola', version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[data-testid="file-markdown"]')?.textContent).toContain('Hola');
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No se pudo cargar la actividad');
    getActivity.and.returnValue(of({ events: [], dropped: 0 }));
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-retry"]')!.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('No hay actividad de agentes');
    expect(page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')).not.toBeNull();
    fixture.destroy();
  });
});
