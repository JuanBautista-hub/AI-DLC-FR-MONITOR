import {
  AfterViewChecked,
  Component,
  ElementRef,
  EventEmitter,
  Injector,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, forkJoin, map, Observable, of, shareReplay, Subscription, switchMap, throwError } from 'rxjs';

import { slugifyHeading } from '../../document/models/document-view.models';
import { DocumentContentComponent } from '../../document/document-content/document-content.component';
import type { RenderedMarkdownBlock } from '../../document/models/document-view.models';
import type { ArtifactHistory, DiffResult } from '../models/artifact-history.models';
import type { BlockAiIntent, BlockContext, BlockSelection, BlockSource } from '../models/block-actions.models';
import type { BlockAction } from '../models/block-actions.models';
import { BlockActionsComponent } from '../block-actions/block-actions.component';
import { DiffEngine, DiffSelection } from '../services/diff-engine.service';
import { MarkdownRenderService } from '../services/markdown-render.service';
import { VersionHistoryClient } from '../services/version-history-client.service';

type ViewMode = 'preview' | 'raw' | 'diff';
type DiffState = { message: string; error?: boolean; result?: DiffResult };
const emptyHistory = { message: 'Sin historial Git disponible' };
type PreviewRow = { block: RenderedMarkdownBlock; selection: BlockSelection | null };
let nextActionsId = 0;

