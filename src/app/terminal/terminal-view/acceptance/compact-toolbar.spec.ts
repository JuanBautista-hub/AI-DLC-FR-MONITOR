import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: franja compacta de agentes y terminal', () => {
  it('comparte una fila compacta con controles de icono accesibles sin etiquetas innecesarias', async () => {
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'C:\\proyectos\\ejemplo',
      editedFiles: [],
    });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const row = page.querySelector<HTMLElement>('[data-testid="terminal-toolbar"]')!;
    expect(row).not.toBeNull();
    expect(row.querySelector('app-terminal-agents')).not.toBeNull();
    expect(row.querySelector('[data-testid="terminal-divider"]')).not.toBeNull();
    expect(row.querySelector('[data-testid="terminal-path"]')).toBeNull();
    const terminal = row.querySelector<HTMLElement>('[aria-label="Terminal"]')!;
    expect(terminal.classList.contains('ml-auto')).toBeTrue();
    const visibleButtons = Array.from(row.querySelectorAll<HTMLButtonElement>('button')).filter(
      (button) => !button.closest('[hidden]'),
    );
    expect(visibleButtons.length).toBeGreaterThan(0);
    for (const button of visibleButtons) {
      expect(button.textContent?.trim()).withContext(button.outerHTML).toBe('');
      expect(button.getAttribute('aria-label')).toBeTruthy();
    }
    expect(row.textContent).not.toContain('Sesión externa');
    expect(row.textContent).not.toContain('Windows Terminal');
    fixture.destroy();
  });
});
