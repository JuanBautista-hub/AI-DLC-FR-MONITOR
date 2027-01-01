import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TerminalFeedbackComponent } from './terminal-feedback.component';
import { TERMINAL_COPY, type TerminalProblem } from './terminal-api.models';

describe('TerminalFeedbackComponent', () => {
  let fixture: ComponentFixture<TerminalFeedbackComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TerminalFeedbackComponent] }).compileComponents();
    fixture = TestBed.createComponent(TerminalFeedbackComponent);
    page = fixture.nativeElement;
  });

  afterEach(() => {
    fixture.destroy();
  });

  function setProblem(problem: TerminalProblem | null): void {
    fixture.componentRef.setInput('problem', problem);
    fixture.detectChanges();
  }

  it('muestra la alerta role=alert con icono, copy exacto y botón Elegir lanzador en allowlist', () => {
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    setProblem({ type: 'allowlist', message: TERMINAL_COPY.allowlist, status: 400 });
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert).not.toBeNull();
    expect(alert.getAttribute('data-testid')).toBe('terminal-alert');
    const icon = alert.querySelector('i');
    expect(icon?.classList.contains('fa-triangle-exclamation')).toBeTrue();
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(alert.textContent).toContain(TERMINAL_COPY.allowlist);
    const button = alert.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(button.textContent?.trim()).toBe(TERMINAL_COPY.chooseLauncher);
    button.click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('usa Reintentar en connection y session-start, y no muestra acción en unknown', () => {
    setProblem({ type: 'connection', message: TERMINAL_COPY.connection, status: 0 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    setProblem({ type: 'session-start', message: TERMINAL_COPY.sessionStart, status: 501 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    setProblem({ type: 'unknown', message: TERMINAL_COPY.unknown, status: 500 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')).toBeNull();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(TERMINAL_COPY.unknown);
    expect(retry).not.toHaveBeenCalled();
  });

  it('muestra confirmaciones breves en región aria-live polite sin role=alert', () => {
    fixture.componentRef.setInput('toast', 'Respuesta enviada: Approve');
    fixture.detectChanges();
    const toast = page.querySelector('[data-testid="terminal-toast"]')!;
    expect(toast.getAttribute('aria-live')).toBe('polite');
    expect(toast.getAttribute('role')).toBe('status');
    expect(toast.textContent).toContain('Respuesta enviada: Approve');
    expect(page.querySelector('[role="alert"]')).toBeNull();
  });

  it('muestra el aviso de espera con role=status, aria-live polite y Reintentar', () => {
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    fixture.componentRef.setInput('slowNotice', TERMINAL_COPY.slowConnection);
    fixture.detectChanges();
    const notice = page.querySelector('[data-testid="terminal-slow-notice"]')!;
    expect(notice.getAttribute('role')).toBe('status');
    expect(notice.getAttribute('aria-live')).toBe('polite');
    expect(notice.textContent).toContain(TERMINAL_COPY.slowConnection);
    const action = notice.querySelector<HTMLButtonElement>('[data-testid="terminal-slow-action"]')!;
    expect(action.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    action.click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('no renderiza HTML crudo del mensaje de error', () => {
    setProblem({ type: 'unknown', message: '<img src="x" onerror="alert(1)"><b>crudo</b>', status: 500 });
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert.querySelector('img')).toBeNull();
    expect(alert.querySelector('b')).toBeNull();
    expect(alert.textContent).toContain('<img src="x" onerror="alert(1)"><b>crudo</b>');
  });

  it('usa Reintentar en los tipos aditivos state-load y metrics-load', () => {
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    setProblem({ type: 'state-load', message: 'No se pudo cargar el estado de la terminal.', status: 500 });
    expect(page.querySelector('[data-testid="terminal-alert-message"]')?.textContent).toContain(
      'No se pudo cargar el estado de la terminal.',
    );
    const stateAction = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(stateAction.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    stateAction.click();
    expect(retry).toHaveBeenCalledTimes(1);

    setProblem({ type: 'metrics-load', message: 'No se pudieron leer las métricas de CPU y RAM.', status: 200 });
    const metricsAction = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(metricsAction.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    metricsAction.click();
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it('conserva la acción base de U1 en allowlist, connection, session-start y unknown', () => {
    setProblem({ type: 'allowlist', message: TERMINAL_COPY.allowlist, status: 400 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(
      TERMINAL_COPY.chooseLauncher,
    );
    setProblem({ type: 'connection', message: TERMINAL_COPY.connection, status: 0 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    setProblem({ type: 'session-start', message: TERMINAL_COPY.sessionStart, status: 501 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    setProblem({ type: 'unknown', message: TERMINAL_COPY.unknown, status: 500 });
    expect(page.querySelector('[data-testid="terminal-alert-action"]')).toBeNull();
  });

  it('no mueve el foco ajeno al emitir retry y no renderiza nada sin estado', () => {
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.querySelector('[role="status"]')).toBeNull();

    const outside = document.createElement('button');
    outside.textContent = 'fuera';
    document.body.appendChild(outside);
    outside.focus();
    try {
      setProblem({ type: 'connection', message: TERMINAL_COPY.connection, status: 0 });
      page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!.click();
      expect(document.activeElement).toBe(outside);
    } finally {
      outside.remove();
    }
  });
});
