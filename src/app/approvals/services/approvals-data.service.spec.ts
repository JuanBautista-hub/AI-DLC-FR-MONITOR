import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ViewerProblemError } from '../../intents/services/viewer-data.service';
import type { ApprovalHistory, ApprovalView } from '../models/approval-view.models';
import { ApprovalsDataService } from './approvals-data.service';

describe('ApprovalsDataService', () => {
  let service: ApprovalsDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApprovalsDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('devuelve solo las aprobaciones pendientes de /api/approvals', () => {
    let result: ApprovalView[] | undefined;

    service.getPendingApprovals().subscribe((list) => {
      result = list;
    });

    const request = http.expectOne('/api/approvals');
    expect(request.request.method).toBe('GET');
    request.flush({
      approvals: [
        {
          id: 'a1',
          title: 'Aprobación del plan',
          stage: 'code-generation',
          status: 'pending',
          choices: ['Approve', 'Request Changes'],
          options: ['Approve', 'Request Changes'],
          documents: [
            { name: 'plan.md', label: 'Plan', path: 'aidlc/plan.md', unit: '' },
            { name: 'questions.md', label: 'Preguntas', path: 'aidlc/questions.md', unit: '' },
          ],
        },
        {
          id: 'a2',
          title: 'Aprobación de la etapa',
          stage: 'code-generation',
          status: 'approved',
          decidedAt: '2026-12-05T10:00:00.000Z',
        },
      ],
    });

    expect(result?.length).toBe(1);
    expect(result?.[0].id).toBe('a1');
    expect(result?.[0].title).toBe('Aprobación del plan');
    expect(result?.[0].stage).toBe('code-generation');
    expect(result?.[0].documentPath).toBe('aidlc/plan.md');
    const extended = result?.[0] as unknown as { documents: Array<{ path: string }>; choices: string[] };
    expect(extended.documents.map((document) => document.path)).toEqual(['aidlc/plan.md', 'aidlc/questions.md']);
    expect(extended.choices).toEqual(['Approve', 'Request Changes']);
  });

  it('pide el historial con limit y offset', () => {
    let result: ApprovalHistory | undefined;

    service.getApprovalHistory(100, 200).subscribe((history) => {
      result = history;
    });

    const request = http.expectOne(
      (candidate) =>
        candidate.url === '/api/approvals/history' &&
        candidate.params.get('limit') === '100' &&
        candidate.params.get('offset') === '200',
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      approvals: [
        {
          id: 'h1',
          title: 'Aprobación del plan',
          stage: 'code-generation',
          status: 'approved',
          decidedAt: '2026-12-05T10:00:00.000Z',
        },
      ],
      total: 5,
    });

    expect(result?.approvals.length).toBe(1);
    expect(result?.approvals[0].decision).toBe('approved');
    expect(result?.approvals[0].date).toBe('2026-12-05T10:00:00.000Z');
    expect(result?.total).toBe(5);
  });

  it('propaga el error como problema RFC 9457', () => {
    let received: unknown;

    service.getPendingApprovals().subscribe({
      error: (error: unknown) => {
        received = error;
      },
    });

    http
      .expectOne('/api/approvals')
      .flush(
        { type: 'about:blank', title: 'Aprobaciones no disponibles', status: 503 },
        { status: 503, statusText: 'Service Unavailable', headers: { 'Content-Type': 'application/problem+json' } },
      );

    expect(received instanceof ViewerProblemError).toBeTrue();
    expect((received as ViewerProblemError).problem.title).toBe('Aprobaciones no disponibles');
    expect((received as ViewerProblemError).problem.status).toBe(503);
  });

  it('tolera el formato legado { error } en los fallos', () => {
    let received: unknown;

    service.getApprovalHistory(100, 0).subscribe({
      error: (error: unknown) => {
        received = error;
      },
    });

    http
      .expectOne((candidate) => candidate.url === '/api/approvals/history')
      .flush({ error: 'historial no disponible' }, { status: 404, statusText: 'Not Found' });

    expect(received instanceof ViewerProblemError).toBeTrue();
    expect((received as ViewerProblemError).problem.title).toBe('historial no disponible');
    expect((received as ViewerProblemError).problem.status).toBe(404);
  });
});
