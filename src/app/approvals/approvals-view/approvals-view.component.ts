import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { DocumentViewerComponent } from '../../document/document-viewer/document-viewer.component';
import { ApprovalHistoryComponent } from '../approval-history/approval-history.component';
import { ApprovalsPanelComponent } from '../approvals-panel/approvals-panel.component';
import { ApprovalsStateService } from '../services/approvals-state.service';

/**
 * Vista de aprobaciones (ruta `/approvals`, US3.1 y US3.2). Sede del panel de
 * pendientes, del historial de decisiones y del visor de documento de U2
 * (contrato C4): abrir un documento no bloquea las dos listas, porque cada
 * lista tiene su propio ciclo de carga y error.
 */
@Component({
  selector: 'app-approvals-view',
  standalone: true,
  imports: [ApprovalsPanelComponent, ApprovalHistoryComponent, DocumentViewerComponent],
  template: `
    <div
      data-testid="approvals-view"
      class="approvals-layout h-full min-h-0 grid grid-cols-[minmax(280px,30%)_minmax(0,70%)] gap-4 p-4 max-[800px]:flex max-[800px]:flex-col max-[800px]:overflow-auto"
    >
      <div class="approvals-sidebar min-h-0 overflow-auto flex flex-col gap-4 max-[800px]:overflow-visible">
        <section class="flex flex-col gap-2 min-h-0">
          <h2 class="text-[11px] font-semibold uppercase tracking-widest text-dim">Aprobaciones pendientes</h2>
          <app-approvals-panel
            [approvals]="state.pending()"
            [status]="state.pendingStatus()"
            [error]="state.pendingError()"
            (retry)="state.refresh()"
            (openDocument)="openDocument($event)"
          />
        </section>

        <section class="flex flex-col gap-2 min-h-0">
          <h2 class="text-[11px] font-semibold uppercase tracking-widest text-dim">Historial de decisiones</h2>
          <app-approval-history
            [decisions]="state.history()"
            [status]="state.historyStatus()"
            [error]="state.historyError()"
            [total]="state.historyTotal()"
            [hasMore]="state.hasMoreHistory()"
            (loadMore)="state.loadMoreHistory()"
          />
        </section>
      </div>

      <section
        data-testid="approvals-document-panel"
        class="approvals-document-panel min-w-0 min-h-0 overflow-auto max-[800px]:order-first max-[800px]:overflow-visible"
      >
        @if (documentPath()) {
          <app-document-viewer
            data-testid="approvals-view-document"
            [path]="documentPath()"
            closeLabel="Volver a aprobaciones"
            (closed)="closeDocument()"
          />
        } @else {
          <div
            class="approvals-placeholder flex flex-col items-center justify-center min-h-56 gap-3 border border-dashed border-[#cbd5e1] rounded-xl text-[#64748b] text-center p-4"
          >
            <i class="fa-regular fa-file-lines text-[1.75rem]" aria-hidden="true"></i>
            <p>Selecciona «Ver documento» en una aprobación para revisarlo aquí.</p>
          </div>
        }
      </section>
    </div>
  `,
})
export class ApprovalsViewComponent implements OnInit, OnDestroy {
  protected readonly state = inject(ApprovalsStateService);
  protected readonly documentPath = signal('');

  ngOnInit(): void {
    this.state.openHistory();
  }

  ngOnDestroy(): void {
    this.state.closeHistory();
  }

  /** Abre el documento de una aprobación en el visor de U2 (C4). */
  protected openDocument(path: string): void {
    this.documentPath.set(path);
  }

  /** Cierra el documento abierto; las dos listas siguen visibles. */
  protected closeDocument(): void {
    this.documentPath.set('');
  }
}
