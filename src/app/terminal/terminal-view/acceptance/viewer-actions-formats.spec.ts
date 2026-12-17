import { AiActionsService } from '../../../ai/ai-actions.service';
import { TestBed } from '@angular/core/testing';
import { setupTerminalView } from './terminal-acceptance.harness';

describe('aceptación: acciones y formatos del visor', () => {
  it('mantiene edición, recarga, copia, zoom, pantalla completa, IA y lectura de formatos compatibles', async () => {
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    const content = '# Guía\n\nTexto de prueba con [referencia](../src/a.ts).';
    http.expectOne('/api/overview?edited=1').flush({
      token: 'local',
      project: 'p',
      gitEditedFiles: [{ path: 'docs/guia.md', editedAt: 1 }],
    });
    http.expectOne('/api/agent/file').flush({ path: 'docs/guia.md', content, version: '1' });
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    for (const id of ['file-edit', 'file-reload', 'file-copy', 'file-analyze', 'file-ask', 'viewer-fullscreen']) {
      expect(page.querySelector(`[data-testid="${id}"]`))
        .withContext(id)
        .not.toBeNull();
    }
    expect(page.querySelector('[aria-label="Zoom del visor"]')).not.toBeNull();
    page.querySelector<HTMLButtonElement>('[aria-label="Acercar"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[aria-label="Restablecer zoom (actual: 110%)"]')).not.toBeNull();
    page.querySelector<HTMLButtonElement>('[aria-label="Restablecer zoom (actual: 110%)"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[aria-label="Restablecer zoom (actual: 100%)"]')).not.toBeNull();
    const viewer = page.querySelector<HTMLElement>('.file-viewer')!;
    spyOn(viewer, 'requestFullscreen').and.returnValue(Promise.reject(new Error('no disponible')));
    spyOnProperty(document, 'fullscreenEnabled', 'get').and.returnValue(true);
    page.querySelector<HTMLButtonElement>('[data-testid="viewer-fullscreen"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(viewer.classList.contains('is-expanded')).toBeTrue();
    page.querySelector<HTMLButtonElement>('[data-testid="viewer-fullscreen"]')!.click();
    fixture.detectChanges();
    expect(viewer.classList.contains('is-expanded')).toBeFalse();
    const ai = spyOn(TestBed.inject(AiActionsService), 'request');
    page.querySelector<HTMLButtonElement>('[data-testid="file-analyze"]')!.click();
    expect(ai).toHaveBeenCalledWith({ kind: 'summarize', path: 'docs/guia.md', blockText: content });
    page.querySelector<HTMLButtonElement>('[data-testid="file-ask"]')!.click();
    expect(ai).toHaveBeenCalledWith({ kind: 'ask', path: 'docs/guia.md', blockText: content });
    const write = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
    page.querySelector<HTMLButtonElement>('[data-testid="file-copy"]')!.click();
    await fixture.whenStable();
    expect(write).toHaveBeenCalledWith('docs/guia.md');
    const modeButtons = page.querySelectorAll<HTMLButtonElement>('[aria-label="Modo de visualización"] button');
    modeButtons[1].click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-preview"]')?.textContent).toContain('# Guía');
    modeButtons[0].click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="file-markdown"] h1')?.textContent).toBe('Guía');
    page.querySelector<HTMLButtonElement>('[data-testid="file-edit"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector<HTMLTextAreaElement>('[data-testid="file-text"]')?.hidden).toBeFalse();
    fixture.destroy();
  });
});
