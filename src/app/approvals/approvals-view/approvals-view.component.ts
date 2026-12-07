import { Component, OnInit, inject, signal } from '@angular/core';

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
    <div data-testid="approvals-view" class="h-full min-h-0 overflow-auto p-4 flex flex-col gap-4">
      <div class="grid gap-4 lg:grid-cols-2 items-start">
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

      @if (documentPath()) {
        <app-document-viewer
          data-testid="approvals-view-document"
          [path]="documentPath()"
          (closed)="closeDocument()"
        />
      }
    </div>
  `,
})
export class ApprovalsViewComponent implements OnInit {
  protected readonly state = inject(ApprovalsStateService);
  protected readonly documentPath = signal('');

  ngOnInit(): void {
    this.state.load();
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
