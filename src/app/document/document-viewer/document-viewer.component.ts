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
      aria-label="Visor de documento"
      tabindex="0"
      (keydown.escape)="close()"
    >
      <header class="flex items-center gap-2 border-b border-border px-3 py-2">
        <i class="fa-solid fa-file-lines text-dim"></i>
        <span class="mono text-[12px] text-ink truncate">{{ fileLabel() }}</span>
        <span class="tag">{{ kindLabel() }}</span>
        <button
          data-testid="document-close"
          class="btn ml-auto"
          type="button"
          aria-label="Cerrar documento"
          (click)="close()"
        >
          <i class="fa-solid fa-xmark"></i>
          <span>Cerrar</span>
        </button>
      </header>

      @if (status() === 'loading' || status() === 'idle') {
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

        <div class="min-h-0 overflow-auto">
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
              <pre data-testid="document-text" class="m-3 whitespace-pre-wrap break-words text-[12.5px]">{{ content() }}</pre>
            }
          }
        </div>
      }
    </section>
  `,
})
export class DocumentViewerComponent implements OnDestroy {
  private readonly data = inject(ViewerDataService);

  readonly path = input<string>('');
  readonly kind = input<DocumentKind | null>(null);
  readonly closed = output<void>();

  protected readonly status = signal<ViewStatus>('idle');
  protected readonly error = signal<string | null>(null);
  protected readonly content = signal('');
  protected readonly html = signal('');
  protected readonly resolvedKind = signal<DocumentKind>('text');
  protected readonly activePath = signal('');

  private documentSubscription: Subscription | null = null;

  constructor() {
    effect(() => {
      this.load(this.path(), this.kind());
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
  }

  protected retry(): void {
    this.load(this.path(), this.kind());
  }

  protected close(): void {
    this.closed.emit();
  }

  private load(path: string, kind: DocumentKind | null): void {
    this.documentSubscription?.unsubscribe();
    this.documentSubscription = null;
    this.error.set(null);
    this.content.set('');
    this.html.set('');

    const trimmed = (path ?? '').trim();
    this.activePath.set(trimmed);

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

    const resolved =
      kind && KIND_LABELS[kind] ? kind : documentKindFromPath(trimmed);
    this.resolvedKind.set(resolved);

    if (resolved === 'image' || resolved === 'html') {
      this.status.set('success');
      return;
    }

    this.status.set('loading');
    this.documentSubscription = this.data.getDocument(trimmed).subscribe({
      next: (document) => {
        this.content.set(document.content);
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
