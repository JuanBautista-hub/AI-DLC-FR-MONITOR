import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';

export interface WorkspaceSummary {
  path: string;
  name: string;
  root: string;
  createdAt?: string;
  lastOpenedAt: string;
  current: boolean;
}

interface WorkspacesResponse {
  project: string | null;
  root: string | null;
  space: string;
  active: WorkspaceSummary | null;
  workspaces: WorkspaceSummary[];
}

export function workspaceMonogram(name: string): string {
  const words = String(name || '')
    .trim()
    .split(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ]+/)
    .filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  const single = words[0] || '';
  return (single.slice(0, 2) || 'WS').toUpperCase();
}

export function formatWorkspaceOpened(value: string, now = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (diffDays === 0) return `Hoy · ${hh}:${mm}`;
  if (diffDays === 1) return `Ayer · ${hh}:${mm}`;
  const day = date.getDate();
  const month = date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '');
  return `${day} ${month} · ${hh}:${mm}`;
}

export function workspaceErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const source = error as {
      error?: { detail?: unknown; error?: unknown; title?: unknown } | string;
      message?: unknown;
    };
    const body = source.error && typeof source.error === 'object' ? source.error : null;
    const candidates = [body?.detail, body?.error, body?.title, source.message];
    for (const value of candidates) {
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return 'No se pudo completar la operación.';
}

