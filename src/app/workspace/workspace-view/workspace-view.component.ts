import {
  afterNextRender,
  Component,
  ElementRef,
  Injector,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  effect,
  inject,
} from '@angular/core';
import type { Subscription } from 'rxjs';
import { take } from 'rxjs';
import { Router } from '@angular/router';

import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { documentFileLabel, documentViewStatus } from '../../document/models/document-view.models';
import type { ArtifactAnalysis, FilterSelection, Section } from '../models/workspace.models';
import {
  createBlockIntent,
  resolveBlock,
  type BlockAiIntent,
  type BlockAction,
  type BlockContext,
  type BlockSelection,
  type BlockSource,
} from '../models/block-actions.models';
import { ArtifactAnalyzerService } from '../services/artifact-analyzer.service';
import { SelectedDocumentService } from '../../document/services/selected-document.service';
import { ContentViewComponent } from '../content-view/content-view.component';
import { OutlinePanelComponent } from '../outline-panel/outline-panel.component';
import { EditorPanelComponent } from '../editor-panel/editor-panel.component';
import { AiActionsService } from '../../ai/ai-actions.service';
import { ToolsPanelComponent } from '../tools-panel/tools-panel.component';
import type { ComparisonSelection } from '../tools-panel/tools-panel.models';

type WorkspaceState = 'empty' | 'loading' | 'ready' | 'empty-doc' | 'partial' | 'error';

function spaceOfPath(path: string): string {
  const match = /(?:^|\/)spaces\/([^/]+)\//.exec(String(path || '').replace(/\\/g, '/'));
  return match ? match[1] : '';
}