/** Pestañas Previa/Raw con render seguro (US2.1, AC2.1.1, AC5.2.1). */
@Component({
  selector: 'aidlc-content-view',
  standalone: true,
  imports: [BlockActionsComponent, DocumentContentComponent],
  template: `
    <div class="content-view" data-testid="content-view">
      <div class="tabs mb-4 flex flex-wrap gap-1 border-b border-border" role="tablist">
        <button
          type="button"
          class="rounded-t-lg px-3 py-2 text-sm text-dim transition-colors hover:bg-panel-2 hover:text-ink aria-selected:border-b-2 aria-selected:border-brand aria-selected:bg-panel aria-selected:text-brand focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
          role="tab"
          [attr.aria-selected]="mode === 'preview'"
          [class.active]="mode === 'preview'"
          (click)="selectMode('preview')"
          data-testid="tab-preview"
        >
          Vista Previa
        </button>
        <button
          type="button"
          class="rounded-t-lg px-3 py-2 text-sm text-dim transition-colors hover:bg-panel-2 hover:text-ink aria-selected:border-b-2 aria-selected:border-brand aria-selected:bg-panel aria-selected:text-brand focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
          role="tab"
          [attr.aria-selected]="mode === 'raw'"
          [class.active]="mode === 'raw'"
          (click)="selectMode('raw')"
          data-testid="tab-raw"
        >
          Código Fuente (Raw)
        </button>
        @if (kind === 'markdown' && path) {
          <button
            type="button"
            class="rounded-t-lg px-3 py-2 text-sm text-dim transition-colors hover:bg-panel-2 hover:text-ink aria-selected:border-b-2 aria-selected:border-brand aria-selected:bg-panel aria-selected:text-brand focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
            role="tab"
            id="artifact-diff-tab"
            aria-controls="artifact-diff-panel"
            [attr.aria-selected]="mode === 'diff'"
            [class.active]="mode === 'diff'"
            (click)="selectMode('diff')"
            data-testid="tab-diff"
          >
            Comparar Cambios (Diff)
          </button>
        }
      </div>
      @if (mode === 'raw') {
        <pre
          class="raw max-h-[calc(100vh-13rem)] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-panel p-5 font-mono text-sm leading-relaxed text-ink"
          data-testid="content-raw"
          >{{ content }}</pre>
      } @else if (mode === 'diff') {
        <section role="tabpanel" id="artifact-diff-panel" aria-labelledby="artifact-diff-tab">
          @if (diff.error) {
            <p role="alert" data-testid="diff-error">{{ diff.message }}</p>
            <button
              class="diff-refresh focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
              type="button"
              (click)="refreshDiff()"
              data-testid="diff-refresh"
            >
              Actualizar historial
            </button>
          } @else {
            <p role="status" data-testid="diff-status">{{ diff.message }}</p>
          }
          @if (diff.result; as result) {
            <div class="diff-result text-ink bg-panel" data-testid="diff-result">
              @for (hunk of result.hunks; track $index) {
                <strong>{{
                  hunk.type === 'add' ? 'Añadidas' : hunk.type === 'remove' ? 'Eliminadas' : 'Contexto'
                }}</strong>
                <div
                  class="diff-hunk font-[family-name:monospace] whitespace-pre-wrap [overflow-wrap:anywhere]"
                  [attr.data-diff-type]="hunk.type"
                >
                  @for (line of hunk.lines; track $index) {
                    <div>{{ hunk.type === 'add' ? '+ ' : hunk.type === 'remove' ? '− ' : '  ' }}{{ line }}</div>
                  }
                </div>
              }
            </div>
          }
        </section>
      } @else if (kind !== 'markdown') {
        <app-document-content [kind]="kind" [content]="content" [path]="path" />
      } @else {
        <article
          #previewRef
          class="preview md mx-auto w-full max-w-5xl rounded-xl border border-border bg-panel p-6 leading-relaxed text-ink shadow-sm"
          data-testid="content-preview"
        >
          @for (row of rows; track $index) {
            <div
              class="preview-block group min-w-0 [overflow-wrap:anywhere]"
              [class.is-highlighted]="isHighlighted(row.block)"
              [attr.data-source-start]="row.block.startLine"
              [attr.data-source-end]="row.block.endLine"
              data-testid="preview-block"
              (keydown.escape)="closeFromKeyboard($event, row, triggerHost)"
              #triggerHost
            >
              <div [innerHTML]="row.block.html"></div>
              @if (row.selection; as selection) {
                <button
                  class="block-trigger ml-auto my-1 flex w-fit cursor-pointer items-center gap-1 rounded-md border border-border bg-panel px-2 py-0.5 text-[11px] text-dim opacity-0 transition-[opacity,color,border-color] duration-150 hover:border-brand hover:text-brand group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-expanded:opacity-100 [@media(hover:none)]:opacity-100"
                  type="button"
                  data-testid="block-trigger"
                  [attr.aria-label]="'Acciones de este bloque, línea ' + selection.startLine"
                  [attr.aria-expanded]="row === activeRow"
                  [attr.aria-controls]="row === activeRow ? actionsId : null"
                  (click)="blockSelected.emit(row === activeRow ? null : selection)"
                >
                  Acciones de este bloque
                </button>
              }
              @if (row === activeRow && blockSource; as source) {
                <aidlc-block-actions
                  [id]="actionsId"
                  [source]="source"
                  [context]="blockContext"
                  [editable]="blockEditable"
                  [aiAvailable]="blockAiAvailable"
                  (edit)="blockEdit.emit($event)"
                  (ai)="blockAi.emit({ context: blockContext, intent: $event })"
                />
              }
            </div>
          }
        </article>
      }
    </div>
  `,
})
export class ContentViewComponent implements AfterViewChecked, OnChanges, OnDestroy {
  private readonly markdown = inject(MarkdownRenderService);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly histories = new Map<string, Observable<ArtifactHistory>>();
  private diffSubscription?: Subscription;
  @ViewChild('previewRef') private previewRef?: ElementRef<HTMLElement>;
  @ViewChild(BlockActionsComponent) private blockActions?: BlockActionsComponent;

  @Input() content = '';
  @Input() kind = 'markdown';
  @Input() path = '';
  @Input() highlightLines: readonly number[] = [];
  @Input() basePath = '';
  @Input() baseVersion = '';
  @Input() targetPath = '';
  @Input() targetVersion = '';
  @Input() blockSource: BlockSource | null = null;
  @Input() blockContext: BlockContext | null = null;
  @Input() blockEditable = false;
  @Input() blockAiAvailable = false;
  @Output() readonly blockSelected = new EventEmitter<BlockSelection | null>();
  @Output() readonly blockEdit = new EventEmitter<BlockContext>();
  @Output() readonly blockAi = new EventEmitter<{ context: BlockContext | null; intent: BlockAiIntent }>();
  readonly actionsId = `workspace-block-actions-${++nextActionsId}`;
  rows: PreviewRow[] = [];
  activeRow?: PreviewRow;
  private restoreTabFocus = false;
  private previousFocusedRow?: PreviewRow;
  private headingIdsDirty = true;
  mode: ViewMode = 'preview';
  diff: DiffState = emptyHistory;

