import {
  afterNextRender,
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Injector,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';

import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { ArtifactDraftService } from '../services/artifact-draft.service';
import { MarkdownRenderService } from '../services/markdown-render.service';
import { editorOffset, insertTemplate, TEMPLATE_NAMES, type TemplateName } from '../models/editor-context.models';

@Component({
  selector: 'aidlc-editor-panel',
  standalone: true,
  template: `
    <section
      class="editor-panel m-4 rounded-xl border border-border bg-panel shadow-sm focus-visible:outline-3 focus-visible:outline-brand focus-visible:outline-offset-2 [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-brand [&_:focus-visible]:outline-offset-2"
      data-testid="editor-panel"
      aria-label="Editor Markdown"
    >
      <header
        class="editor-header sticky top-14 z-10 flex flex-wrap items-center gap-2 rounded-t-xl border-b border-border bg-panel px-4 py-3"
      >
        <h2 class="mr-auto text-[15px] font-semibold text-ink">Editar documento</h2>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent bg-brand px-3 py-1.5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--color-brand)_88%,#000)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          data-testid="editor-save"
          [disabled]="!editable || !dirty || saving"
          (click)="save()"
        >
          Guardar
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-1.5 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          data-testid="editor-copy"
          (click)="copyDraft()"
        >
          Copiar borrador
        </button>
        @if (conflict) {
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-1.5 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="editor-reload"
            (click)="reloadConfirmed()"
          >
            Recargar desde disco
          </button>
        }
        @if (permissionFailure) {
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-1.5 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="editor-refresh-permissions"
            (click)="refreshPermissions()"
          >
            Comprobar permisos
          </button>
        }
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-1.5 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          data-testid="editor-close"
          (click)="close()"
        >
          Cerrar
        </button>
      </header>
      <div class="flex flex-col gap-3 p-4">
        <p class="m-0 text-xs text-dim" aria-live="polite" role="status" data-testid="editor-status">{{ status }}</p>
        @if (error) {
          <p class="m-0 text-xs text-red" role="alert" data-testid="editor-error">{{ error }}</p>
        }
        @if (blockTarget && editable) {
          <fieldset class="templates m-0 flex flex-wrap items-center gap-2 border-0 p-0">
            <legend class="float-left mr-2 p-0 text-[11px] font-semibold uppercase tracking-widest text-dim">
              Insertar plantilla
            </legend>
            @for (name of templates; track name) {
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-panel-2 px-3 py-1 text-xs text-ink transition-colors duration-150 hover:bg-panel hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                data-testid="editor-template"
                [disabled]="saving"
                (click)="applyTemplate(name)"
              >
                {{ name }}
              </button>
            }
          </fieldset>
        }
        <div class="editor-columns grid grid-cols-2 gap-4 max-[56rem]:grid-cols-1">
          <label class="flex min-w-0 flex-col gap-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-widest text-dim">Fuente</span>
            <textarea
              #editor
              class="block w-full min-h-[60vh] resize-y rounded-lg border border-border bg-panel-2 p-3 font-mono text-[13px] leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-brand"
              data-testid="editor-source"
              [value]="draft"
              [readOnly]="!editable || saving"
              wrap="off"
              (input)="update($event)"
              (keydown.escape)="close()"
            ></textarea>
          </label>
          <div class="flex min-w-0 flex-col gap-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-widest text-dim" aria-hidden="true">Previa</span>
            <div
              class="md max-h-[60vh] overflow-auto rounded-lg border border-border bg-panel p-4"
              aria-label="Previa segura"
              data-testid="editor-preview"
              [innerHTML]="preview"
            ></div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class EditorPanelComponent implements AfterViewInit, OnChanges {
  @Input({ required: true }) path = '';
  @Input() content = '';
  @Input() baseMtime = 0;
  @Input() editable = false;
  @Input() focusTarget?: string;
  @Input() blockTarget: { line: number } | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<{ content: string; mtimeMs: number }>();
  @ViewChild('editor') private editor?: ElementRef<HTMLTextAreaElement>;

  draft = '';
  error = '';
  status = '';
  conflict = false;
  permissionFailure = false;
  saving = false;
  private initializedPath = '';
  private readonly injector = inject(Injector);
  readonly templates = TEMPLATE_NAMES;

  constructor(
    private readonly data: ViewerDataService,
    private readonly drafts: ArtifactDraftService,
    private readonly markdown: MarkdownRenderService,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (this.path !== this.initializedPath) this.loadDraft();
    if (!changes['blockTarget'] || !this.blockTarget) return;
    const { line } = this.blockTarget;
    const offset = editorOffset(this.content, this.draft, line);
    this.status =
      offset === null
        ? 'Editor abierto sin salto: la sección ya no se puede identificar con certeza en el borrador.'
        : `Editor enfocado en la línea ${line}.`;
    if (!changes['blockTarget'].firstChange) {
      afterNextRender(() => this.focusEditor(offset, line), { injector: this.injector });
    }
  }

  private loadDraft(): void {
    this.initializedPath = this.path;
    let stored = this.drafts.getDraft(this.path);
    if (!stored && this.path && Number.isFinite(this.baseMtime) && this.baseMtime >= 0) {
      this.drafts.setDraft(this.path, this.content, this.baseMtime);
      stored = this.drafts.getDraft(this.path);
    }
    this.draft = stored?.content ?? this.content;
  }

  ngAfterViewInit(): void {
    if (!this.blockTarget) {
      this.focusEditor(0, 1);
      return;
    }
    const { line } = this.blockTarget;
    this.focusEditor(editorOffset(this.content, this.draft, line), line);
  }

  private focusEditor(offset: number | null, line: number): void {
    const control = this.editor?.nativeElement;
    if (!control) return;
    control.focus();
    if (offset === null) return;
    control.setSelectionRange(offset, offset);
    control.scrollTop = offset === 0 ? 0 : (line - 1) * parseFloat(getComputedStyle(control).lineHeight);
  }

  get preview(): string {
    return this.markdown.render(this.draft);
  }

  get dirty(): boolean {
    return this.draft !== this.content;
  }

  update(event: Event): void {
    if (!this.editable || this.saving) return;
    const value = (event.target as HTMLTextAreaElement).value;
    const previous = this.draft.replace(/\r\n|\r/g, '\n');
    let start = 0;
    while (start < previous.length && start < value.length && previous[start] === value[start]) start++;
    let end = 0;
    while (
      end < previous.length - start &&
      end < value.length - start &&
      previous[previous.length - 1 - end] === value[value.length - 1 - end]
    )
      end++;
    const offset = (position: number): number => {
      let raw = 0;
      for (let normalized = 0; normalized < position; normalized++) {
        if (this.draft[raw] === '\r' && this.draft[raw + 1] === '\n') raw++;
        raw++;
      }
      return raw;
    };
    const newline = this.draft.match(/\r\n|\r|\n/)?.[0] ?? '\n';
    const inserted = value.slice(start, value.length - end).replace(/\n/g, newline);
    this.storeDraft(this.draft.slice(0, offset(start)) + inserted + this.draft.slice(offset(previous.length - end)));
  }

  applyTemplate(name: TemplateName): void {
    const control = this.editor?.nativeElement;
    if (!control || !this.editable || !this.blockTarget || this.saving) return;
    const inserted = insertTemplate(this.draft, control.selectionStart, name);
    this.storeDraft(inserted.content);
    control.value = inserted.content;
    control.focus();
    control.setSelectionRange(inserted.caret, inserted.caret);
  }

  private storeDraft(content: string): void {
    this.draft = content;
    this.drafts.setDraft(this.path, this.draft, this.baseMtime);
    this.status = this.dirty ? 'Cambios sin guardar.' : 'Sin cambios.';
  }

  save(): void {
    const stored = this.drafts.getDraft(this.path);
    if (!this.editable || !this.dirty || this.saving || !stored) return;
    this.saving = true;
    this.data.saveDocument(this.path, this.draft, stored.baseMtime).subscribe({
      next: (mtime) => {
        this.saving = false;
        this.baseMtime = mtime;
        this.content = this.draft;
        this.drafts.clearDraft(this.path);
        this.conflict = false;
        this.error = '';
        this.status = 'Guardado.';
        this.saved.emit({ content: this.content, mtimeMs: mtime });
      },
      error: (failure: unknown) => {
        this.saving = false;
        this.error = failure instanceof ViewerProblemError ? failure.problem.title : 'No se pudo guardar el documento.';
        this.drafts.setDraftError(this.path, this.error);
        this.conflict = failure instanceof ViewerProblemError && failure.problem.status === 409;
        this.permissionFailure = failure instanceof ViewerProblemError && failure.problem.status === 403;
        this.status = this.conflict ? 'Conflicto: borrador conservado.' : 'Error: borrador conservado.';
      },
    });
  }

  async copyDraft(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.draft);
      this.status = 'Borrador copiado.';
    } catch {
      this.editor?.nativeElement.select();
      this.status = 'Selecciona el texto para copiarlo manualmente.';
    }
  }

  reloadConfirmed(): void {
    if (!this.conflict || !window.confirm('¿Descartar el borrador y recargar el archivo desde disco?')) return;
    this.data.getDocument(this.path).subscribe({
      next: (document) => {
        this.drafts.clearDraft(this.path);
        this.content = document.content;
        this.draft = document.content;
        this.baseMtime = document.mtimeMs ?? this.baseMtime;
        this.editable = document.editable === true;
        this.conflict = false;
        this.status = 'Documento recargado.';
      },
      error: () => {
        this.error = 'No se pudo recargar el documento; el borrador se conserva.';
      },
    });
  }

  refreshPermissions(): void {
    this.data.getDocument(this.path).subscribe({
      next: (document) => {
        this.editable = document.kind === 'markdown' && document.editable === true;
        this.permissionFailure = false;
        this.status = this.editable
          ? 'Permiso confirmado. Puedes guardar explícitamente.'
          : 'Documento de solo lectura; borrador conservado.';
      },
      error: () => {
        this.status = 'No se pudieron comprobar los permisos.';
      },
    });
  }

  close(): void {
    this.closed.emit();
  }
}
