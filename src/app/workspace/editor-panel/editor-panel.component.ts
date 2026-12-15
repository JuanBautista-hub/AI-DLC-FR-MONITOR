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
    <section class="editor-panel" data-testid="editor-panel" aria-label="Editor Markdown">
      <h2>Editar documento</h2>
      <p aria-live="polite" role="status" data-testid="editor-status">{{ status }}</p>
      @if (error) {
        <p role="alert" data-testid="editor-error">{{ error }}</p>
      }
      @if (blockTarget && editable) {
        <fieldset class="templates">
          <legend>Insertar plantilla</legend>
          @for (name of templates; track name) {
            <button type="button" data-testid="editor-template" [disabled]="saving" (click)="applyTemplate(name)">
              {{ name }}
            </button>
          }
        </fieldset>
      }
      <div class="editor-columns">
        <label
          >Fuente
          <textarea
            #editor
            data-testid="editor-source"
            [value]="draft"
            [readOnly]="!editable || saving"
            wrap="off"
            (input)="update($event)"
            (keydown.escape)="close()"
          ></textarea>
        </label>
        <div aria-label="Previa segura" data-testid="editor-preview" [innerHTML]="preview"></div>
      </div>
      <button type="button" data-testid="editor-save" [disabled]="!editable || !dirty || saving" (click)="save()">
        Guardar
      </button>
      <button type="button" data-testid="editor-copy" (click)="copyDraft()">Copiar borrador</button>
      @if (conflict) {
        <button type="button" data-testid="editor-reload" (click)="reloadConfirmed()">Recargar desde disco</button>
      }
      @if (permissionFailure) {
        <button type="button" data-testid="editor-refresh-permissions" (click)="refreshPermissions()">
          Comprobar permisos
        </button>
      }
      <button type="button" data-testid="editor-close" (click)="close()">Cerrar</button>
    </section>
  `,
  styles: [
    `
      .editor-panel {
        padding: 1rem;
        border: 1px solid var(--color-border, #d9e0ea);
      }
      .editor-columns {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1rem;
      }
      textarea {
        display: block;
        width: 100%;
        min-height: 24rem;
        line-height: 1.5;
      }
      .templates {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
      }
      .templates button {
        color: #172033;
        background: #f4f7ff;
        border: 1px solid #65778d;
        padding: 0.25rem 0.5rem;
      }
      :focus-visible {
        outline: 3px solid #2563eb;
        outline-offset: 2px;
      }
    `,
  ],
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
