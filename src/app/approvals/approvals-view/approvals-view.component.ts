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
    <div data-testid="approvals-view" class="approvals-layout">
      <div class="approvals-sidebar">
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

      <section data-testid="approvals-document-panel" class="approvals-document-panel">
        @if (documentPath()) {
          <app-document-viewer
            data-testid="approvals-view-document"
            [path]="documentPath()"
            closeLabel="Volver a aprobaciones"
            (closed)="closeDocument()"
          />
        } @else {
          <div class="approvals-placeholder">
            <i class="fa-regular fa-file-lines" aria-hidden="true"></i>
            <p>Selecciona «Ver documento» en una aprobación para revisarlo aquí.</p>
          </div>
        }
      </section>
    </div>
  `,
  styles: [
    `
      .approvals-layout {
        height: 100%;
        min-height: 0;
        display: grid;
        grid-template-columns: minmax(280px, 30%) minmax(0, 70%);
        gap: 1rem;
        padding: 1rem;
      }
      .approvals-sidebar {
        min-height: 0;
        overflow: auto;
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .approvals-document-panel {
        min-width: 0;
        min-height: 0;
        overflow: auto;
      }
      .approvals-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 14rem;
        gap: 0.75rem;
        border: 1px dashed #cbd5e1;
        border-radius: 0.75rem;
        color: #64748b;
        text-align: center;
        padding: 1rem;
      }
      .approvals-placeholder i {
        font-size: 1.75rem;
      }
      @media (max-width: 800px) {
        .approvals-layout {
          display: flex;
          flex-direction: column;
          overflow: auto;
        }
        .approvals-sidebar {
          overflow: visible;
        }
        .approvals-document-panel {
          order: -1;
          overflow: visible;
        }
      }
    `,
  ],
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