@Component({
  selector: 'app-project-picker',
  standalone: true,
  template: `<section class="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10" data-testid="project-picker">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <p class="text-[10px] font-semibold uppercase tracking-[0.08em] text-dim">Configuración</p>
          <h1 class="mt-1.5 text-[26px] font-bold leading-tight text-ink sm:text-[28px]">Workspace del proyecto</h1>
          <p class="mt-2 max-w-[560px] text-xs text-dim">
            Directorio de trabajo sobre el que opera el visor. La ruta activa se mantiene fija.
          </p>
        </div>
        <button
          type="button"
          class="btn primary h-9 rounded-lg px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          data-testid="change-workspace-open"
          [disabled]="status() !== 'ready'"
          (click)="openDialog()"
        >
          {{ active() ? 'Cambiar workspace' : 'Seleccionar workspace' }}
        </button>
      </div>

      @if (status() === 'loading') {
        <div
          class="mt-7 rounded-[10px] border border-border bg-panel p-5 sm:p-7"
          role="status"
          aria-busy="true"
          data-testid="workspace-loading"
        >
          <div class="flex items-start gap-4">
            <div class="h-12 w-12 shrink-0 animate-pulse rounded-lg bg-panel-2"></div>
            <div class="flex-1 space-y-2.5">
              <div class="h-4 w-40 animate-pulse rounded bg-panel-2"></div>
              <div class="h-3 w-72 max-w-full animate-pulse rounded bg-panel-2"></div>
            </div>
          </div>
          <div class="mt-7 grid gap-4 border-t border-border pt-5 sm:grid-cols-3">
            <div class="h-8 animate-pulse rounded bg-panel-2"></div>
            <div class="h-8 animate-pulse rounded bg-panel-2"></div>
            <div class="h-8 animate-pulse rounded bg-panel-2"></div>
          </div>
          <span class="sr-only">Cargando workspace…</span>
        </div>
      } @else if (status() === 'error') {
        <div
          role="alert"
          class="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border bg-panel px-5 py-4"
          data-testid="workspace-load-error"
        >
          <div class="min-w-0">
            <p class="text-sm font-semibold text-ink">No se pudieron cargar los workspaces</p>
            <p class="mt-1 text-xs text-dim">{{ error() }}</p>
          </div>
          <button type="button" class="btn h-9 rounded-lg px-3.5 text-xs font-semibold" (click)="load()">
            Reintentar
          </button>
        </div>
      } @else if (active(); as workspace) {
        <article
          class="mt-7 rounded-[10px] border border-border bg-panel"
          data-testid="active-workspace"
          [attr.aria-label]="'Workspace activo: ' + workspace.name"
        >
          <div class="flex flex-wrap items-start gap-4 p-5 sm:p-7 sm:pb-6">
            <div
              class="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-brand-soft text-[15px] font-bold text-brand"
              aria-hidden="true"
            >
              {{ monogram(workspace.name) }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-lg font-bold leading-tight text-ink" data-testid="active-workspace-name">
                  {{ workspace.name }}
                </h2>
                <span
                  class="inline-flex h-[22px] items-center gap-1.5 rounded bg-green-soft px-2.5 text-[10px] font-semibold text-green"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-green" aria-hidden="true"></span>
                  Activo
                </span>
                <span
                  class="inline-flex h-[22px] items-center rounded bg-panel-2 px-2.5 text-[10px] font-semibold text-dim"
                >
                  AI-DLC
                </span>
              </div>
              <p class="mt-1.5 break-all font-mono text-[11.5px] text-dim" data-testid="active-workspace-path">
                {{ workspace.path }}
              </p>
            </div>
          </div>
          <dl
            class="mx-5 grid grid-cols-1 gap-5 border-t border-border py-5 sm:mx-7 sm:grid-cols-[minmax(0,1.7fr)_minmax(0,0.8fr)_minmax(0,1fr)] sm:gap-8"
          >
            <div class="min-w-0">
              <dt class="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#98a2b3]">Raíz AI-DLC</dt>
              <dd class="mt-1.5 break-all font-mono text-[11px] text-ink" data-testid="active-workspace-root">
                {{ workspace.root }}
              </dd>
            </div>
            <div>
              <dt class="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#98a2b3]">Espacio activo</dt>
              <dd class="mt-1.5 text-xs font-semibold text-ink" data-testid="active-workspace-space">
                {{ space() || 'default' }}
              </dd>
            </div>
            <div>
              <dt class="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#98a2b3]">Última apertura</dt>
              <dd class="mt-1.5 text-xs font-semibold text-ink" data-testid="active-workspace-opened">
                {{ formatOpened(workspace.lastOpenedAt) }}
              </dd>
            </div>
          </dl>
        </article>
        <p class="mt-5 flex items-start gap-2 text-[11px] text-dim" data-testid="workspace-fixed-hint">
          <i class="fa-solid fa-circle-info mt-0.5 text-[11px] text-[#98a2b3]" aria-hidden="true"></i>
          <span>La ruta se mantiene fija. Para trabajar en otro proyecto, cambia de workspace.</span>
        </p>
      } @else {
        <div class="mt-7 rounded-[10px] border border-border bg-panel p-5 text-sm text-dim">
          No hay ningún proyecto seleccionado. Elige un workspace para continuar.
        </div>
      }
    </section>

    @if (dialogOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 p-4"
        data-testid="workspace-dialog-backdrop"
        (click)="onBackdropClick($event)"
      >
        <div
          class="flex max-h-[90vh] w-full max-w-[780px] flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="workspace-dialog-title"
          data-testid="workspace-dialog"
        >
          <div class="flex items-start justify-between gap-4 px-6 pt-5 sm:px-7 sm:pt-6">
            <div>
              <h2 id="workspace-dialog-title" class="text-xl font-bold text-ink">Cambiar workspace</h2>
              <p class="mt-1.5 text-xs text-dim">Selecciona un proyecto registrado o abre una carpeta por su ruta.</p>
            </div>
            <button
              type="button"
              class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-dim hover:bg-panel-2 hover:text-ink"
              aria-label="Cerrar"
              data-testid="workspace-dialog-close"
              (click)="closeDialog()"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <div class="px-6 pt-5 sm:px-7">
            <label class="relative block">
              <span class="sr-only">Buscar workspace</span>
              <i
                class="fa-solid fa-magnifying-glass pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[11px] text-[#98a2b3]"
                aria-hidden="true"
              ></i>
              <input
                #searchInput
                type="search"
                data-testid="workspace-search"
                class="h-[38px] w-full rounded-lg border border-[#d0d5dd] bg-panel pr-10 pl-9 text-xs text-ink placeholder:text-[#98a2b3] focus-visible:border-brand"
                placeholder="Buscar por nombre o ruta…"
                [value]="query()"
                (input)="onQuery($event)"
              />
              <kbd
                class="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-border bg-panel-2 px-1.5 py-0.5 text-[10px] font-semibold text-[#98a2b3] sm:inline-block"
              >
                /
              </kbd>
            </label>
          </div>

          <form class="mx-6 mt-5 rounded-lg border border-border p-4 sm:mx-7" (submit)="openPath($event)">
            <label for="workspace-path" class="block text-xs font-semibold text-ink">Abrir carpeta por ruta</label>
            <p id="workspace-path-help" class="mt-1 text-[11px] text-dim">
              Pega la ruta completa de un proyecto que contenga aidlc/. Se registrará al abrirlo.
            </p>
            <div class="mt-3 flex flex-wrap gap-2">
              <input
                id="workspace-path"
                type="text"
                data-testid="workspace-path"
                class="h-[38px] min-w-0 flex-1 rounded-lg border border-border bg-panel px-3 font-mono text-xs text-ink"
                placeholder="C:proyectosMiProyecto"
                aria-describedby="workspace-path-help"
                [value]="folderPath()"
                [disabled]="activating()"
                (input)="onFolderPath($event)"
              />
              <button
                type="submit"
                class="btn h-[38px] rounded-lg px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                data-testid="workspace-path-open"
                [disabled]="!canOpenPath()"
              >
                Abrir carpeta por ruta
              </button>
            </div>
          </form>

          <div
            class="mt-5 flex flex-wrap items-center justify-between gap-2 px-6 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#98a2b3] sm:px-7"
          >
            <span>Workspace</span>
            <span>Última apertura</span>
          </div>

          <div
            class="mx-6 mt-2 mb-5 max-h-[340px] overflow-y-auto rounded-[10px] border border-border sm:mx-7"
            role="radiogroup"
            aria-label="Workspaces registrados"
            data-testid="workspace-list"
          >
            @if (filteredWorkspaces().length === 0) {
              <p class="px-4 py-10 text-center text-xs text-dim" data-testid="workspace-list-empty">
                No hay workspaces que coincidan con la búsqueda.
              </p>
            } @else {
              @for (workspace of filteredWorkspaces(); track workspace.path) {
                <button
                  type="button"
                  role="radio"
                  class="flex w-full cursor-pointer items-center gap-3 border-b border-border px-3 py-3 text-left last:border-b-0 hover:bg-panel-2 sm:px-3.5"
                  [class.bg-brand-soft]="workspace.path === selectedPath()"
                  [attr.aria-checked]="workspace.path === selectedPath()"
                  [attr.data-testid]="'workspace-option-' + workspace.name"
                  [attr.data-path]="workspace.path"
                  (click)="selectWorkspace(workspace.path)"
                >
                  <span
                    class="grid h-4 w-4 shrink-0 place-items-center rounded-full border"
                    [style.border-color]="workspace.path === selectedPath() ? 'var(--color-brand)' : '#d0d5dd'"
                    [style.background-color]="
                      workspace.path === selectedPath() ? 'var(--color-brand)' : 'var(--color-panel)'
                    "
                    aria-hidden="true"
                  >
                    @if (workspace.path === selectedPath()) {
                      <span class="h-1.5 w-1.5 rounded-full bg-white"></span>
                    }
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="flex flex-wrap items-center gap-2">
                      <span class="text-[12.5px] font-semibold text-ink">{{ workspace.name }}</span>
                      @if (workspace.current) {
                        <span class="rounded bg-panel-2 px-2 py-0.5 text-[9px] font-semibold text-dim">Actual</span>
                      }
                    </span>
                    <span class="mt-0.5 block break-all font-mono text-[10.5px] text-dim">{{ workspace.path }}</span>
                  </span>
                  <span class="hidden shrink-0 text-[10.5px] text-dim sm:block">
                    {{ formatOpened(workspace.lastOpenedAt) }}
                  </span>
                </button>
              }
            }
          </div>

          @if (actionError()) {
            <p
              role="alert"
              class="mx-6 mb-4 rounded-lg border border-red-soft bg-red-soft px-3 py-2 text-[11px] text-red"
              data-testid="workspace-action-error"
            >
              {{ actionError() }}
            </p>
          }

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4 sm:px-7">
            <p class="text-[10.5px] text-dim">Solo se muestran workspaces con AI-DLC válido.</p>
            <div class="flex items-center gap-2.5">
              <button
                type="button"
                class="btn h-9 rounded-lg px-4 text-xs font-semibold"
                data-testid="workspace-dialog-cancel"
                (click)="closeDialog()"
              >
                Cancelar
              </button>
              <button
                type="button"
                class="btn primary h-9 rounded-lg px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                data-testid="workspace-dialog-confirm"
                [disabled]="!canConfirm()"
                (click)="confirmChange()"
              >
                {{ activating() ? 'Cambiando…' : 'Cambiar workspace' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }`,
})
export class ProjectPickerComponent implements OnInit {
  private readonly http = inject(HttpClient);

