import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AppShellComponent } from '../app-shell/app-shell.component';
import { WorkspaceViewComponent } from '../workspace/workspace-view/workspace-view.component';
import { ViewerDataService } from '../intents/services/viewer-data.service';
import { VersionHistoryClient } from '../workspace/services/version-history-client.service';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';
import { AiActionsService } from './ai-actions.service';

@Component({
  imports: [WorkspaceViewComponent],
  template: '<aidlc-workspace-view path="spaces/default/intents/demo/memory.md" />',
})
class DocumentRoute {}

/** Recorrido integrado real en Chrome; no sustituye una prueba E2E del servidor. */
describe('U6: recorrido de documento y asistente en Chrome', () => {
  it('salta al encabezado durante 5 segundos de SSE incremental a 1024 px', async () => {
    const contextFrame = window.frameElement as HTMLElement | null;
    const previousFrameStyle = contextFrame?.getAttribute('style');
    if (contextFrame) contextFrame.style.cssText = 'position:fixed;inset:0;width:1024px;height:768px;border:0';
    const lines = Array.from({ length: 500 }, (_, i) =>
      i % 10 === 0 ? `## Sección ${i + 1}` : `Contenido determinista ${i + 1}`,
    ).join('\n');
    TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([{ path: 'document', component: DocumentRoute }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ViewerDataService,
          useValue: {
            getDocument: () => of({ path: 'spaces/default/intents/demo/memory.md', content: lines, kind: 'markdown' }),
            getIntentState: () => of({ id: 'demo', stages: [], activeStage: '' }),
            getStageFiles: () => of([]),
          },
        },
        { provide: VersionHistoryClient, useValue: { history: () => of({ branch: null, versions: [], meta: {} }) } },
        { provide: ApprovalsStateService, useValue: { pending: signal([]), load: () => {} } },
      ],
    });
    const fixture = TestBed.createComponent(AppShellComponent);
    let stream!: ReadableStreamDefaultController<Uint8Array>;
    spyOn(window, 'fetch').and.callFake(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              stream = controller;
            },
          }),
        ),
    );
    const emit = (event: object) => stream.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    try {
      await TestBed.inject(Router).navigateByUrl('/document');
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const index =
        page.querySelector<HTMLButtonElement>('[data-testid="outline-item-sección-401"]') ??
        Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid^="outline-item-"]')).find(
          (button) => button.textContent?.trim() === 'Sección 401',
        )!;
      expect(index).toBeTruthy();
      const blockTrigger = page.querySelector<HTMLButtonElement>('[data-testid="block-trigger"]')!;
      blockTrigger.focus();
      blockTrigger.click();
      fixture.detectChanges();
      const summarize = page.querySelector<HTMLButtonElement>('[data-testid="block-summarize"]')!;
      summarize.focus();
      summarize.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const http = TestBed.inject(HttpTestingController);
      http.expectOne('/api/ai/config').flush({ config: { provider: 'local', model: 'm', baseUrl: '', providers: [] } });
      http.expectOne('/api/overview').flush({ token: 'FICTICIO', space: 'default' });
      http.expectOne('/api/ls?path=spaces/default').flush({ items: [] });
      await pause(0);
      fixture.detectChanges();
      emit({ type: 'start', provider: 'local', model: 'm', files: [] });
      const started = performance.now();
      const fragments = Array.from({ length: 50 }, async (_, i) => {
        await pause((i + 1) * 100);
        emit({ type: 'delta', text: 'x'.repeat(256) });
        await pause(20);
        fixture.detectChanges();
      });
      await pause(1000);
      const sawIncremental = !!page.querySelector('[data-role="assistant"] p')?.textContent?.includes('x');
      expect(page.querySelector('[data-testid="ai-status"]')?.textContent).toContain('Generando');
      // El teclado puede navegar por el índice con el flotante minimizado sin cancelar.
      page.querySelector<HTMLButtonElement>('[aria-label="Minimizar asistente"]')!.click();
      fixture.detectChanges();
      expect(document.activeElement).toBe(summarize);
      const indicated = performance.now();
      index.focus();
      index.click();
      fixture.detectChanges();
      const target = Array.from(page.querySelectorAll<HTMLElement>('h2')).find(
        (heading) => heading.textContent === 'Sección 401',
      )!;
      const visible = () => {
        const rect = target.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= window.innerHeight;
      };
      while (!visible() && performance.now() - indicated < 2900) await pause(16);
      const latency = performance.now() - indicated;
      expect(visible()).toBeTrue();
      expect(document.activeElement).toBe(index);
      expect(TestBed.inject(AiActionsService).active()).toBeTrue();
      await Promise.all(fragments);
      emit({ type: 'done' });
      stream.close();
      await pause(0);
      fixture.detectChanges();
      expect(window.innerWidth).toBe(1024);
      expect(latency).toBeLessThan(3000);
      expect(sawIncremental).toBeTrue();
      expect(TestBed.inject(AiActionsService).pendingIntent()?.status).toBe('done');
      expect(page.querySelector('[data-role="assistant"] p')?.textContent?.length).toBe(12800);
      console.info(
        `U6 rendimiento: viewport=${window.innerWidth}, líneas=500, fragmentos=50x256/100ms, salto=${latency.toFixed(1)}ms, duración=${(performance.now() - started).toFixed(1)}ms`,
      );
      http
        .match('/api/workspaces')
        .forEach((request) =>
          request.flush({ project: null, root: null, space: 'default', active: null, workspaces: [] }),
        );
      http.verify();
    } finally {
      fixture.destroy();
      if (contextFrame) {
        if (previousFrameStyle === null) contextFrame.removeAttribute('style');
        else contextFrame.setAttribute('style', previousFrameStyle!);
      }
    }
  }, 15000);
});