  selectMode(mode: ViewMode): void {
    if (mode === this.mode) return;
    this.restoreTabFocus ||= this.hasBlockFocus();
    this.mode = mode;
    if (mode === 'preview') this.headingIdsDirty = true;
    this.blockSelected.emit(null);
    if (mode === 'diff') this.loadDiff();
    else this.clearDiff();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const focused = this.captureBlockFocus();
    if (changes['blockSource'] || changes['content'] || changes['kind']) {
      this.headingIdsDirty = true;
      const source = this.blockSource;
      this.rows = this.previewBlocks.map((block) => ({
        block,
        selection: source && {
          path: source.path,
          contentRevision: source.analysis.contentRevision,
          startLine: block.startLine,
          endLine: block.endLine,
        },
      }));
    }
    const context = this.blockContext;
    const active =
      context &&
      this.rows.find(
        ({ selection }) =>
          selection &&
          context.path === selection.path &&
          context.contentRevision === selection.contentRevision &&
          context.selection.startLine >= selection.startLine &&
          context.selection.startLine <= selection.endLine,
      );
    if (focused && active !== this.activeRow) this.previousFocusedRow = focused;
    this.activeRow = active || undefined;
    if (this.mode !== 'diff') return;
    if (this.kind !== 'markdown' || !this.path) {
      this.selectMode('preview');
    } else if (['path', 'basePath', 'baseVersion', 'targetPath', 'targetVersion'].some((key) => key in changes)) {
      if (changes['path']) this.clearDiff();
      this.loadDiff();
    }
  }

  hasBlockFocus(): boolean {
    const host = this.element.nativeElement;
    return !!host.querySelector(`#${this.actionsId}`)?.contains(host.ownerDocument.activeElement);
  }

  captureBlockFocus(): PreviewRow | undefined {
    return this.hasBlockFocus() ? this.activeRow : undefined;
  }

  restoreBlockFocus(previous: PreviewRow): void {
    if (this.mode === 'preview') {
      const index = this.rows.findIndex(
        ({ selection, block }) =>
          selection &&
          selection.path === previous.selection?.path &&
          block.startLine === previous.block.startLine &&
          block.endLine === previous.block.endLine &&
          block.html === previous.block.html,
      );
      const blocks = this.element.nativeElement.querySelectorAll<HTMLElement>('[data-testid="preview-block"]');
      const trigger = blocks[index]?.querySelector<HTMLButtonElement>('[data-testid="block-trigger"]');
      if (trigger) {
        trigger.focus();
        return;
      }
    }
    this.focusActiveTab();
  }

  focusActiveTab(): void {
    this.element.nativeElement.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
  }

  focusBlockTrigger(): boolean {
    const trigger = this.element.nativeElement.querySelector<HTMLButtonElement>(
      '[data-testid="block-trigger"][aria-expanded="true"]',
    );
    trigger?.focus();
    return !!trigger;
  }

  activateBlockAction(action: BlockAction): void {
    this.blockActions?.activate(action);
  }

  closeFromKeyboard(event: Event, row: PreviewRow, host: HTMLElement): void {
    if (row !== this.activeRow) return;
    event.preventDefault();
    event.stopPropagation();
    host.querySelector<HTMLButtonElement>('[data-testid="block-trigger"]')?.focus();
    this.blockSelected.emit(null);
  }

  ngOnDestroy(): void {
    this.clearDiff();
  }

  refreshDiff(): void {
    this.clearDiff();
    this.loadDiff();
  }

  private clearDiff(): void {
    this.diffSubscription?.unsubscribe();
    this.histories.clear();
  }

