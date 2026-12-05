import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';

import type { ViewerEvent } from '../../intents/models/intent-view.models';
import { ToastService } from '../../shared/toast/toast.service';
import type { ActivityFeed } from '../models/activity-view.models';
import { ActivityDataService } from '../services/activity-data.service';
import { ActivityViewComponent } from './activity-view.component';

function feed(): ActivityFeed {
  return {
    events: [
      {
        id: 'a1',
        timestamp: '2026-12-05T10:00:00.000Z',
        event: 'STAGE_COMPLETED',
        stage: 'code-generation',
        actor: 'developer-agent',
      },
    ],
    dropped: 0,
  };
}

describe('ActivityViewComponent', () => {
  let fixture: ComponentFixture<ActivityViewComponent>;
  let getActivity: () => Observable<ActivityFeed>;
  let events$: Subject<ViewerEvent>;
  let toasts: { show: jasmine.Spy };

  beforeEach(async () => {
    events$ = new Subject<ViewerEvent>();
    toasts = { show: jasmine.createSpy('show') };
    getActivity = () => of(feed());

    await TestBed.configureTestingModule({
      imports: [ActivityViewComponent],
      providers: [
        {
          provide: ActivityDataService,
          useValue: {
            getActivity: () => getActivity(),
            subscribeEvents: () => events$.asObservable(),
          },
        },
        { provide: ToastService, useValue: toasts },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityViewComponent);
  });

  afterEach(() => {
    events$.complete();
  });

  it('carga el feed y muestra el actor y la hora de cada evento', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('developer-agent');
    expect(fixture.nativeElement.textContent).toContain('10:00:00');
  });

  it('antepone el evento SSE y muestra un toast notable', () => {
    fixture.detectChanges();

    events$.next({
      type: 'notify',
      notification: {
        id: 'n1',
        message: 'Etapa fallida: code-generation',
        level: 'error',
        time: '2026-12-05T10:10:00.000Z',
        source: 'aidlc',
      },
    });
    fixture.detectChanges();

    const first = fixture.nativeElement.querySelector('[data-testid="activity-feed-event"]');
    expect(first.textContent).toContain('Etapa fallida');
    expect(first.textContent).toContain('aidlc');
    expect(toasts.show).toHaveBeenCalledWith('error', 'Etapa fallida: code-generation');
  });

  it('muestra el error cuando el feed no se puede cargar', () => {
    getActivity = () => throwError(() => new Error('fallo de red'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('fallo de red');
  });
});
