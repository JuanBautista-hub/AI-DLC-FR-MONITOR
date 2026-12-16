import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { Subscription, auditTime, filter } from 'rxjs';

import type { ViewStatus } from '../../intents/models/intent-view.models';
import { ViewerProblemError } from '../../intents/services/viewer-data.service';
import { ToastService } from '../../shared/toast/toast.service';
import { approvalHistoryStatus, approvalListStatus, type ApprovalView } from '../models/approval-view.models';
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
 * bloquea a la otra. Los eventos SSE relevantes actualizan el contador y, si
 * la vista está abierta, el historial.
 */
@Injectable({ providedIn: 'root' })
export class ApprovalsStateService implements OnDestroy {
  private readonly data = inject(ApprovalsDataService);
  private readonly toasts = inject(ToastService);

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
  private historyOpen = false;
  private historyDirty = true;
  private pendingBaseline: Set<string> | null = null;

  readonly pending = this._pending.asReadonly();
  readonly pendingStatus = this._pendingStatus.asReadonly();
  readonly pendingError = this._pendingError.asReadonly();
  readonly history = this._history.asReadonly();
  readonly historyTotal = this._historyTotal.asReadonly();
  readonly historyStatus = this._historyStatus.asReadonly();
  readonly historyError = this._historyError.asReadonly();

  /** ¿Quedan decisiones por cargar en el historial? */
  readonly hasMoreHistory = computed(() => this._history().length < this._historyTotal());

  /** Arranque del contador global y su suscripción SSE. */
  load(): void {
    if (this._pendingStatus() === 'idle') this.loadPending(false);
    this.connectEvents();
  }

  openHistory(): void {
    this.load();
    this.historyOpen = true;
    if (this.historyDirty) this.loadFirstHistoryPage();
  }

  closeHistory(): void {
    this.historyOpen = false;
  }

  /** Refresco: invalida el historial y solo lo consulta si está visible. */
  refresh(): void {
    this.loadPending(true);
    this.historyDirty = true;
    if (this.historyOpen) this.loadFirstHistoryPage();
  }

  /** Pide la siguiente página del historial y conserva el tramo ya cargado. */
  loadMoreHistory(): void {
    if (!this.historyOpen || !this.hasMoreHistory() || this.historySubscription?.closed === false) return;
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
        this.notifyNewPending(approvals);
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

  private notifyNewPending(approvals: readonly ApprovalView[]): void {
    const previous = this.pendingBaseline;
    const added: ApprovalView[] = [];
    const current = new Set<string>();
    for (const approval of approvals) {
      if (!approval.readOnly || !approval.id) continue;
      if (!current.has(approval.id) && previous && !previous.has(approval.id)) added.push(approval);
      current.add(approval.id);
    }
    this.pendingBaseline = current;
    if (added.length === 1) this.toasts.show('warning', `Nueva aprobación pendiente: ${added[0].title}`);
    else if (added.length > 1) this.toasts.show('warning', `${added.length} nuevas aprobaciones pendientes.`);
  }

  private loadFirstHistoryPage(): void {
    this.historyDirty = false;
    this.loadHistory({ offset: 0, append: false, background: this._history().length > 0 });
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
        if (!append) this.historyDirty = true;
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
    let initialSnapshot = true;
    this.eventsSubscription = this.data
      .subscribeEvents()
      .pipe(
        filter(({ type }) => {
          if (type === 'snapshot') {
            if (!initialSnapshot) return true; // Reconexión: pueden haberse perdido cambios.
            initialSnapshot = false;
            return false; // La consulta de arranque ya está en curso o completada.
          }
          // `change` cubre decisiones escritas directamente en el audit del motor.
          return type === 'change' || type === 'sync' || type === 'approval' || type === 'decision';
        }),
        auditTime(150),
      )
      .subscribe({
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
