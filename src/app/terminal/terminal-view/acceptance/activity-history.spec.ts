import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ActivityDataService } from '../../../activity/services/activity-data.service';
import { TerminalAgentsComponent } from '../terminal-agents.component';

describe('aceptación: actividad histórica de agentes', () => {
  it('la identifica como histórica desde el resumen minimizado y recupera el espacio al minimizar', () => {
    TestBed.configureTestingModule({
      imports: [TerminalAgentsComponent],
      providers: [
        {
          provide: ActivityDataService,
          useValue: {
            getActivity: () =>
              of({
                events: [
                  {
                    id: '1',
                    actor: 'aidlc-developer-agent',
                    event: 'STAGE_COMPLETED',
                    stage: 'code-generation',
                    timestamp: '2026-12-16T10:00:00Z',
                  },
                ],
                dropped: 0,
              }),
            subscribeEvents: () => of(),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TerminalAgentsComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const toggle = page.querySelector<HTMLButtonElement>('[data-testid="terminal-agents-toggle"]')!;
    expect(page.querySelector('[data-testid="terminal-agents-count"]')?.textContent).toContain(
      '1 con actividad histórica',
    );
    expect(page.querySelector('#terminal-agents-detail')).toBeNull();
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(page.querySelector('#terminal-agents-detail')?.textContent).toContain(
      'La auditoría no confirma si los agentes siguen ejecutándose.',
    );
    expect(page.textContent).toContain('aidlc-developer-agent');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(page.querySelector('#terminal-agents-detail')).toBeNull();
    fixture.destroy();
  });
});
