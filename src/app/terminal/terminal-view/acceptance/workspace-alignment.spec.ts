import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: alineación superior del espacio de trabajo', () => {
  it('coloca el cambio de espacio y la franja en la fila superior sin título ni subtítulo visibles', async () => {
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'p', editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const top = page.querySelector<HTMLElement>('[data-testid="terminal-top-row"]')!;
    const change = top.querySelector<HTMLButtonElement>('[aria-label="Cambiar espacio de trabajo"]')!;
    expect(change.textContent?.trim()).toBe('');
    expect(top.querySelector('[data-testid="terminal-toolbar"]')).not.toBeNull();
    const heading = page.querySelector<HTMLElement>('#terminal-heading')!;
    expect(heading.classList.contains('sr-only')).toBeTrue();
    expect(heading.textContent?.trim()).toBe('Terminal y archivos');
    expect(page.textContent).not.toContain('Terminal externa y exploración de archivos asistida por IA');
    const pathRow = page.querySelector<HTMLElement>('[data-testid="terminal-path-row"]')!;
    expect(Boolean(top.compareDocumentPosition(pathRow) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTrue();
    fixture.destroy();
  });
});
