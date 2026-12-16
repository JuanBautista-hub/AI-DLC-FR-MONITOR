import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ViewStatus } from '../../intents/models/intent-view.models';
import type { ApprovalView } from '../models/approval-view.models';
import { ApprovalsStateService } from '../services/approvals-state.service';
import { ApprovalsViewComponent } from './approvals-view.component';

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

describe('ApprovalsViewComponent', () => {
  let fixture: ComponentFixture<ApprovalsViewComponent>;
  let pendingStatus: ViewStatus;
  let pendingError: string | null;
  let load: jasmine.Spy;
  let refresh: jasmine.Spy;
  let loadMoreHistory: jasmine.Spy;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    pendingStatus = 'success';
    pendingError = null;
    load = jasmine.createSpy('load');
    refresh = jasmine.createSpy('refresh');
    loadMoreHistory = jasmine.createSpy('loadMoreHistory');

    await TestBed.configureTestingModule({
      imports: [ApprovalsViewComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ApprovalsStateService,
          useValue: {
            pending: () => [pendingApproval('a1')],
            pendingStatus: () => pendingStatus,
            pendingError: () => pendingError,
            history: () => [],
            historyTotal: () => 0,
            historyStatus: () => 'empty',
            historyError: () => null,
            hasMoreHistory: () => false,
            openHistory: load,
            closeHistory: () => {},
            refresh,
            loadMoreHistory,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ApprovalsViewComponent);
  });

  it('carga el estado de las aprobaciones al abrir la vista', () => {
    fixture.detectChanges();

    expect(load).toHaveBeenCalled();
  });

  it('muestra a la vez el panel de pendientes y el historial', () => {
    fixture.detectChanges();

    expect(find('approvals-panel')).not.toBeNull();
    expect(find('approval-history')).not.toBeNull();
  });

  it('abre el documento de una aprobación sin bloquear las dos listas', () => {
    fixture.detectChanges();

    find('approvals-panel-view-document')?.click();
    fixture.detectChanges();

    expect(find('approvals-view-document')).not.toBeNull();
    expect(find('approvals-panel')).not.toBeNull();
    expect(find('approval-history')).not.toBeNull();
    expect(find('approvals-document-panel')?.contains(find('approvals-view-document'))).toBeTrue();
    expect(find('approvals-view-document')?.querySelector('[data-testid="document-close"]')?.textContent).toContain(
      'Volver a aprobaciones',
    );
  });

  it('cierra el documento abierto', () => {
    fixture.detectChanges();
    find('approvals-panel-view-document')?.click();
    fixture.detectChanges();

    find('document-close')?.click();
    fixture.detectChanges();

    expect(find('approvals-view-document')).toBeNull();
    expect(find('approvals-panel')).not.toBeNull();
  });

  it('reintenta la carga desde el panel de pendientes', () => {
    pendingStatus = 'error';
    pendingError = 'No se pudieron cargar las aprobaciones';
    fixture.detectChanges();

    find('approvals-panel-retry')?.click();

    expect(refresh).toHaveBeenCalled();
  });
});