  @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

  private readonly _workspaces = signal<readonly WorkspaceSummary[]>([]);
  private readonly _active = signal<WorkspaceSummary | null>(null);
  private readonly _space = signal('default');
  private readonly _status = signal<'loading' | 'ready' | 'error'>('loading');
  private readonly _error = signal<string | null>(null);
  private readonly _token = signal('');
  private readonly _dialogOpen = signal(false);
  private readonly _query = signal('');
  private readonly _selectedPath = signal<string | null>(null);
  private readonly _activating = signal(false);
  private readonly _actionError = signal<string | null>(null);
  private readonly _folderPath = signal('');

  readonly workspaces = this._workspaces.asReadonly();
  readonly active = this._active.asReadonly();
  readonly space = this._space.asReadonly();
  readonly status = this._status.asReadonly();
  readonly error = this._error.asReadonly();
  readonly dialogOpen = this._dialogOpen.asReadonly();
  readonly query = this._query.asReadonly();
  readonly selectedPath = this._selectedPath.asReadonly();
  readonly activating = this._activating.asReadonly();
  readonly actionError = this._actionError.asReadonly();
  readonly folderPath = this._folderPath.asReadonly();
  readonly canOpenPath = computed(() => !!this.folderPath().trim() && !!this._token() && !this.activating());

