import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: ruta debajo de la franja compacta', () => {
  it('muestra la ruta abreviada con su copia debajo de la franja y la terminal al extremo derecho', async () => {
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    const project = 'C:\\proyectos\\ruta extensa\\proyecto';
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project, editedFiles: [] });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const toolbar = page.querySelector<HTMLElement>('[data-testid="terminal-toolbar"]')!;
    const pathRow = page.querySelector<HTMLElement>('[data-testid="terminal-path-row"]')!;
    expect(Boolean(toolbar.compareDocumentPosition(pathRow) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTrue();
    const path = pathRow.querySelector<HTMLElement>('[data-testid="terminal-path"]')!;
    expect(path.classList.contains('truncate')).toBeTrue();
    expect(path.getAttribute('title')).toBe(project);
    expect(pathRow.querySelector('[aria-label="Copiar ruta"]')).not.toBeNull();
    expect(toolbar.querySelector('[aria-label="Terminal"]')?.classList.contains('ml-auto')).toBeTrue();
    const workspace = page.querySelector<HTMLElement>('.terminal-file-workspace')!;
    expect(Boolean(pathRow.compareDocumentPosition(workspace) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTrue();
    fixture.destroy();
  });
});
