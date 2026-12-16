import { TestBed } from '@angular/core/testing';
import { ToastService } from '../../shared/toast/toast.service';
import { Observable, Subject, of, throwError } from 'rxjs';

import type { ViewerEvent } from '../../intents/models/intent-view.models';
import type { ApprovalHistory, ApprovalView } from '../models/approval-view.models';
import { ApprovalsDataService } from './approvals-data.service';
import { ApprovalsStateService } from './approvals-state.service';

function pendingApproval(id: string, documentPath = 'aidlc/plan.md'): ApprovalView {
  return {
    id,
    stage: 'code-generation',
    title: `Aprobación ${id}`,
    documentPath,
    decision: '',
    date: '',
    intent: '261204-adopcion-aidlc',
    workspace: 'C:\\proyectos\\visor\\aidlc',
  };
}

function decidedApproval(id: string, decision: string, date: string): ApprovalView {
  return {
    id,
    stage: 'code-generation',
    title: `Decisión ${id}`,
    documentPath: '',
    decision,
    date,
    intent: '261204-adopcion-aidlc',
    workspace: 'C:\\proyectos\\visor\\aidlc',
  };
}

describe('ApprovalsStateService', () => {
  let state: ApprovalsStateService;
  let events$: Subject<ViewerEvent>;
  let pending$: Observable<ApprovalView[]>;
  let history$: (limit: number, offset: number) => Observable<ApprovalHistory>;
  let pendingCalls: number;
  let showToast: jasmine.Spy;
  let historyCalls: Array<{ limit: number; offset: number }>;

  beforeEach(() => {
    jasmine.clock().install();
    events$ = new Subject<ViewerEvent>();
    pending$ = of([pendingApproval('a1')]);
    history$ = () => of({ approvals: [decidedApproval('h1', 'approved', '2026-12-05T10:00:00.000Z')], total: 1 });
    pendingCalls = 0;
    showToast = jasmine.createSpy('show');
    historyCalls = [];

    TestBed.configureTestingModule({
      providers: [
        { provide: ToastService, useValue: { show: showToast } },
        {
          provide: ApprovalsDataService,
          useValue: {
            getPendingApprovals: () => {
              pendingCalls += 1;
              return pending$;
            },
            getApprovalHistory: (limit: number, offset: number) => {
              historyCalls.push({ limit, offset });
              return history$(limit, offset);
            },
            subscribeEvents: () => events$.asObservable(),
          },
        },
      ],
    });
    state = TestBed.inject(ApprovalsStateService);
  });

  it('avisa una vez por una nueva aprobación externa recibida en segundo plano', () => {
    const existing = { ...pendingApproval('a1'), readOnly: true };
    const incoming = { ...pendingApproval('a2'), readOnly: true };
    pending$ = of([existing]);
    state.load();
    expect(showToast).not.toHaveBeenCalled();

    pending$ = of([existing, incoming]);
    events$.next({ type: 'sync' });
    events$.next({ type: 'change' });
    jasmine.clock().tick(200);
    expect(showToast).toHaveBeenCalledOnceWith('warning', 'Nueva aprobación pendiente: Aprobación a2');

    state.refresh();
    expect(showToast.calls.count()).toBe(1);
    expect(historyCalls.length).toBe(0);
  });

  afterEach(() => {
    events$.complete();
    jasmine.clock().uninstall();
  });

  it('carga las pendientes una vez y difiere el historial hasta abrir su vista', () => {
    state.load();
    state.load();
    expect(pendingCalls).toBe(1);
    expect(historyCalls).toEqual([]);
    state.openHistory();

    expect(state.pending().length).toBe(1);
    expect(state.pendingStatus()).toBe('success');
    expect(state.history().length).toBe(1);
    expect(state.historyStatus()).toBe('success');
    expect(state.historyTotal()).toBe(1);
    expect(historyCalls).toEqual([{ limit: 100, offset: 0 }]);
    state.closeHistory();
    state.openHistory();
    expect(pendingCalls).toBe(1);
    expect(historyCalls.length).toBe(1);
  });

  it('el fallo de las pendientes no bloquea el historial', () => {
    pending$ = throwError(() => new Error('fallo de red'));

    state.openHistory();

    expect(state.pendingStatus()).toBe('error');
    expect(state.pendingError()).toContain('fallo de red');
    expect(state.historyStatus()).toBe('success');
    expect(state.history().length).toBe(1);
  });

  it('el fallo del historial no bloquea las pendientes', () => {
    history$ = () => throwError(() => new Error('historial caído'));

    state.openHistory();

    expect(state.historyStatus()).toBe('error');
    expect(state.historyError()).toContain('historial caído');
    expect(state.pendingStatus()).toBe('success');
    expect(state.pending().length).toBe(1);
  });

  it('ignora la salida de la terminal, las notificaciones y el snapshot inicial', () => {
    state.openHistory();
    events$.next({ type: 'snapshot' });
    events$.next({ type: 'notify' });
    for (let i = 0; i < 10; i++) events$.next({ type: 'agent' });
    jasmine.clock().tick(200);

    expect(pendingCalls).toBe(1);
    expect(historyCalls.length).toBe(1);
  });

  it('agrupa los eventos relevantes y difiere el refresco del historial fuera de su vista', () => {
    state.openHistory();
    const pendingBefore = pendingCalls;
    const historyBefore = historyCalls.length;

    events$.next({ type: 'decision' });
    events$.next({ type: 'sync' });
    events$.next({ type: 'change' });
    jasmine.clock().tick(200);

    expect(pendingCalls).toBe(pendingBefore + 1);
    expect(historyCalls.length).toBe(historyBefore + 1);
    state.closeHistory();
    events$.next({ type: 'decision' });
    jasmine.clock().tick(200);
    expect(pendingCalls).toBe(pendingBefore + 2);
    expect(historyCalls.length).toBe(historyBefore + 1);
    state.openHistory();
    expect(historyCalls.length).toBe(historyBefore + 2);
  });

  it('loadMoreHistory pide la siguiente página y conserva el tramo cargado', () => {
    history$ = (limit: number, offset: number) =>
      offset === 0
        ? of({ approvals: [decidedApproval('h1', 'approved', '2026-12-05T10:00:00.000Z')], total: 3 })
        : of({ approvals: [decidedApproval('h2', 'rejected', '2026-12-04T09:00:00.000Z')], total: 3 });

    state.openHistory();
    expect(state.history().length).toBe(1);
    expect(state.hasMoreHistory()).toBeTrue();
    expect(state.historyStatus()).toBe('partial');

    state.loadMoreHistory();

    expect(state.history().length).toBe(2);
    expect(state.history()[0].id).toBe('h1');
    expect(state.history()[1].id).toBe('h2');
    expect(historyCalls[1]).toEqual({ limit: 100, offset: 1 });
    expect(state.hasMoreHistory()).toBeTrue();
  });

  it('no pide más páginas cuando el historial ya está completo', () => {
    state.openHistory();

    state.loadMoreHistory();

    expect(historyCalls.length).toBe(1);
    expect(state.history().length).toBe(1);
  });

  it('un refresco que falla conserva el contenido ya visible', () => {
    state.load();
    pending$ = throwError(() => new Error('fallo de red'));

    state.refresh();

    expect(state.pending().length).toBe(1);
    expect(state.pendingStatus()).toBe('success');
  });
});