  readonly filteredWorkspaces = computed(() => {
    const term = this.query().trim().toLowerCase();
    if (!term) return this.workspaces();
    return this.workspaces().filter(
      (item) => item.name.toLowerCase().includes(term) || item.path.toLowerCase().includes(term),
    );
  });

  readonly canConfirm = computed(() => {
    const selected = this.selectedPath();
    const active = this.active();
    return !!selected && !!this._token() && !this.activating() && selected !== active?.path;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this._status.set('loading');
    this._error.set(null);
    this.http.get<WorkspacesResponse>('/api/workspaces').subscribe({
      next: (response) => {
        this.applyResponse(response);
        this._status.set('ready');
      },
      error: (error: unknown) => {
        this._status.set('error');
        this._error.set(workspaceErrorMessage(error));
      },
    });
    this.http.get<{ token: string }>('/api/overview').subscribe({
      next: (response) => this._token.set(response.token || ''),
      error: () => this._token.set(''),
    });
  }

  monogram(name: string): string {
    return workspaceMonogram(name);
  }

  formatOpened(value: string): string {
    return formatWorkspaceOpened(value);
  }

  openDialog(): void {
    this._query.set('');
    this._folderPath.set('');
    this._actionError.set(null);
    this._selectedPath.set(this.active()?.path ?? null);
    this._dialogOpen.set(true);
  }

  closeDialog(): void {
    if (this.activating()) return;
    this._dialogOpen.set(false);
    this._query.set('');
    this._folderPath.set('');
    this._actionError.set(null);
    this._activating.set(false);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeDialog();
  }

  onQuery(event: Event): void {
    this._query.set((event.target as HTMLInputElement).value);
  }

  onFolderPath(event: Event): void {
    this._folderPath.set((event.target as HTMLInputElement).value);
    this._actionError.set(null);
  }

  openPath(event: Event): void {
    event.preventDefault();
    if (!this.canOpenPath()) return;
    this.activateWorkspace(this.folderPath().trim());
  }

  selectWorkspace(path: string): void {
    if (this.activating()) return;
    this._selectedPath.set(path);
    this._actionError.set(null);
  }

  confirmChange(): void {
    const path = this.selectedPath();
    if (!path || !this.canConfirm()) return;
    this.activateWorkspace(path);
  }

  private activateWorkspace(path: string): void {
    this._activating.set(true);
    this._actionError.set(null);
    this.http
      .post<WorkspacesResponse>('/api/workspaces/activate', { path }, { headers: { 'x-viewer-token': this._token() } })
      .subscribe({
        next: (response) => {
          this._activating.set(false);
          this.applyResponse(response);
          this._dialogOpen.set(false);
          this._query.set('');
          this._folderPath.set('');
          if (typeof window !== 'undefined') window.dispatchEvent(new Event('viewer-project-changed'));
        },
        error: (error: unknown) => {
          this._activating.set(false);
          this._actionError.set(workspaceErrorMessage(error));
        },
      });
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.dialogOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeDialog();
      return;
    }
    if (event.key === '/' && !this.isEditable(event.target)) {
      event.preventDefault();
      this.searchInput?.nativeElement.focus();
    }
  }

  private isEditable(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
  }

  private applyResponse(response: WorkspacesResponse): void {
    const workspaces = Array.isArray(response.workspaces) ? response.workspaces : [];
    const active = response.active ?? workspaces.find((item) => item.current) ?? null;
    this._workspaces.set(workspaces);
    this._active.set(active);
    if (response.space) this._space.set(response.space);
  }
}
