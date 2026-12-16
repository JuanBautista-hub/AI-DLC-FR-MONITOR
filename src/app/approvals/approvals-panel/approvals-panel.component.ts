import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';

import { documentFileLabel } from '../../document/models/document-view.models';
import type { ViewStatus } from '../../intents/models/intent-view.models';
import {
  approvalDocuments,
  hasDocument,
  type ApprovalDocument,
  type ApprovalView,
} from '../models/approval-view.models';

/**
 * Panel de aprobaciones pendientes (US3.1). Presentacional: recibe las
 * aprobaciones y su estado, muestra título, etapa y documento de cada una, y
 * emite la ruta del documento a revisar. Una aprobación sin documento se marca
 * como «no disponible» sin bloquear el resto de la lista (AC3.1.4).
 */
@Component({
  selector: 'app-approvals-panel',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet],
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .review-card {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .review-card.active {
      border-color: var(--color-brand);
    }
    .review-document {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      min-width: 0;
      max-width: 100%;
      text-align: start;
    }
    .review-document[aria-current='true'] {
      color: var(--color-brand);
      background: var(--color-brand-soft);
    }
    .review-document i {
      flex: none;
    }
  `,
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

        @if (showReviewContext() && approvals().length > 1) {
          <p class="text-xs text-dim">Más recientes primero</p>
        }
        <ul class="m-0 flex min-w-0 list-none flex-col gap-2 p-0" role="list">
          @for (approval of orderedApprovals(); track approval.id) {
            <li
              data-testid="approvals-panel-item"
              class="review-card rounded-lg border border-border bg-panel p-3"
              [class.active]="isViewing(approval)"
            >
              @if (showReviewContext()) {
                <div class="mb-1 flex flex-wrap gap-1 text-[0.6875rem] font-semibold">
                  @if (isViewing(approval)) {
                    <span class="rounded-full bg-brand-soft px-2 py-0.5 text-brand">En el visor</span>
                  }
                  @if (latestId() === approval.id) {
                    <span class="rounded-full bg-panel-2 px-2 py-0.5">Más reciente</span>
                  }
                </div>
              }
              <div class="flex flex-wrap items-center gap-2">
                <span data-testid="approvals-panel-title" class="text-[13px] font-semibold text-ink break-words">
                  {{ approval.title }}
                </span>
                @if (approval.stage) {
                  <span data-testid="approvals-panel-stage" class="tag">{{ approval.stage }}</span>
                }
              </div>
              @if (showReviewContext()) {
                <div class="mt-1 text-xs text-dim">
                  @if (approval.intent) {
                    <p class="m-0 truncate" [title]="approval.intent">{{ approval.intent }}</p>
                  }
                  @if (timestamp(approval)) {
                    <time [attr.datetime]="approval.createdAt">{{
                      approval.createdAt | date: 'dd/MM/yyyy, HH:mm'
                    }}</time>
                  }
                </div>
              }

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
                <ng-template #documentButtons let-files let-unit="unit">
                  @for (document of files; track document.path) {
                    <button
                      data-testid="approvals-panel-view-document"
                      class="btn review-document"
                      [class.w-full]="showReviewContext()"
                      type="button"
                      [disabled]="documentButtonsDisabled()"
                      [attr.title]="document.path"
                      [attr.aria-label]="'Ver documento ' + (unit ? document.name + ' · ' + unit : document.label)"
                      [attr.aria-current]="
                        isViewing(approval) && selectedDocumentPath() === document.path ? 'true' : null
                      "
                      (click)="openDocument.emit(document.path)"
                    >
                      <i class="fa-solid fa-file-lines" aria-hidden="true"></i>
                      <span class="min-w-0 truncate">{{
                        unit || showReviewContext() ? document.name : document.label || documentLabel(document.path)
                      }}</span>
                    </button>
                  }
                </ng-template>
                <div class="mt-2 flex flex-col gap-1.5">
                  @for (group of documentGroups(approval); track group.unit) {
                    @if (group.unit) {
                      <details
                        class="rounded-md border border-border p-2"
                        [open]="
                          documentGroups(approval).length === 1 ||
                          (isViewing(approval) && group.files.some(isSelectedFile))
                        "
                      >
                        <summary class="cursor-pointer break-all text-xs font-semibold">
                          {{ group.unit }} · {{ group.files.length }} documentos
                        </summary>
                        <div class="mt-1.5 flex flex-wrap gap-1.5">
                          <ng-container
                            *ngTemplateOutlet="documentButtons; context: { $implicit: group.files, unit: group.unit }"
                          />
                        </div>
                      </details>
                    } @else {
                      <div class="flex flex-wrap gap-1.5">
                        <ng-container
                          *ngTemplateOutlet="documentButtons; context: { $implicit: group.files, unit: '' }"
                        />
                      </div>
                    }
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
  readonly documentButtonsDisabled = input(false);
  readonly showReviewContext = input(false);
  readonly selectedDocumentPath = input('');

  protected readonly orderedApprovals = computed(() =>
    this.showReviewContext()
      ? [...this.approvals()].sort((a, b) => this.timestamp(b) - this.timestamp(a))
      : this.approvals(),
  );
  protected readonly latestId = computed(() => {
    const latest = this.orderedApprovals()[0];
    return latest && this.timestamp(latest) ? latest.id : '';
  });
  protected readonly activeId = computed(
    () => this.orderedApprovals().find((approval) => approvalDocuments(approval).some(this.isSelectedFile))?.id,
  );
  protected readonly isSelectedFile = (file: ApprovalDocument) =>
    !!this.selectedDocumentPath() && file.path === this.selectedDocumentPath();

  protected timestamp(approval: ApprovalView): number {
    return Date.parse(approval.createdAt || '') || 0;
  }
  protected isViewing(approval: ApprovalView): boolean {
    return this.activeId() === approval.id;
  }

  readonly retry = output<void>();
  readonly openDocument = output<string>();

  protected hasDocument(approval: ApprovalView): boolean {
    return hasDocument(approval);
  }

  protected documentGroups(approval: ApprovalView) {
    const groups = new Map<string, ApprovalDocument[]>();
    for (const file of approvalDocuments(approval)) {
      const existing = groups.get(file.unit);
      if (existing) existing.push(file);
      else groups.set(file.unit, [file]);
    }
    return [...groups].map(([unit, files]) => ({ unit, files }));
  }

  protected documentLabel(path: string): string {
    return documentFileLabel(path);
  }
}