/** Workspace de solo lectura: carga un `.md`, índice y Previa/Raw (US1.1, US2.1). */
@Component({
  selector: 'aidlc-workspace-view',
  standalone: true,
  imports: [OutlinePanelComponent, ContentViewComponent, EditorPanelComponent, ToolsPanelComponent],
  template: `
    <div class="workspace min-h-0 bg-panel text-ink" data-testid="workspace">
      <header
        class="toolbar sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b border-border bg-panel px-4 py-2 backdrop-blur max-[42rem]:flex-wrap max-[42rem]:p-2"
      >
        @if (path) {
          <span class="min-w-0 truncate text-sm font-semibold" [title]="path" data-testid="workspace-file-name">
            {{ fileName }}
          </span>
        }
        @if (kind === 'markdown' && editable && !editorOpen) {
          <button
            #editButton
            class="min-h-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent bg-brand px-3 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--color-brand)_88%,#000)] focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 max-[42rem]:flex-auto"
            type="button"
            data-testid="workspace-edit"
            (click)="openEditor()"
          >
            Editar
          </button>
        }
        @if (path) {
          <button
            type="button"
            class="workspace-return min-h-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 max-[42rem]:flex-auto"
            data-testid="workspace-return"
            (click)="returnToList()"
          >
            Volver a artefactos
          </button>
        }
        <button
          type="button"
          class="min-h-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 max-[42rem]:flex-auto"
          data-testid="toggle-tools"
          [attr.aria-expanded]="toolsOpen"
          (click)="toolsOpen = !toolsOpen"
        >
          Herramientas IA
        </button>
      </header>

      @if (state === 'error') {
        <div
          class="banner error m-4 rounded-xl border border-[#dc2626] bg-panel p-4 text-ink"
          role="alert"
          data-testid="workspace-error"
        >
          {{ errorMessage }}
        </div>
      } @else if (state === 'loading') {
        <div class="banner m-4 rounded-xl border border-border bg-panel p-4 text-dim" data-testid="workspace-loading">
          Cargando…
        </div>
      } @else if (state === 'empty') {
        <div
          class="banner m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-panel p-4 text-dim"
          data-testid="workspace-empty"
        >
          No hay un artefacto seleccionado. Elige un archivo Markdown desde Intents o Pipeline.
          <button
            type="button"
            class="workspace-return min-h-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
            data-testid="workspace-empty-return"
            (click)="returnToList()"
          >
            Volver a Intents
          </button>
        </div>
      } @else if (state === 'empty-doc') {
        <div
          class="banner m-4 rounded-xl border border-border bg-panel p-4 text-dim"
          data-testid="workspace-empty-document"
        >
          El documento está vacío.
        </div>
      } @else {
        @if (state === 'partial') {
          <div
            class="banner warn m-4 rounded-xl border border-[#d97706] bg-panel p-4 text-ink"
            role="status"
            data-testid="workspace-partial"
          >
            No se pudo actualizar el documento. Se conserva la última versión cargada.
          </div>
        }
        @if (state === 'ready' || state === 'partial') {
          <div
            class="layout grid min-w-0 items-start max-[56rem]:grid-cols-[minmax(0,1fr)]"
            [class]="
              toolsOpen
                ? 'grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)_minmax(18rem,22rem)] max-[80rem]:grid-cols-[minmax(13rem,16rem)_minmax(0,1fr)]'
                : 'grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)]'
            "
            [class.with-tools]="toolsOpen"
          >
            <aidlc-outline-panel
              class="max-[56rem]:max-h-60"
              [sections]="sections"
              [showFilters]="kind === 'markdown'"
              [invariantCount]="analysis?.invariantCount ?? 0"
              [pendingTasksCount]="pendingTasksCount"
              [pendingTasksFilterActive]="filterSelection.pendingTasks"
              [invariantFilterActive]="filterSelection.invariants"
              [filtersActive]="filtersActive"
              [filterHasMatches]="filterHasMatches"
              [filterMatchesCount]="highlightLines.length"
              [activeSectionId]="activeSectionId"
              (jumpTo)="onJump($event)"
              (togglePendingTasks)="togglePendingTasks()"
              (toggleInvariants)="toggleInvariants()"
            />
            @if (editorOpen && kind === 'markdown' && editable) {
              <aidlc-editor-panel
                class="min-w-0"
                [path]="path"
                [content]="content"
                [baseMtime]="mtimeMs"
                [editable]="editable"
                [focusTarget]="focusTarget"
                [blockTarget]="editorTarget"
                (saved)="onEditorSaved($event)"
                (closed)="closeEditor()"
              />
            } @else {
              <aidlc-content-view
                [content]="content"
                [kind]="kind"
                [path]="path"
                [highlightLines]="highlightLines"
                [blockSource]="blockSource"
                [blockContext]="blockContext"
                [blockEditable]="editable"
                [blockAiAvailable]="true"
                [basePath]="comparison?.base?.path ?? ''"
                [baseVersion]="comparison?.base?.version?.id ?? ''"
                [targetPath]="comparison?.target?.path ?? ''"
                [targetVersion]="comparison?.target?.version?.id ?? ''"
                (blockSelected)="selectBlock($event)"
                (blockEdit)="openBlockEditor($event)"
                (blockAi)="deliverBlockIntent($event.context, $event.intent)"
              />
            }
            @if (toolsOpen) {
              <aidlc-tools-panel
                class="max-[80rem]:col-span-full max-[56rem]:col-auto"
                [intent]="intent"
                [stage]="stage"
                [path]="path"
                [activeUnit]="activeUnit"
                [selectedSectionId]="blockContext?.sectionId ?? ''"
                [selectedSectionTitle]="selectedSectionTitle"
                [editable]="editable"
                (compare)="onCompare($event)"
                (sectionAction)="onSectionAction($event)"
                (sectionJump)="jumpToSection($event)"
              />
            }
          </div>
        }
      }
    </div>
  `,
})
export class WorkspaceViewComponent implements OnChanges, OnDestroy {
  get fileName(): string {
    return documentFileLabel(this.path);
  }
  @Input() intent = '';
  activeSectionId = '';
  @Input() stage = '';
  @Input() phase = '';
  @Input() unit = '';
  @Input() returnTo = '';
  @Input() path = '';
  @Input() focusTarget?: string;
  @Input() blockAiConsumer?: (intent: BlockAiIntent) => void;

