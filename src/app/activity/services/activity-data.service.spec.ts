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
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ViewerDataService, useValue: viewer }],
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

    http
      .expectOne('/api/activity')
      .flush(
        { type: '/problems/not-found', title: 'No encontrado', status: 404 },
        { status: 404, statusText: 'Not Found' },
      );
    http.expectOne('/api/notifications').flush({
      notifications: [{ id: 'n1', message: 'Plan aprobado', time: '2026-12-05T10:00:00.000Z', source: 'aidlc' }],
    });

    expect(feed?.events.length).toBe(1);
    expect(feed?.events[0].event).toBe('Plan aprobado');
    expect(feed?.events[0].actor).toBe('aidlc');
  });

  it('no recurre a /api/notifications cuando /api/activity responde', () => {
    let feed: ActivityFeed | undefined;
    service.getActivity().subscribe((value) => (feed = value));

    http.expectOne('/api/activity').flush([]);

    http.expectNone('/api/notifications');
    expect(feed?.events.length).toBe(0);
  });

  it('usa /api/notifications cuando el backend no está disponible', () => {
    let feed: ActivityFeed | undefined;
    let failure: unknown;
    service.getActivity().subscribe({
      next: (value) => (feed = value),
      error: (error: unknown) => (failure = error),
    });

    http
      .expectOne('/api/activity')
      .flush(
        { type: '/problems/internal-error', title: 'Error interno', status: 503 },
        { status: 503, statusText: 'Service Unavailable' },
      );
    http.expectOne('/api/notifications').flush({ notifications: [] });

    expect(failure).toBeUndefined();
    expect(feed?.events.length).toBe(0);
  });

  it('propaga el problema RFC 9457 sin recurrir a la reserva', () => {
    let failure: unknown;
    service.getActivity().subscribe({ error: (error: unknown) => (failure = error) });

    http
      .expectOne('/api/activity')
      .flush(
        { type: '/problems/origin-not-allowed', title: 'Origen no permitido', status: 403 },
        { status: 403, statusText: 'Forbidden' },
      );

    http.expectNone('/api/notifications');
    expect(failure instanceof ViewerProblemError).toBe(true);
    expect((failure as ViewerProblemError).problem.title).toBe('Origen no permitido');
  });

  it('propaga el error como problema RFC 9457', () => {
    let failure: unknown;
    service.getActivity().subscribe({ error: (error: unknown) => (failure = error) });

    const request = http.expectOne('/api/activity');
    request.flush(
      { type: '/problems/internal-error', title: 'Actividad no disponible', status: 500 },
      { status: 500, statusText: 'Internal Server Error' },
    );

    http.expectNone('/api/notifications');
    expect(failure instanceof ViewerProblemError).toBe(true);
    expect((failure as ViewerProblemError).problem.title).toBe('Actividad no disponible');
  });

  it('delega la suscripción SSE en el servicio de U1', () => {
    service.subscribeEvents().subscribe();

    expect(viewer.subscribeEvents).toHaveBeenCalled();
  });
});
