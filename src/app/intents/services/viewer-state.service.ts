import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { toastFromViewerEvent } from '../../activity/models/activity-view.models';
import { ToastService } from '../../shared/toast/toast.service';
import {
  detailViewStatus,
  eventTriggersRefresh,
  listViewStatus,
  type IntentDetail,
  type IntentView,
  type ViewStatus,
} from '../models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from './viewer-data.service';

/**
 * Estado de la UI de Intents con signals. Flujo unidireccional: los
 * componentes leen las señales y despachan acciones de carga/selección; los
 * eventos SSE refrescan el estado sin recargar la página.
 */
@Injectable({ providedIn: 'root' })
export class ViewerStateService implements OnDestroy {
  private readonly data = inject(ViewerDataService);
  private readonly toasts = inject(ToastService);

  private readonly _intents = signal<readonly IntentView[]>([]);
  private readonly _selected = signal<IntentDetail | null>(null);
  private readonly _selectedId = signal<string | null>(null);
  private readonly _status = signal<ViewStatus>('idle');
  private readonly _detailStatus = signal<ViewStatus>('idle');
  private readonly _error = signal<string | null>(null);
  private readonly _detailError = signal<string | null>(null);

  private intentsSubscription: Subscription | null = null;
  private detailSubscription: Subscription | null = null;
  private eventsSubscription: Subscription | null = null;

  readonly intents = this._intents.asReadonly();
  readonly selected = this._selected.asReadonly();
  readonly selectedId = this._selectedId.asReadonly();
  readonly status = this._status.asReadonly();
  readonly detailStatus = this._detailStatus.asReadonly();
  readonly error = this._error.asReadonly();
  readonly detailError = this._detailError.asReadonly();
  readonly hasSelection = computed(() => this._selectedId() !== null);

  /** Arranque de la vista: carga la lista y abre la suscripción SSE. */
  load(): void {
    this.loadIntents();
    this.connectEvents();
  }

  /**
   * Carga la lista. Con `background` (refresco por SSE) conserva el estado
   * visible mientras llegan los datos, para no parpadear al actualizar.
   */
  loadIntents(background = false): void {
    if (!background || this._intents().length === 0) {
      this._status.set('loading');
    }
    this._error.set(null);
    this.intentsSubscription?.unsubscribe();
    this.intentsSubscription = this.data.getIntents().subscribe({
      next: (intents) => {
        this._intents.set(intents);
        this._status.set(listViewStatus(intents));
        this._error.set(null);
      },
      error: (error: unknown) => {
        this._status.set('error');
        this._error.set(errorMessage(error));
      },
    });
  }

  select(id: string): void {
    this._selectedId.set(id);
    this._selected.set(null);
    this.loadDetail(id);
  }

  /** Reintenta la carga de la lista (botón "reintentar"). */
  refresh(): void {
    this.loadIntents();
    const id = this._selectedId();
    if (id) this.loadDetail(id);
  }

  connectEvents(): void {
    if (this.eventsSubscription) return;
    this.eventsSubscription = this.data.subscribeEvents().subscribe((event) => {
      const toast = toastFromViewerEvent(event);
      if (toast) this.toasts.show(toast.level, toast.message);
      if (!eventTriggersRefresh(event)) return;
      this.loadIntents(true);
      const id = this._selectedId();
      if (id) this.loadDetail(id, true);
    });
  }

  ngOnDestroy(): void {
    this.intentsSubscription?.unsubscribe();
    this.detailSubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();
  }

  private loadDetail(id: string, background = false): void {
    if (!background || !this._selected()) {
      this._detailStatus.set('loading');
    }
    this._detailError.set(null);
    this.detailSubscription?.unsubscribe();
    this.detailSubscription = this.data.getIntentState(id).subscribe({
      next: (detail) => {
        this._selected.set(detail);
        this._detailStatus.set(detailViewStatus(detail));
        this._detailError.set(null);
      },
      error: (error: unknown) => {
        this._detailStatus.set('error');
        this._detailError.set(errorMessage(error));
      },
    });
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof ViewerProblemError) {
    return error.problem.detail || error.problem.title;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'No se pudieron cargar los datos de la API.';
}