  state: WorkspaceState = 'empty';
  content = '';
  kind = 'markdown';
  sections: Section[] = [];
  analysis: ArtifactAnalysis | null = null;
  filterSelection: FilterSelection = { pendingTasks: false, invariants: false };
  highlightLines: number[] = [];
  contentRevision = 0;
  errorMessage = '';
  editable = false;
  mtimeMs = 0;
  editorOpen = false;
  blockSource: BlockSource | null = null;
  blockContext: BlockContext | null = null;
  editorTarget: { line: number } | null = null;
  toolsOpen = false;
  comparison: ComparisonSelection | null = null;
  activeUnit = '';
  @ViewChild('editButton') private editButton?: ElementRef<HTMLButtonElement>;
  @ViewChild(ContentViewComponent) private contentView?: ContentViewComponent;
  private readonly injector = inject(Injector);
  private readonly aiActions = inject(AiActionsService);
  private readonly selectedDocument = inject(SelectedDocumentService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private loadSubscription?: Subscription;
  private eventsSubscription?: Subscription;
  private refreshInProgress = false;
  private previousSpace = '';

  constructor(
    private readonly data: ViewerDataService,
    private readonly analyzer: ArtifactAnalyzerService,
    private readonly router: Router,
  ) {
    effect(() => {
      const service = this.data as { activeSpace?: () => string };
      const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
      if (!space) return;
      if (this.previousSpace && space !== this.previousSpace && this.path && spaceOfPath(this.path) !== space) {
        this.returnToList();
      }
      this.previousSpace = space;
    });
  }

  returnToList(): void {
    const destination =
      this.returnTo === '/pipeline' ||
      this.returnTo === '/codekb' ||
      this.returnTo === '/terminal' ||
      this.returnTo === '/intents'
        ? this.returnTo
        : '/intents';
    void this.router.navigateByUrl(destination);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['path']) return;
    this.eventsSubscription?.unsubscribe();
    if (this.path) {
      this.selectedDocument.select(this.path);
      this.load(this.path);
      if (typeof this.data.subscribeEvents === 'function') {
        this.eventsSubscription = this.data.subscribeEvents().subscribe({
          next: (event) => {
            // Backend invalidations intentionally have no path: refresh the active artifact.
            if (event.type === 'change' && this.path) this.load(this.path, true);
          },
          error: () => {
            // EventSource owns reconnect behavior; a stream setup failure is not a document refresh failure.
          },
        });
      }
    } else {
      this.loadSubscription?.unsubscribe();
      this.blockSource = this.blockContext = null;
      this.editorOpen = false;
      this.editable = false;
      this.state = 'empty';
    }
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();
  }

  load(path: string, refresh = false): void {
    this.loadSubscription?.unsubscribe();
    if (!refresh) this.refreshInProgress = false;
    const restoreFocus = this.contentView?.captureBlockFocus();
    if (!refresh) {
      this.blockSource = this.blockContext = null;
      this.editorOpen = false;
      this.editorTarget = null;
      this.editable = false;
      this.state = 'loading';
      this.errorMessage = '';
      this.analysis = null;
      this.sections = [];
      this.highlightLines = [];
    }
    this.refreshInProgress = refresh;
    this.loadSubscription = this.data
      .getDocument(path)
      .pipe(take(1))
      .subscribe({
        next: (document) => {
          this.refreshInProgress = false;
          this.errorMessage = '';
          this.kind = document.kind;
          this.content = document.content;
          this.editable =
            document.kind === 'markdown' && document.editable === true && typeof document.mtimeMs === 'number';
          this.mtimeMs = typeof document.mtimeMs === 'number' ? document.mtimeMs : 0;
          if (this.kind === 'markdown') {
            this.analyzeMarkdown(path);
          } else {
            this.filterSelection = { pendingTasks: false, invariants: false };
          }
          if (this.kind === 'image' || this.kind === 'html') this.state = 'ready';
          else this.state = documentViewStatus(document.content) === 'empty' ? 'empty-doc' : 'ready';
          if (restoreFocus)
            afterNextRender(
              () => {
                const document = this.host.nativeElement.ownerDocument;
                if (document.activeElement === document.body) this.contentView?.restoreBlockFocus(restoreFocus);
              },
              { injector: this.injector },
            );
        },
        error: (error: unknown) => {
          this.state = refresh ? 'partial' : 'error';
          this.errorMessage =
            error instanceof ViewerProblemError ? error.problem.title : 'No se pudo cargar el documento.';
          console.error('No se pudo cargar el documento', {
            status: error instanceof ViewerProblemError ? error.problem.status : 0,
          });
          this.refreshInProgress = false;
        },
      });
  }

