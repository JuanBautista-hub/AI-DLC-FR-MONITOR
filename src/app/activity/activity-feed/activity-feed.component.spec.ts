import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ViewStatus } from '../../intents/models/intent-view.models';
import type { ActivityEventView } from '../models/activity-view.models';
import { ActivityFeedComponent } from './activity-feed.component';

function event(
  id: string,
  eventName: string,
  actor: string,
  time = '2026-12-05T10:00:00.000Z',
): ActivityEventView {
  return {
    id,
    timestamp: time,
    event: eventName,
    stage: 'code-generation',
    actor,
  };
}

describe('ActivityFeedComponent', () => {
  let fixture: ComponentFixture<ActivityFeedComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  function setStatus(status: ViewStatus): void {
    fixture.componentRef.setInput('status', status);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActivityFeedComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ActivityFeedComponent);
  });

  it('muestra el estado de carga', () => {
    setStatus('loading');
    fixture.detectChanges();
    expect(find('activity-feed-loading')).not.toBeNull();
  });

  it('muestra un estado vacío claro cuando el audit no tiene eventos', () => {
    setStatus('empty');
    fixture.detectChanges();
    expect(find('activity-feed-empty')?.textContent).toContain('Sin actividad');
  });

  it('muestra el error y permite reintentar', () => {
    setStatus('error');
    fixture.componentRef.setInput('error', 'No se pudo cargar la actividad');
    fixture.detectChanges();

    expect(find('activity-feed-error')?.textContent).toContain('No se pudo cargar la actividad');

    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    find('activity-feed-retry')?.click();
    expect(retry).toHaveBeenCalled();
  });

  it('muestra cada evento con su actor, su hora y su etapa', () => {
    setStatus('success');
    fixture.componentRef.setInput('events', [
      event('a1', 'STAGE_COMPLETED', 'developer-agent'),
      event('a2', 'REVIEW_REQUESTED', 'architect-agent', '2026-12-05T10:05:00.000Z'),
    ]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="activity-feed-event"]');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('developer-agent');
    expect(items[0].textContent).toContain('10:00:00');
    expect(items[1].textContent).toContain('architect-agent');
    expect(items[1].textContent).toContain('code-generation');
    expect(find('activity-feed')?.getAttribute('aria-live')).toBe('polite');
  });

  it('marca un actor ausente como sistema sin romper el feed', () => {
    setStatus('success');
    fixture.componentRef.setInput('events', [event('a1', 'STAGE_COMPLETED', '')]);
    fixture.detectChanges();

    expect(find('activity-event-actor')?.textContent).toContain('sistema');
  });

  it('muestra el aviso parcial y mantiene los eventos legibles', () => {
    setStatus('partial');
    fixture.componentRef.setInput('events', [event('a1', 'STAGE_COMPLETED', 'developer-agent')]);
    fixture.detectChanges();

    expect(find('activity-feed-partial')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="activity-feed-event"]').length).toBe(1);
  });
});
