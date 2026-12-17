import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ActivityDataService } from '../../activity/services/activity-data.service';
import { TerminalAgentsComponent } from './terminal-agents.component';

describe('TerminalAgentsComponent', () => {
  const events = new Subject<{ type: string }>();
  let getActivity: jasmine.Spy;

  beforeEach(() => {
    getActivity = jasmine.createSpy().and.returnValue(of({ events: [], dropped: 0 }));
    TestBed.configureTestingModule({
      imports: [TerminalAgentsComponent],
      providers: [{ provide: ActivityDataService, useValue: { getActivity, subscribeEvents: () => events } }],
    });
  });

  it('muestra la última actividad por agente sin afirmar que está ejecutándose', () => {
    getActivity.and.returnValue(
      of({
        events: [
          {
            id: '1',
            actor: 'aidlc-developer-agent',
            event: 'SUBAGENT_DISPATCHED',
            stage: 'code-generation',
            timestamp: '2026-12-16T10:00:00Z',
          },
          {
            id: '2',
            actor: 'aidlc-developer-agent',
            event: 'STAGE_COMPLETED',
            stage: 'code-generation',
            timestamp: '2026-12-16T11:00:00Z',
          },
          { id: '3', actor: 'sistema', event: 'STAGE_COMPLETED', stage: '', timestamp: '2026-12-16T12:00:00Z' },
        ],
        dropped: 0,
      }),
    );
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')!.click();
    fixture.detectChanges();
    expect(page.querySelectorAll('[data-testid="terminal-agent"]').length).toBe(1);
    expect(page.textContent).toContain('aidlc-developer-agent');
    expect(page.textContent).toContain('Etapa completada');
    expect(page.textContent).toContain('no confirma si los agentes siguen ejecutándose');
    fixture.destroy();
  });

  it('muestra el estado vacío y actualiza cuando cambia el audit', () => {
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="terminal-agents-toggle"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay actividad de agentes');
    events.next({ type: 'change' });
    expect(getActivity).toHaveBeenCalledTimes(2);
    fixture.destroy();
  });

  it('permite minimizar y volver a mostrar el detalle histórico', () => {
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const toggle = page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')!;
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(page.textContent).toContain('No hay actividad de agentes');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(page.textContent).not.toContain('No hay actividad de agentes');
    toggle.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('No hay actividad de agentes');
    fixture.destroy();
  });

  it('presenta el resumen compacto con contador histórico y detalle inicialmente minimizado', () => {
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const toggle = page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Mostrar actividad');
    expect(toggle.textContent?.trim()).toBe('');
    expect(page.querySelector('[data-testid="terminal-agents-count"]')?.textContent).toContain(
      '0 con actividad histórica',
    );
    expect(page.querySelector('[data-testid="terminal-agents-count"]')).not.toBeNull();
    expect(page.querySelector('section')?.classList.contains('rounded-lg')).toBeFalse();
    expect(page.querySelector('#terminal-agents-detail')).toBeNull();
    toggle.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('no confirma si los agentes siguen ejecutándose');
    fixture.destroy();
  });

  it('limita la altura del detalle histórico y permite desplazamiento interno y foco por teclado', () => {
    getActivity.and.returnValue(
      of({
        events: Array.from({ length: 12 }, (_, index) => ({
          id: String(index),
          actor: `aidlc-agente-${index}-agent`,
          event: 'STAGE_COMPLETED',
          stage: 'code-generation',
          timestamp: `2026-12-16T${String(index).padStart(2, '0')}:00:00Z`,
        })),
        dropped: 0,
      }),
    );
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')!.click();
    fixture.detectChanges();
    const detail = page.querySelector<HTMLElement>('#terminal-agents-detail')!;
    expect(detail.getAttribute('tabindex')).toBe('0');
    expect(getComputedStyle(detail).overflowY).toBe('auto');
    expect(getComputedStyle(detail).maxHeight).not.toBe('none');
    expect(detail.scrollHeight).toBeGreaterThan(detail.clientHeight);
    detail.focus();
    expect(document.activeElement).toBe(detail);
    detail.scrollTop = detail.scrollHeight;
    expect(detail.scrollTop + detail.clientHeight).toBeGreaterThanOrEqual(detail.scrollHeight - 1);
    fixture.destroy();
  });

  it('muestra el error y permite reintentar', () => {
    getActivity.and.returnValue(throwError(() => new Error('sin conexión')));
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="terminal-agents-toggle"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('No se pudo cargar');
    getActivity.and.returnValue(of({ events: [], dropped: 0 }));
    fixture.nativeElement.querySelector('[data-testid="terminal-agents-retry"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay actividad de agentes');
    fixture.destroy();
  });
});