  openEditor(): void {
    if (this.state !== 'ready' || this.kind !== 'markdown' || !this.editable) return;
    this.editorTarget = null;
    this.editorOpen = true;
  }

  selectBlock(selection: BlockSelection | null): void {
    if (!selection) this.blockContext = null;
    else if (this.blockSource && this.blockSource.path === this.path) {
      const context = resolveBlock(this.blockSource, selection);
      if (context) this.blockContext = context;
    }
  }

  openBlockEditor(context: BlockContext): void {
    const source = this.blockSource;
    if (!this.editable || !source || source.path !== this.path || context !== this.blockContext) return;
    const current = resolveBlock(source, context.selection);
    if (!current) return;
    this.editorTarget = { line: current.selection.startLine };
    this.editorOpen = true;
  }

  deliverBlockIntent(context: BlockContext | null, intent: BlockAiIntent): void {
    if (!this.blockSource || !context || context !== this.blockContext || this.path !== this.blockSource.path) return;
    const current = createBlockIntent(this.blockSource, context, intent.kind);
    if (current && current.path === intent.path && current.blockText === intent.blockText) {
      if (this.blockAiConsumer) this.blockAiConsumer(current);
      else this.aiActions.request(current);
    }
  }

  closeEditor(): void {
    const contextual = !!this.editorTarget;
    this.editorOpen = false;
    this.editorTarget = null;
    afterNextRender(
      () => {
        if (!contextual || !this.contentView?.focusBlockTrigger()) this.editButton?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  onEditorSaved(version: { content: string; mtimeMs: number }): void {
    this.content = version.content;
    this.mtimeMs = version.mtimeMs;
    this.analyzeMarkdown(this.path);
  }

  private analyzeMarkdown(path: string): void {
    this.blockContext = null;
    this.analysis = this.analyzer.analyze(this.content, String(++this.contentRevision));
    this.blockSource = { path, markdown: this.content, analysis: this.analysis };
    this.sections = this.analysis.sections;
    this.updateHighlightLines();
  }

  onJump(section: Section): void {
    this.activeSectionId = section.id;
    const target = this.host.nativeElement.ownerDocument.getElementById(section.id);
    if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ behavior: 'smooth' });
  }

  onCompare(selection: ComparisonSelection): void {
    this.comparison = selection;
    afterNextRender(() => this.contentView?.selectMode('diff'), { injector: this.injector });
  }

  get selectedSectionTitle(): string {
    const id = this.blockContext?.sectionId;
    return this.sections.find((section) => section.id === id)?.title ?? '';
  }

  jumpToSection(id: string): void {
    const section = this.sections.find((candidate) => candidate.id === id);
    if (section) this.onJump(section);
  }

  onSectionAction(action: BlockAction): void {
    const context = this.blockContext;
    if (!context || !this.blockSource) return;
    if (action === 'edit') this.openBlockEditor(context);
    else if (action === 'verify') this.contentView?.activateBlockAction('verify');
    else {
      const intent = createBlockIntent(this.blockSource, context, action);
      if (intent) this.deliverBlockIntent(context, intent);
    }
  }

  get pendingTasksCount(): number {
    return this.analysis?.tasks.filter((task) => !task.checked).length ?? 0;
  }

  get filtersActive(): boolean {
    return this.filterSelection.pendingTasks || this.filterSelection.invariants;
  }

  get filterHasMatches(): boolean {
    return !this.filtersActive || this.highlightLines.length > 0;
  }

  togglePendingTasks(): void {
    this.filterSelection = { ...this.filterSelection, pendingTasks: !this.filterSelection.pendingTasks };
    this.updateHighlightLines();
  }

  toggleInvariants(): void {
    this.filterSelection = { ...this.filterSelection, invariants: !this.filterSelection.invariants };
    this.updateHighlightLines();
  }

  private updateHighlightLines(): void {
    this.highlightLines = this.analysis ? this.analyzer.filterLines(this.analysis, this.filterSelection) : [];
  }
}
