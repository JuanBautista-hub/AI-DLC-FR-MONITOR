import { Component, input, output } from '@angular/core';

import { documentFileLabel } from '../../document/models/document-view.models';
import type { ViewStatus } from '../../intents/models/intent-view.models';
import { approvalDocuments, hasDocument, type ApprovalView } from '../models/approval-view.models';

/**
 * Panel de aprobaciones pendientes (US3.1). Presentacional: recibe las
 * aprobaciones y su estado, muestra título, etapa y documento de cada una, y
 * emite la ruta del documento a revisar. Una aprobación sin documento se marca
 * como «no disponible» sin bloquear el resto de la lista (AC3.1.4).
 */
@Component({
  selector: 'app-approvals-panel',
  standalone: true,
  template: `
    <section
      data-testid="approvals-panel"
      class="flex flex-col gap-3 min-h-0"
      aria-label="Aprobaciones pendientes"
      aria-live="polite"
    >
      @if (status() === 'loading' || status() === 'idle') {
        <div data-testid="approvals-panel-loading" class="flex items-center gap-2 p-4 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando aprobaciones…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="approvals-panel-error" class="p-4">
          <p class="text-red text-[13px]">
            {{ error() || 'No se pudieron cargar las aprobaciones pendientes.' }}
          </p>
          <button data-testid="approvals-panel-retry" class="btn mt-2" type="button" (click)="retry.emit()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div data-testid="approvals-panel-empty" class="rounded-lg border border-border bg-panel-2 p-4 text-dim">
          <p class="font-semibold text-ink">No hay aprobaciones pendientes.</p>
          <p class="text-[13px]">El flujo no tiene nada pendiente de revisar.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="approvals-panel-partial"
            class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span> Algunas aprobaciones no tienen documento disponible.</span>
          </div>
        }

        <ul class="flex flex-col gap-2" role="list">
          @for (approval of approvals(); track approval.id) {
            <li data-testid="approvals-panel-item" class="rounded-lg border border-border bg-panel p-3">
              <div class="flex flex-wrap items-center gap-2">
                <span data-testid="approvals-panel-title" class="text-[13px] font-semibold text-ink break-words">
                  {{ approval.title }}
                </span>
                @if (approval.stage) {
                  <span data-testid="approvals-panel-stage" class="tag">{{ approval.stage }}</span>
                }
              </div>

              @if (approval.choices?.length) {
                <div
                  data-testid="approvals-panel-options"
                  class="mt-2 flex flex-wrap gap-1"
                  aria-label="Opciones de respuesta"
                >
                  @for (choice of approval.choices; track choice) {
                    <span data-testid="approvals-panel-option" class="tag">{{ choice }}</span>
                  }
                </div>
              }

              @if (hasDocument(approval)) {
                <div class="mt-2 flex flex-wrap gap-1.5">
                  @for (document of documents(approval); track document.path) {
                    <button
                      data-testid="approvals-panel-view-document"
                      class="btn"
                      type="button"
                      [attr.title]="document.path"
                      [attr.aria-label]="'Ver documento ' + document.label"
                      (click)="openDocument.emit(document.path)"
                    >
                      <i class="fa-solid fa-file-lines"></i>
                      <span>{{ document.label || documentLabel(document.path) }}</span>
                    </button>
                  }
                </div>
              } @else {
                <p data-testid="approvals-panel-no-document" class="mt-1 text-[12px] text-yellow">
                  <i class="fa-solid fa-triangle-exclamation"></i>
                  <span> Documento no disponible.</span>
                </p>
              }
            </li>
          } @empty {
            <li class="p-2 text-[12px] text-dim">Sin aprobaciones.</li>
          }
        </ul>
      }
    </section>
  `,
})
export class ApprovalsPanelComponent {
  readonly approvals = input<readonly ApprovalView[]>([]);
  readonly status = input<ViewStatus>('idle');
  readonly error = input<string | null>(null);

  readonly retry = output<void>();
  readonly openDocument = output<string>();

  protected hasDocument(approval: ApprovalView): boolean {
    return hasDocument(approval);
  }

  protected documents(approval: ApprovalView) {
    return approvalDocuments(approval);
  }

  protected documentLabel(path: string): string {
    return documentFileLabel(path);
  }
}
