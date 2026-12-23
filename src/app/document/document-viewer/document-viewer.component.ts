import {
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';

import {
  documentKindFromPath,
  isSafeDocumentPath,
  type DocumentKind,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { ArtifactDraftService } from '../../workspace/services/artifact-draft.service';
import { DocumentContentComponent } from '../document-content/document-content.component';
import { SelectedDocumentService } from '../services/selected-document.service';
import { documentFileLabel, documentViewStatus, renderMarkdown, slugifyHeading } from '../models/document-view.models';
import { markdownReferenceFromClick, resolveMarkdownReference } from '../models/markdown-file-reference';

const KIND_LABELS: Readonly<Record<DocumentKind, string>> = {
  markdown: 'Markdown',
  json: 'JSON',
  image: 'Imagen',
  html: 'HTML',
  table: 'Tabla',
  text: 'Texto',
};

function spaceOfPath(path: string): string {
  const match = /(?:^|\/)spaces\/([^/]+)\//.exec(String(path || '').replace(/\\/g, '/'));
  return match ? match[1] : '';
}

/**
 * Visor de documento reutilizable (contrato C4). Renderiza Markdown escapado,
 * JSON, tablas, imágenes y HTML en sandbox; confina la ruta a la raíz AI-DLC y
 * muestra los cinco estados (vacío, carga, éxito, error, parcial) sin bloquear
 * el resto de la vista.
 */
@Component({
  selector: 'app-document-viewer',
  standalone: true,
  imports: [DocumentContentComponent],
  template: `
    <section
      data-testid="document-viewer"
      class="flex flex-col min-h-0 border border-border bg-panel"
      [class]="fullscreen() ? 'fixed inset-0 z-1000 w-screen h-screen rounded-none' : 'rounded-xl'"
      [class.document-fullscreen]="fullscreen()"
      aria-label="Visor de documento"
      tabindex="0"
      (keydown.escape)="onEscape()"
    >
      <header
        class="document-toolbar flex flex-wrap items-center gap-2 p-[0.65rem] border-b border-border"
        aria-label="Acciones del documento"
      >
        <div class="document-identity flex flex-[1_1_12rem] min-w-0 items-center gap-2">
          <i class="fa-solid fa-file-lines text-dim"></i>
          <span class="mono text-[12px] text-ink truncate">{{ fileLabel() }}</span>
          <span class="tag">{{ kindLabel() }}</span>
        </div>
        <div
          class="document-actions flex flex-wrap items-center gap-[0.3rem] p-1 rounded-lg bg-[rgba(100,116,139,0.09)]"
          role="group"
          aria-label="Edición"
        >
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
        <div
          class="document-actions document-view-actions flex flex-wrap items-center gap-[0.3rem] p-1 rounded-lg bg-[rgba(59,130,246,0.1)]"
          role="group"
          aria-label="Visualización"
        >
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
        <div
          class="document-actions flex flex-wrap items-center gap-[0.3rem] p-1 rounded-lg bg-[rgba(100,116,139,0.09)]"
          role="group"
          aria-label="Archivo"
        >
          <button
            data-testid="document-bookmark"
            class="btn document-bookmark"
            type="button"
            [disabled]="!activePath()"
            [class]="bookmarked() ? 'text-[#a16207] bg-[#fef3c7] border-[#eab308]' : ''"
            [class.document-bookmarked]="bookmarked()"
            [attr.aria-pressed]="bookmarked()"
            (click)="toggleBookmark()"
          >
            <i [class]="bookmarked() ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'" aria-hidden="true"></i>
            <span>{{ bookmarked() ? 'Marcado' : 'Marcar' }}</span>
          </button>
          <button
            data-testid="document-close"
            class="btn document-close text-[#b91c1c]"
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

        @if (referenceHistory().length) {
          <div class="px-4 py-1">
            <button type="button" class="btn" [disabled]="editing() || saving()" (click)="backToReference()">
              ← Volver al documento anterior
            </button>
          </div>
        }
        @if (referenceError()) {
          <p class="px-4 text-sm text-red" role="alert">{{ referenceError() }}</p>
        }
        <div class="min-h-0 overflow-auto flex-1" data-document-scroll>
          <div data-testid="document-zoom-content" [style.zoom]="zoom() / 100">
            @if (resolvedKind() === 'markdown') {
              <article
                data-testid="document-content"
                class="md p-4"
                [innerHTML]="html()"
                (click)="followReference($event)"
              ></article>
            } @else {
              <app-document-content [kind]="resolvedKind()" [content]="content()" [path]="activePath()" />
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class DocumentViewerComponent implements OnDestroy {
  private readonly data = inject(ViewerDataService);
  private readonly drafts = inject(ArtifactDraftService);
  private readonly selectedDocument = inject(SelectedDocumentService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly referenceHistory = signal<readonly { path: string; kind: DocumentKind; scroll: number }[]>([]);
  protected readonly referenceError = signal('');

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
  private previousSpace = '';
  private draftBaseMtime: number | null = null;
  private saveInFlight = false;
  private savingPath: string | null = null;

  constructor() {
    effect(() => {
      this.referenceHistory.set([]);
      this.load(this.path(), this.kind());
    });
    effect(() => {
      const context = this.contextKey();
      if (this.previousContext !== null && context !== this.previousContext) {
        this.closed.emit();
      }
      this.previousContext = context;
    });
    effect(() => {
      const service = this.data as { activeSpace?: () => string };
      const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
      if (!space) return;
      if (this.previousSpace && space !== this.previousSpace) {
        const owner = spaceOfPath(this.activePath() || this.path());
        if (owner && owner !== space) this.closed.emit();
      }
      this.previousSpace = space;
    });
  }

  protected readonly fileLabel = computed(() => documentFileLabel(this.activePath()));
  protected readonly kindLabel = computed(() => KIND_LABELS[this.resolvedKind()]);

  ngOnDestroy(): void {
    this.documentSubscription?.unsubscribe();
    // El guardado en curso no se cancela: termina y limpia su borrador.
  }

  protected retry(): void {
    this.load(this.activePath() || this.path(), this.resolvedKind());
  }

  protected followReference(event: MouseEvent) {
    const target = markdownReferenceFromClick(event);
    if (!target || this.editing() || this.saving()) return;
    const current = this.activePath();
    const destination = resolveMarkdownReference(current, target, { documentOnly: true });
    if (!destination || !isSafeDocumentPath(destination.path)) {
      this.referenceError.set('La referencia no corresponde a un documento de este espacio.');
      return;
    }
    this.referenceError.set('');
    if (destination.path === current) {
      this.restoreReferenceScroll(destination.anchor);
      return;
    }
    const origin = { path: current, kind: this.resolvedKind(), scroll: this.referenceScroll()?.scrollTop ?? 0 };
    this.referenceHistory.update((history) => [...history.slice(-49), origin]);
    this.load(destination.path, null, () => this.restoreReferenceScroll(destination.anchor));
  }

  protected backToReference() {
    const origin = this.referenceHistory().at(-1);
    if (!origin || this.editing() || this.saving()) return;
    this.referenceHistory.update((history) => history.slice(0, -1));
    this.load(origin.path, origin.kind, () => this.restoreReferenceScroll('', origin.scroll));
  }

  private referenceScroll(): HTMLElement | null {
    let element = this.host.nativeElement.querySelector<HTMLElement>('[data-document-scroll]');
    while (element && element !== document.body) {
      if (/(auto|scroll)/.test(getComputedStyle(element).overflowY) && element.scrollHeight > element.clientHeight) {
        return element;
      }
      element = element.parentElement;
    }
    return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : null;
  }

  private restoreReferenceScroll(anchor: string, top = 0) {
    afterNextRender(
      () => {
        const scroll = this.referenceScroll();
        if (!scroll) return;
        scroll.scrollTop = top;
        if (!anchor) return;
        const heading = Array.from(this.host.nativeElement.querySelectorAll('article :is(h1,h2,h3,h4,h5,h6)')).find(
          (candidate) => candidate.id === anchor || slugifyHeading(candidate.textContent ?? '') === anchor,
        );
        if (heading) heading.scrollIntoView({ block: 'start', inline: 'nearest' });
      },
      { injector: this.injector },
    );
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
    const stored = this.drafts.getDraft(this.activePath());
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
      this.drafts.setDraft(this.activePath(), value, baseMtime);
      this.hasDraft.set(true);
    }
  }

  protected cancelEditing(): void {
    this.drafts.clearDraft(this.activePath());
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
        const stored = this.drafts.getDraft(path);
        if (stored && stored.content !== text && stored.content !== this.draft()) return;
        if (this.activePath() !== path) {
          this.drafts.clearDraft(path);
          return;
        }
        this.mtime.set(updatedMtime);
        // Si la persona escribió mientras se guardaba, ese texto no se descarta:
        // se conserva como borrador sobre la versión recién guardada.
        if (this.draft() !== text) {
          this.draftBaseMtime = updatedMtime;
          this.drafts.setDraft(path, this.draft(), updatedMtime);
          this.hasDraft.set(true);
          return;
        }
        this.drafts.clearDraft(path);
        this.draftBaseMtime = null;
        this.hasDraft.set(false);
        this.content.set(text);
        this.html.set(this.resolvedKind() === 'markdown' ? renderMarkdown(text, true) : '');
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
          this.drafts.setDraftError(path, message);
          if (this.activePath() === path) this.saveError.set(message);
          return;
        }
        // Conflicto de versión: se relee la versión actual y el borrador se
        // rebasa sobre ella, de modo que un nuevo guardado es una decisión
        // explícita de la persona y no una sobrescritura silenciosa.
        this.drafts.setDraftError(path, message);
        if (this.activePath() === path) this.saveError.set(message);
      },
    });
  }

  private load(path: string, kind: DocumentKind | null, loaded?: () => void): void {
    this.documentSubscription?.unsubscribe();
    this.documentSubscription = null;
    this.editing.set(false);
    this.editable.set(false);
    this.mtime.set(null);
    this.draftBaseMtime = null;
    this.saveError.set(null);
    this.error.set(null);
    this.referenceError.set('');
    this.content.set('');
    this.html.set('');

    const trimmed = (path ?? '').trim();
    // Un guardado en curso sobre el mismo documento sigue bloqueando el editor.
    if (!(this.saveInFlight && this.savingPath === trimmed)) this.saving.set(false);
    this.activePath.set(trimmed);
    const storedDraft = trimmed ? this.drafts.getDraft(trimmed) : null;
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

    this.selectedDocument.select(trimmed);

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
        this.html.set(resolved === 'markdown' ? renderMarkdown(document.content, true) : '');
        this.status.set(documentViewStatus(document.content));
        loaded?.();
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
