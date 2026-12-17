import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: desplazamiento de página y archivo largo en escritorio', () => {
  it('permite subir el panel inferior y llegar al final del documento en una ventana de escritorio', async () => {
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    const path = 'documento-largo.md';
    const content = Array.from(
      { length: 220 },
      (_, index) =>
        `## Sección ${index + 1}\n\nPárrafo ${index + 1} con contenido suficiente para una línea larga de lectura.`,
    ).join('\n\n');
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path, editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path, content, version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const workspace = page.querySelector<HTMLElement>('.terminal-file-workspace')!;
    const scroll = page.querySelector<HTMLElement>('[aria-label="Lectura Markdown"]')!;
    expect(scroll.tabIndex).toBe(0);
    expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
    scroll.scrollTop = scroll.scrollHeight;
    expect(scroll.scrollTop + scroll.clientHeight).toBeGreaterThanOrEqual(scroll.scrollHeight - 1);
    const last = scroll.querySelector<HTMLElement>('article > :last-child')!;
    expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(scroll.getBoundingClientRect().bottom + 1);
    if (matchMedia('(min-width: 64rem) and (min-height: 35rem)').matches) {
      expect(workspace.clientHeight).toBeGreaterThanOrEqual(384);
      const before = workspace.getBoundingClientRect().top;
      window.scrollTo(0, document.documentElement.scrollHeight);
      expect(window.scrollY).toBeGreaterThan(0);
      expect(workspace.getBoundingClientRect().top).toBeLessThan(before);
      window.scrollTo(0, 0);
      console.log(
        `FR9 escritorio: viewport=${window.innerWidth}x${window.innerHeight}, workspace=${workspace.clientWidth}x${workspace.clientHeight}, areaVisible=${scroll.clientHeight}px`,
      );
    }
    scroll.focus();
    expect(document.activeElement).toBe(scroll);
    fixture.destroy();
  });
});
