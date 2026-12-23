import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { toastFromViewerEvent } from '../../activity/models/activity-view.models';
import { ToastService } from '../../shared/toast/toast.service';
import {
  detailViewStatus,
  eventTriggersRefresh,
  listViewStatus,
  type IntentDetail,
  type IntentView,
  type SpaceView,
  type ViewStatus,
} from '../models/intent-view.models';
import { DEFAULT_SPACE, ViewerDataService, ViewerProblemError } from './viewer-data.service';

/**
 * Estado de la UI de Intents con signals. Flujo unidireccional: los
 * componentes leen las señales y despachan acciones de carga/selección; los
 * eventos SSE refrescan el estado sin recargar la página.
 */
@Injectable({ providedIn: 'root' })
export class ViewerStateService implements OnDestroy {
  private readonly data = inject(ViewerDataService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router, { optional: true });

  private readonly _spaces = signal<readonly SpaceView[]>([]);
  private readonly _activeSpace = signal<string>(DEFAULT_SPACE);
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
  private spacesSubscription: Subscription | null = null;
  private spacesLoaded = false;
  private readonly onProjectChanged = (): void => {
    this.spacesLoaded = false;
    this.spacesSubscription?.unsubscribe();
    this.spacesSubscription = null;
    this.resetData();
    this.loadSpaces();
    this.loadIntents();
    this.connectEvents();
  };

  readonly spaces = this._spaces.asReadonly();
  readonly activeSpace = this._activeSpace.asReadonly();
  readonly intents = this._intents.asReadonly();
  readonly selected = this._selected.asReadonly();
  readonly selectedId = this._selectedId.asReadonly();
  readonly status = this._status.asReadonly();
  readonly detailStatus = this._detailStatus.asReadonly();
  readonly error = this._error.asReadonly();
  readonly detailError = this._detailError.asReadonly();
  readonly hasSelection = computed(() => this._selectedId() !== null);

  constructor() {
    const initial = this.initialSpace();
    this._activeSpace.set(initial);
    this.applySpaceToData(initial);
    if (typeof window !== 'undefined') {
      window.addEventListener('viewer-project-changed', this.onProjectChanged);
    }
  }

  /** Carga la lista de spaces disponibles y corrige el activo si ya no existe. */
  loadSpaces(): void {
    if (this.spacesLoaded || this.spacesSubscription) return;
    if (typeof this.data.getSpaces !== 'function') {
      // Compatibilidad con dobles de ViewerDataService sin getSpaces().
      this.spacesLoaded = true;
      this._spaces.set([{ name: this._activeSpace(), default: this._activeSpace() === DEFAULT_SPACE }]);
      return;
    }
    this.spacesSubscription = this.data.getSpaces().subscribe({
      next: (spaces) => {
        this.spacesSubscription = null;
        this.spacesLoaded = true;
        this._spaces.set(spaces);
        if (spaces.length === 0) return;
        if (!spaces.some((space) => space.name === this._activeSpace())) {
          const fallback = spaces.find((space) => space.default)?.name ?? spaces[0].name;
          this.setActiveSpace(fallback);
        }
      },
      error: () => {
        this.spacesSubscription = null;
        this.spacesLoaded = true;
        this._spaces.set([{ name: this._activeSpace(), default: this._activeSpace() === DEFAULT_SPACE }]);
      },
    });
  }

  /** Cambia el space activo: persiste, limpia la selección y recarga todo. */
  setActiveSpace(space: string): void {
    const value = String(space || '').trim() || DEFAULT_SPACE;
    if (value === this._activeSpace()) {
      this.applySpaceToData(value);
      if (this.intentsSubscription === null) {
        this.loadIntents();
        this.connectEvents();
      }
      return;
    }
    this.applySpaceToData(value);
    this._activeSpace.set(value);
    this.persistUrl(value);
    this.resetData();
    this.loadIntents();
    this.connectEvents();
  }

  /** Arranque de la vista: carga spaces, lista de intents y abre SSE. */
  load(): void {
    this.loadSpaces();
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
    this.spacesSubscription?.unsubscribe();
    if (typeof window !== 'undefined') {
      window.removeEventListener('viewer-project-changed', this.onProjectChanged);
    }
  }

  private initialSpace(): string {
    const fromUrl = this.spaceFromUrl();
    if (fromUrl) return fromUrl;
    const current = (this.data as { activeSpace?: () => string }).activeSpace;
    return typeof current === 'function' ? current.call(this.data) : DEFAULT_SPACE;
  }

  private spaceFromUrl(): string {
    const accept = (value: string | null | undefined): string => {
      const text = (value ?? '').trim();
      return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(text) && !text.includes('..') ? text : '';
    };
    try {
      const fromLocation = accept(new URLSearchParams(globalThis.location?.search ?? '').get('space'));
      if (fromLocation) return fromLocation;
    } catch {
      /* location no disponible */
    }
    if (!this.router) return '';
    try {
      return accept(this.router.parseUrl(this.router.url).queryParamMap.get('space'));
    } catch {
      return '';
    }
  }

  private applySpaceToData(space: string): void {
    if (typeof this.data.setActiveSpace === 'function') this.data.setActiveSpace(space);
  }

  private persistUrl(space: string): void {
    if (!this.router) return;
    const tree = this.router.parseUrl(this.router.url);
    if (tree.queryParamMap.get('space') === space) return;
    void this.router.navigate([], {
      queryParams: { space },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private resetData(): void {
    this.intentsSubscription?.unsubscribe();
    this.detailSubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();
    this.intentsSubscription = null;
    this.detailSubscription = null;
    this.eventsSubscription = null;
    this._intents.set([]);
    this._selected.set(null);
    this._selectedId.set(null);
    this._status.set('idle');
    this._detailStatus.set('idle');
    this._error.set(null);
    this._detailError.set(null);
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
