import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import type { ActivityFeed } from '../models/activity-view.models';
import { ActivityDataService } from './activity-data.service';

describe('ActivityDataService', () => {
  let service: ActivityDataService;
  let http: HttpTestingController;
  let viewer: { subscribeEvents: jasmine.Spy };

  beforeEach(() => {
    viewer = { subscribeEvents: jasmine.createSpy('subscribeEvents').and.returnValue(of({ type: 'sync' })) };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ViewerDataService, useValue: viewer },
      ],
    });
    service = TestBed.inject(ActivityDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('adapta el feed del audit con actor y hora', () => {
    let feed: ActivityFeed | undefined;
    service.getActivity().subscribe((value) => (feed = value));

    const request = http.expectOne('/api/activity');
    request.flush([
      {
        id: 'a1',
        timestamp: '2026-12-05T10:00:00.000Z',
        event: 'STAGE_COMPLETED',
        stage: 'code-generation',
        actor: 'developer-agent',
      },
    ]);

    expect(feed?.events.length).toBe(1);
    expect(feed?.events[0].actor).toBe('developer-agent');
    expect(feed?.dropped).toBe(0);
  });

  it('usa /api/notifications cuando /api/activity no está disponible', () => {
    let feed: ActivityFeed | undefined;
    service.getActivity().subscribe((value) => (feed = value));

    http.expectOne('/api/activity').flush(
      { title: 'no encontrado', status: 404 },
      { status: 404, statusText: 'Not Found' },
    );
    http.expectOne('/api/notifications').flush({
      notifications: [
        { id: 'n1', message: 'Plan aprobado', time: '2026-12-05T10:00:00.000Z', source: 'aidlc' },
      ],
    });

    expect(feed?.events.length).toBe(1);
    expect(feed?.events[0].event).toBe('Plan aprobado');
    expect(feed?.events[0].actor).toBe('aidlc');
  });

  it('propaga el error como problema RFC 9457', () => {
    let failure: unknown;
    service.getActivity().subscribe({ error: (error: unknown) => (failure = error) });

    const request = http.expectOne('/api/activity');
    request.flush(
      { title: 'Actividad no disponible', status: 503 },
      { status: 503, statusText: 'Service Unavailable' },
    );

    expect(failure instanceof ViewerProblemError).toBe(true);
    expect((failure as ViewerProblemError).problem.title).toBe('Actividad no disponible');
  });

  it('delega la suscripción SSE en el servicio de U1', () => {
    service.subscribeEvents().subscribe();

    expect(viewer.subscribeEvents).toHaveBeenCalled();
  });
});
