import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: controles de ruta y terminal', () => {
  it('copia la ruta completa con un control accesible por teclado y solicita el modo de terminal mostrando errores', async () => {
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    const project = 'C:\\proyectos\\ruta muy extensa\\proyecto';
    http.expectOne('/api/overview?edited=1').flush({ token: 'viewer-token', project, editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const copy = page.querySelector<HTMLButtonElement>('[aria-label="Copiar ruta"]')!;
    expect(copy.tagName).toBe('BUTTON');
    expect(copy.type).toBe('button');
    expect(copy.disabled).toBeFalse();
    copy.focus();
    expect(document.activeElement).toBe(copy);
    const write = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
    copy.click();
    await fixture.whenStable();
    expect(write).toHaveBeenCalledWith(project);
    const toggle = page.querySelector<HTMLButtonElement>('[data-testid="windows-terminal-toggle"]')!;
    expect(toggle.getAttribute('aria-label')).toBe('Abrir terminal');
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
    toggle.click();
    fixture.detectChanges();
    const tab = page.querySelector<HTMLButtonElement>('[data-testid="windows-terminal-tab"]')!;
    expect(tab.disabled).toBeFalse();
    tab.click();
    fixture.detectChanges();
    const request = http.expectOne({ method: 'POST', url: '/api/windows-terminal' });
    expect(request.request.body).toEqual({ mode: 'tab' });
    request.flush({ detail: 'Windows Terminal no está instalado.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="windows-terminal-error"]')?.textContent).toContain(
      'Windows Terminal no está instalado.',
    );
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fixture.destroy();
  });
});
