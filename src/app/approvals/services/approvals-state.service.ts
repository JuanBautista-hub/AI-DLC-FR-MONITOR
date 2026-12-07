import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import type { ViewStatus } from '../../intents/models/intent-view.models';
import { ViewerProblemError } from '../../intents/services/viewer-data.service';
import {
  approvalHistoryStatus,
  approvalListStatus,
  type ApprovalView,
} from '../models/approval-view.models';
import { ApprovalsDataService } from './approvals-data.service';

/** Tamaño de página del historial: las 100 decisiones más recientes (NFR4.2). */
const HISTORY_PAGE_SIZE = 100;

/** Cómo se pide una página del historial. */
interface HistoryRequest {
  /** Desplazamiento de la página dentro del historial completo. */
  readonly offset: number;
  /** La página se añade al tramo ya cargado en vez de reemplazarlo. */
  readonly append: boolean;
  /** Refresco de fondo: conserva lo visible y no cambia el estado a «carga». */
  readonly background: boolean;
}

/**
 * Estado de la vista de aprobaciones con signals. Las dos listas (pendientes e
 * historial) tienen su propio ciclo de carga y error: el fallo de una no
 * bloquea a la otra. Un evento SSE (C2) recarga ambas sin recargar la página.
 */
@Injectable({ providedIn: 'root' })
export class ApprovalsStateService implements OnDestroy {
  private readonly data = inject(ApprovalsDataService);

  private readonly _pending = signal<readonly ApprovalView[]>([]);
  private readonly _pendingStatus = signal<ViewStatus>('idle');
  private readonly _pendingError = signal<string | null>(null);
  private readonly _history = signal<readonly ApprovalView[]>([]);
  private readonly _historyTotal = signal(0);
  private readonly _historyStatus = signal<ViewStatus>('idle');
  private readonly _historyError = signal<string | null>(null);

  private pendingSubscription: Subscription | null = null;
  private historySubscription: Subscription | null = null;
  private eventsSubscription: Subscription | null = null;

  readonly pending = this._pending.asReadonly();
  readonly pendingStatus = this._pendingStatus.asReadonly();
  readonly pendingError = this._pendingError.asReadonly();
  readonly history = this._history.asReadonly();
  readonly historyTotal = this._historyTotal.asReadonly();
  readonly historyStatus = this._historyStatus.asReadonly();
  readonly historyError = this._historyError.asReadonly();

  /** ¿Quedan decisiones por cargar en el historial? */
  readonly hasMoreHistory = computed(() => this._history().length < this._historyTotal());

  /** Arranque de la vista: carga ambas listas y abre la suscripción SSE. */
  load(): void {
    this.loadPending(false);
    this.loadHistory({ offset: 0, append: false, background: false });
    this.connectEvents();
  }

  /** Refresco: vuelve a pedir las pendientes y la primera página del historial. */
  refresh(): void {
    this.loadPending(true);
    this.loadHistory({ offset: 0, append: false, background: true });
  }

  /** Pide la siguiente página del historial y conserva el tramo ya cargado. */
  loadMoreHistory(): void {
    if (!this.hasMoreHistory()) return;
    this.loadHistory({ offset: this._history().length, append: true, background: true });
  }

  ngOnDestroy(): void {
    this.pendingSubscription?.unsubscribe();
    this.historySubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();
  }

  private loadPending(background: boolean): void {
    if (!background) {
      this._pendingStatus.set('loading');
      this._pending.set([]);
    }
    this._pendingError.set(null);
    this.pendingSubscription?.unsubscribe();
    this.pendingSubscription = this.data.getPendingApprovals().subscribe({
      next: (approvals) => {
        this._pending.set(approvals);
        this._pendingStatus.set(approvalListStatus(approvals));
        this._pendingError.set(null);
      },
      error: (failure: unknown) => {
        // Un refresco de fondo que falla no borra la lista ya visible.
        if (background && this._pending().length > 0) return;
        this._pendingStatus.set('error');
        this._pendingError.set(errorMessage(failure));
      },
    });
  }

  private loadHistory(request: HistoryRequest): void {
    const { offset, append, background } = request;
    if (!append && !background) {
      this._historyStatus.set('loading');
      this._history.set([]);
    }
    this._historyError.set(null);
    this.historySubscription?.unsubscribe();
    this.historySubscription = this.data.getApprovalHistory(HISTORY_PAGE_SIZE, offset).subscribe({
      next: (history) => {
        const approvals = append ? [...this._history(), ...history.approvals] : history.approvals;
        this._history.set(approvals);
        this._historyTotal.set(history.total);
        this._historyStatus.set(approvalHistoryStatus({ approvals, total: history.total }));
      },
      error: (failure: unknown) => {
        this._historyError.set(errorMessage(failure));
        // El tramo ya cargado se conserva; solo la carga inicial sin contenido
        // pasa a estado de error.
        if (append || (background && this._history().length > 0)) return;
        this._historyStatus.set('error');
      },
    });
  }

  private connectEvents(): void {
    if (this.eventsSubscription) return;
    this.eventsSubscription = this.data.subscribeEvents().subscribe({
      next: () => this.refresh(),
      error: () => {
        // `EventSource` reconecta por sí mismo; las listas conservan lo cargado.
      },
    });
  }
}

function errorMessage(failure: unknown): string {
  if (failure instanceof ViewerProblemError) {
    return failure.problem.title || 'No se pudieron cargar las aprobaciones.';
  }
  if (failure instanceof Error) {
    return failure.message;
  }
  return 'No se pudieron cargar las aprobaciones.';
}
