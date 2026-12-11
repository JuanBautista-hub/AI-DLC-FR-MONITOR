import { Component, OnDestroy, computed, effect, inject, input, output, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import {
  documentKindFromPath,
  isSafeDocumentPath,
  rawUrl,
  type DocumentKind,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import {
  documentFileLabel,
  documentViewStatus,
  prettyJson,
  renderMarkdown,
  tableRows,
} from '../models/document-view.models';

const KIND_LABELS: Readonly<Record<DocumentKind, string>> = {
  markdown: 'Markdown',
  json: 'JSON',
  image: 'Imagen',
  html: 'HTML',
  table: 'Tabla',
  text: 'Texto',
};

/**
 * Visor de documento reutilizable (contrato C4). Renderiza Markdown escapado,
 * JSON, tablas, imágenes y HTML en sandbox; confina la ruta a la raíz AI-DLC y
 * muestra los cinco estados (vacío, carga, éxito, error, parcial) sin bloquear
 * el resto de la vista.
 */
@Component({
  selector: 'app-document-viewer',
  standalone: true,
  template: `
    <section
      data-testid="document-viewer"
      class="flex flex-col min-h-0 rounded-xl border border-border bg-panel"
      [class.document-fullscreen]="fullscreen()"
      aria-label="Visor de documento"
      tabindex="0"
      (keydown.escape)="onEscape()"
    >
      <header class="document-toolbar" aria-label="Acciones del documento">
        <div class="document-identity">
          <i class="fa-solid fa-file-lines text-dim"></i>
          <span class="mono text-[12px] text-ink truncate">{{ fileLabel() }}</span>
          <span class="tag">{{ kindLabel() }}</span>
        </div>
        <div class="document-actions" role="group" aria-label="Edición">
          @if (editable() && !editing() && status() !== 'loading' && status() !== 'error') {
            <button data-testid="document-edit" class="btn primary" type="button" (click)="startEditing()">
              <i class="fa-solid fa-pen" aria-hidden="true"></i><span>Editar</span>
            </button>
          }
          @if (editing()) {
            <button
              data-testid="document-save"
              class="btn primary"
              type="button"
              [disabled]="saving()"
              (click)="save()"
            >
              <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i
              ><span>{{ saving() ? 'Guardando…' : 'Guardar' }}</span>
            </button>
            <button
              data-testid="document-cancel"
              class="btn"
              type="button"
              [disabled]="saving()"
              (click)="cancelEditing()"
            >
              <i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span>Cancelar</span>
            </button>
          }
        </div>
        <div class="document-actions document-view-actions" role="group" aria-label="Visualización">
          <button
            data-testid="document-zoom-out"
            class="btn"
            type="button"
            aria-label="Reducir zoom"
            [disabled]="zoom() <= 70"
            (click)="changeZoom(-10)"
          >
            <i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>
          </button>
          <button
            data-testid="document-zoom-reset"
            class="btn"
            type="button"
            aria-label="Restablecer zoom"
            (click)="resetZoom()"
          >
            {{ zoom() }}%
          </button>
          <button
            data-testid="document-zoom-in"
            class="btn"
            type="button"
            aria-label="Aumentar zoom"
            [disabled]="zoom() >= 200"
            (click)="changeZoom(10)"
          >
            <i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i>
          </button>
          <button
            data-testid="document-fullscreen"
            class="btn"
            type="button"
            (click)="toggleFullscreen()"
            [attr.aria-label]="fullscreen() ? 'Salir de pantalla completa' : 'Pantalla completa'"
          >
            <i
              class="fa-solid"
              [class.fa-compress]="fullscreen()"
              [class.fa-expand]="!fullscreen()"
              aria-hidden="true"
            ></i>
            <span>{{ fullscreen() ? 'Restaurar' : 'Pantalla completa' }}</span>
          </button>
        </div>
        <div class="document-actions" role="group" aria-label="Archivo">
          <button
            data-testid="document-bookmark"
            class="btn document-bookmark"
            type="button"
            [disabled]="!activePath()"
            [class.document-bookmarked]="bookmarked()"
            [attr.aria-pressed]="bookmarked()"
            (click)="toggleBookmark()"
          >
            <i [class]="bookmarked() ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'" aria-hidden="true"></i>
            <span>{{ bookmarked() ? 'Marcado' : 'Marcar' }}</span>
          </button>
          <button
            data-testid="document-close"
            class="btn document-close"
            type="button"
            [attr.aria-label]="closeLabel()"
            (click)="close()"
          >
            <i
              class="fa-solid"
              [class.fa-arrow-left]="closeLabel() !== 'Cerrar'"
              [class.fa-xmark]="closeLabel() === 'Cerrar'"
            ></i
            ><span>{{ closeLabel() }}</span>
          </button>
        </div>
      </header>
      @if (saveError() && !editing()) {
        <p class="text-red p-3" role="alert">{{ saveError() }}</p>
      }
      @if (hasDraft() && !editing() && status() !== 'loading' && status() !== 'error') {
        <p data-testid="document-draft-notice" class="text-yellow p-3" role="status">
          <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
          <span> Hay cambios sin guardar en este documento; se conservan al cerrar el visor.</span>
          @if (draftError()) {
            <span data-testid="document-draft-error"> Último intento de guardado: {{ draftError() }}</span>
          }
        </p>
      }

      @if (editing()) {
        <div class="flex flex-col gap-2 p-3 min-h-0 flex-1">
          @if (saveError()) {
            <p data-testid="document-save-error" class="text-red" role="alert">{{ saveError() }}</p>
          }
          <label for="document-editor" class="text-[12px] text-dim">Contenido del archivo</label>
          <textarea
            id="document-editor"
            data-testid="document-editor"
            class="w-full min-h-[320px] flex-1 rounded-lg border border-border bg-panel p-3 font-mono text-ink"
            [style.font-size.%]="zoom()"
            [disabled]="saving()"
            [value]="draft()"
            (input)="updateDraft($event)"
          ></textarea>
        </div>
      } @else if (status() === 'loading' || status() === 'idle') {
        <div data-testid="document-loading" class="flex items-center gap-2 p-4 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando documento…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="document-error" class="p-4">
          <p class="text-red text-[13px]">
            {{ error() || 'El documento no está disponible.' }}
          </p>
          <p class="text-[12px] text-dim mt-1">El resto de la vista sigue disponible.</p>
          <button data-testid="document-retry" class="btn mt-2" type="button" (click)="retry()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div data-testid="document-empty" class="p-4 text-dim">
          <p class="font-semibold text-ink">El documento está vacío.</p>
          <p class="text-[13px]">No hay contenido para mostrar.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="document-partial"
            class="mx-3 mt-3 rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span> El contenido está incompleto; se muestra lo disponible.</span>
          </div>
        }

        <div class="min-h-0 overflow-auto flex-1">
          <div data-testid="document-zoom-content" [style.zoom]="zoom() / 100">
            @switch (resolvedKind()) {
              @case ('image') {
                <img
                  data-testid="document-image"
                  class="max-w-full rounded-lg border border-border m-3"
                  [attr.src]="imageUrl()"
                  [attr.alt]="fileLabel()"
                />
              }
              @case ('html') {
                <iframe
                  data-testid="document-html"
                  class="h-[60vh] w-full border-0 bg-white"
                  [attr.src]="imageUrl()"
                  sandbox=""
                  [attr.title]="fileLabel()"
                ></iframe>
              }
              @case ('markdown') {
                <article data-testid="document-content" class="md p-4" [innerHTML]="html()"></article>
              }
              @case ('json') {
                <pre data-testid="document-json" class="code m-3"><code>{{ jsonText() }}</code></pre>
              }
              @case ('table') {
                <div class="m-3 overflow-auto">
                  <table data-testid="document-table" class="text-[13px]">
                    <thead>
                      <tr>
                        @for (cell of tableHead(); track $index) {
                          <th>{{ cell }}</th>
                        }
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of tableBody(); track $index) {
                        <tr>
                          @for (cell of row; track $index) {
                            <td>{{ cell }}</td>
                          }
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
              @default {
                <pre data-testid="document-text" class="m-3 whitespace-pre-wrap break-words text-[12.5px]">{{
                  content()
                }}</pre>
              }
            }
          </div>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .document-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        padding: 0.65rem;
        border-bottom: 1px solid var(--color-border, #d9e0ea);
      }
      .document-identity {
        display: flex;
        flex: 1 1 12rem;
        min-width: 0;
        align-items: center;
        gap: 0.5rem;
      }
      .document-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.3rem;
        padding: 0.25rem;
        border-radius: 0.5rem;
        background: rgba(100, 116, 139, 0.09);
      }
      .document-view-actions {
        background: rgba(59, 130, 246, 0.1);
      }
      .document-bookmarked {
        color: #a16207;
        background: #fef3c7;
        border-color: #eab308;
      }
      .document-close {
        color: #b91c1c;
      }
      .document-fullscreen {
        position: fixed;
        inset: 0;
        z-index: 1000;
        width: 100vw;
        height: 100vh;
        border-radius: 0;
      }
    `,
  ],
})
export class DocumentViewerComponent implements OnDestroy {
  private readonly data = inject(ViewerDataService);

  readonly path = input<string>('');
  readonly kind = input<DocumentKind | null>(null);
  readonly closeLabel = input('Cerrar');
  /** Identidad del contexto que abrió el documento (intent u otro recurso). */
  readonly contextKey = input<string | null>(null);
  readonly closed = output<void>();

  protected readonly status = signal<ViewStatus>('idle');
  protected readonly error = signal<string | null>(null);
  protected readonly content = signal('');
  protected readonly html = signal('');
  protected readonly resolvedKind = signal<DocumentKind>('text');
  protected readonly activePath = signal('');
  protected readonly fullscreen = signal(false);
  protected readonly editable = signal(false);
  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly draft = signal('');
  protected readonly hasDraft = signal(false);
  protected readonly draftError = signal('');
  protected readonly saveError = signal<string | null>(null);
  protected readonly zoom = signal(100);
  protected readonly bookmarked = signal(false);
  private readonly mtime = signal<number | null>(null);

  private documentSubscription: Subscription | null = null;
  private saveSubscription: Subscription | null = null;
  private previousContext: string | null = null;
  private draftBaseMtime: number | null = null;
  private saveInFlight = false;
  private savingPath: string | null = null;

  constructor() {
    effect(() => {
      this.load(this.path(), this.kind());
    });
    effect(() => {
      const context = this.contextKey();
      if (this.previousContext !== null && context !== this.previousContext) {
        this.closed.emit();
      }
      this.previousContext = context;
    });
  }

  protected readonly fileLabel = computed(() => documentFileLabel(this.activePath()));
  protected readonly kindLabel = computed(() => KIND_LABELS[this.resolvedKind()]);
  protected readonly imageUrl = computed(() => rawUrl(this.activePath()));
  protected readonly jsonText = computed(() => prettyJson(this.content()));
  protected readonly table = computed(() =>
    tableRows(this.content(), this.activePath().toLowerCase().endsWith('.csv') ? ',' : '\t'),
  );
  protected readonly tableHead = computed(() => this.table()[0] ?? []);
  protected readonly tableBody = computed(() => this.table().slice(1));

  ngOnDestroy(): void {
    this.documentSubscription?.unsubscribe();
    // El guardado en curso no se cancela: termina y limpia su borrador.
  }

  protected retry(): void {
    this.load(this.path(), this.kind());
  }

  protected close(): void {
    this.closed.emit();
  }

  protected onEscape(): void {
    if (this.fullscreen()) this.fullscreen.set(false);
    else if (!this.editing()) this.close();
  }

  protected toggleFullscreen(): void {
    this.fullscreen.update((value) => !value);
  }

  protected changeZoom(amount: number): void {
    this.zoom.update((value) => Math.max(70, Math.min(200, value + amount)));
  }

  protected resetZoom(): void {
    this.zoom.set(100);
  }

  protected toggleBookmark(): void {
    const path = this.activePath();
    if (!path) return;
    const next = !this.bookmarked();
    try {
      if (next) localStorage.setItem(`aidlc-viewer:bookmark:${path}`, '1');
      else localStorage.removeItem(`aidlc-viewer:bookmark:${path}`);
      this.bookmarked.set(next);
    } catch {
      this.saveError.set('No se pudo guardar la marca en este navegador.');
    }
  }

  protected startEditing(): void {
    const stored = this.data.getDraft(this.activePath());
    this.draftBaseMtime = stored?.baseMtime ?? this.mtime();
    this.draft.set(stored?.content ?? this.content());
    this.saveError.set(null);
    this.editing.set(true);
  }

  protected updateDraft(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.draft.set(value);
    const baseMtime = this.draftBaseMtime ?? this.mtime();
    if (baseMtime !== null) {
      this.data.setDraft(this.activePath(), value, baseMtime);
      this.hasDraft.set(true);
    }
  }

  protected cancelEditing(): void {
    this.data.clearDraft(this.activePath());
    this.draftBaseMtime = null;
    this.hasDraft.set(false);
    this.editing.set(false);
    this.saveError.set(null);
  }

  protected save(): void {
    const mtime = this.draftBaseMtime ?? this.mtime();
    const path = this.activePath();
    if (mtime === null || this.saving() || (this.saveInFlight && this.savingPath === path)) return;
    this.saving.set(true);
    this.saveInFlight = true;
    this.savingPath = path;
    this.saveError.set(null);
    const text = this.draft();
    this.saveSubscription = this.data.saveDocument(path, text, mtime).subscribe({
      next: (updatedMtime) => {
        this.saveInFlight = false;
        this.savingPath = null;
        this.saving.set(false);
        // Si otra instancia del visor escribió un borrador más nuevo sobre el
        // mismo documento, ese texto manda y no se toca.
        const stored = this.data.getDraft(path);
        if (stored && stored.content !== text && stored.content !== this.draft()) return;
        if (this.activePath() !== path) {
          this.data.clearDraft(path);
          return;
        }
        this.mtime.set(updatedMtime);
        // Si la persona escribió mientras se guardaba, ese texto no se descarta:
        // se conserva como borrador sobre la versión recién guardada.
        if (this.draft() !== text) {
          this.draftBaseMtime = updatedMtime;
          this.data.setDraft(path, this.draft(), updatedMtime);
          this.hasDraft.set(true);
          return;
        }
        this.data.clearDraft(path);
        this.draftBaseMtime = null;
        this.hasDraft.set(false);
        this.content.set(text);
        this.html.set(this.resolvedKind() === 'markdown' ? renderMarkdown(text) : '');
        this.status.set(documentViewStatus(text));
        this.editing.set(false);
      },
      error: (failure: unknown) => {
        this.saveInFlight = false;
        this.savingPath = null;
        this.saving.set(false);
        const message = errorMessage(failure);
        const conflict = failure instanceof ViewerProblemError && failure.problem.status === 409;
        if (!conflict) {
          // El borrador se conserva para que la persona pueda reintentarlo.
          this.data.setDraftError(path, message);
          if (this.activePath() === path) this.saveError.set(message);
          return;
        }
        // Conflicto de versión: se relee la versión actual y el borrador se
        // rebasa sobre ella, de modo que un nuevo guardado es una decisión
        // explícita de la persona y no una sobrescritura silenciosa.
        this.data.getDocument(path).subscribe({
          next: (document) => {
            const current = typeof document.mtimeMs === 'number' ? document.mtimeMs : null;
            const notice = `${message}. El archivo cambió en disco; el borrador se conserva y un nuevo guardado sobrescribe la versión actual.`;
            // Igual que en el guardado correcto: si otra instancia del visor dejó
            // un borrador más nuevo, ese texto manda y no se rebasa con el enviado.
            const stored = this.data.getDraft(path);
            const foreign = Boolean(stored && stored.content !== text && stored.content !== this.draft());
            if (current !== null && !foreign) {
              const newest = this.activePath() === path && this.draft() !== text ? this.draft() : text;
              this.data.setDraft(path, newest, current);
              if (this.activePath() === path) this.draftBaseMtime = current;
            }
            this.data.setDraftError(path, notice);
            if (this.activePath() === path) this.saveError.set(notice);
          },
          error: () => {
            this.data.setDraftError(path, message);
            if (this.activePath() === path) this.saveError.set(message);
          },
        });
      },
    });
  }

  private load(path: string, kind: DocumentKind | null): void {
    this.documentSubscription?.unsubscribe();
    this.documentSubscription = null;
    this.editing.set(false);
    this.editable.set(false);
    this.mtime.set(null);
    this.draftBaseMtime = null;
    this.saveError.set(null);
    this.error.set(null);
    this.content.set('');
    this.html.set('');

    const trimmed = (path ?? '').trim();
    // Un guardado en curso sobre el mismo documento sigue bloqueando el editor.
    if (!(this.saveInFlight && this.savingPath === trimmed)) this.saving.set(false);
    this.activePath.set(trimmed);
    const storedDraft = trimmed ? this.data.getDraft(trimmed) : null;
    this.hasDraft.set(Boolean(storedDraft));
    this.draftError.set(storedDraft?.error ?? '');
    try {
      this.bookmarked.set(Boolean(trimmed && localStorage.getItem(`aidlc-viewer:bookmark:${trimmed}`)));
    } catch {
      this.bookmarked.set(false);
    }

    if (!trimmed) {
      this.resolvedKind.set('text');
      this.status.set('empty');
      return;
    }

    if (!isSafeDocumentPath(trimmed)) {
      this.resolvedKind.set(documentKindFromPath(trimmed));
      this.status.set('error');
      this.error.set('No se pudo abrir el documento (ruta no permitida).');
      return;
    }

    const resolved = kind && KIND_LABELS[kind] ? kind : documentKindFromPath(trimmed);
    this.resolvedKind.set(resolved);

    if (resolved === 'image' || resolved === 'html') {
      this.status.set('success');
      return;
    }

    this.status.set('loading');
    this.documentSubscription = this.data.getDocument(trimmed).subscribe({
      next: (document) => {
        this.content.set(document.content);
        this.editable.set(document.editable === true && typeof document.mtimeMs === 'number');
        this.mtime.set(typeof document.mtimeMs === 'number' ? document.mtimeMs : null);
        this.html.set(resolved === 'markdown' ? renderMarkdown(document.content) : '');
        this.status.set(documentViewStatus(document.content));
      },
      error: (failure: unknown) => {
        this.status.set('error');
        this.error.set(errorMessage(failure));
      },
    });
  }
}

function errorMessage(failure: unknown): string {
  if (failure instanceof ViewerProblemError) {
    return failure.problem.title || 'El documento no está disponible.';
  }
  if (failure instanceof Error) {
    return failure.message;
  }
  return 'El documento no está disponible.';
}