  private history(path: string): Observable<ArtifactHistory> {
    const cached = this.histories.get(path);
    if (cached) return cached;
    const history = this.injector
      .get(VersionHistoryClient)
      .history(path)
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));
    this.histories.set(path, history);
    return history;
  }

  private loadDiff(): void {
    this.diffSubscription?.unsubscribe();
    // El visor usa rutas relativas a la raíz configurada; C2 usa el prefijo público aidlc/.
    const current = this.path.startsWith('aidlc/') ? this.path : `aidlc/${this.path}`;
    const base = { path: this.basePath, version: this.baseVersion };
    const target = { path: this.targetPath, version: this.targetVersion };
    const comparing = base.path && target.path && base.version && target.version;
    const paths = [...new Set([current, comparing ? base.path : '', target.path].filter(Boolean))];
    this.diff = { message: 'Cargando historial Git…' };
    const requests = paths.map((path) =>
      this.history(path).pipe(
        map((history) => [path, history] as const),
        catchError((error) => throwError(() => ({ status: error.status, path }))),
      ),
    );
    this.diffSubscription = forkJoin(requests)
      .pipe(
        switchMap((entries): Observable<DiffState> => {
          const histories = new Map(entries);
          if (!comparing) {
            return of(
              histories.get(current)?.versions.length
                ? { message: 'Selecciona la versión base y la versión objetivo.' }
                : emptyHistory,
            );
          }
          return this.compare(base, target, histories);
        }),
        catchError((error) => of(this.historyFailure(error, target.path))),
      )
      .subscribe((state) => {
        this.diff = state;
      });
  }

  private historyFailure(error: { status?: number; path: string }, targetPath: string): DiffState {
    if (error.status === 404) {
      return error.path === targetPath
        ? { message: `El artefacto no está disponible en la etapa objetivo: ${targetPath}` }
        : { message: 'El artefacto no está disponible.', error: true };
    }
    return { message: 'No se pudo cargar el historial Git.', error: true };
  }

  private compare(
    base: DiffSelection,
    target: DiffSelection,
    histories: ReadonlyMap<string, ArtifactHistory>,
  ): Observable<DiffState> {
    if (!histories.get(base.path)?.versions.length || !histories.get(target.path)?.versions.length)
      return of(emptyHistory);
    this.diff = { message: 'Cargando versiones…' };
    return this.injector
      .get(DiffEngine)
      .compare(base, target, histories)
      .pipe(
        map((result) =>
          result.totalLines === 0
            ? { message: 'Sin diferencias entre estas versiones' }
            : {
                message: result.truncated
                  ? `Diff parcial: se muestran 1.000 de ${result.totalLines} líneas`
                  : 'Comparación disponible',
                result,
              },
        ),
        catchError((error: unknown) => {
          let message = 'No se pudieron comparar las versiones seleccionadas.';
          if (error instanceof HttpErrorResponse && error.status === 404) {
            message = 'La revisión ya no está disponible; actualiza el historial';
          } else if (
            error instanceof HttpErrorResponse &&
            error.status === 400 &&
            typeof error.error?.detail === 'string'
          ) {
            message = error.error.detail;
          }
          return of({ message, error: true });
        }),
      );
  }

  get preview(): string {
    return this.kind === 'markdown' ? this.markdown.render(this.content) : '';
  }

  get previewBlocks(): RenderedMarkdownBlock[] {
    return this.kind === 'markdown' ? this.markdown.renderBlocks(this.content) : [];
  }

  isHighlighted(block: RenderedMarkdownBlock): boolean {
    return this.highlightLines.some((line) => line >= block.startLine && line <= block.endLine);
  }

  /**
   * Angular elimina `id` del HTML sanitizado de `[innerHTML]`; se reasignan los
   * `id` de encabezado tras cada render (incluido volver de Raw a Previa) para
   * que el índice pueda saltar a ellos.
   */
  ngAfterViewChecked(): void {
    if (this.restoreTabFocus) {
      this.restoreTabFocus = false;
      this.focusActiveTab();
    } else if (this.previousFocusedRow) {
      this.restoreBlockFocus(this.previousFocusedRow);
    }
    this.previousFocusedRow = undefined;
    if (!this.headingIdsDirty || this.mode !== 'preview' || !this.previewRef) return;
    this.headingIdsDirty = false;
    const ids = new Map<string, number>();
    this.previewRef.nativeElement.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((node) => {
      const heading = node as HTMLElement;
      const slug = slugifyHeading(heading.textContent ?? '');
      const seen = ids.get(slug) ?? 0;
      ids.set(slug, seen + 1);
      heading.id = seen === 0 ? slug : `${slug}-${seen}`;
    });
  }
}
