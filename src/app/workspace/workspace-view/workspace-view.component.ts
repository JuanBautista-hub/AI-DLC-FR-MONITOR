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
  inject,
} from '@angular/core';
import type { Subscription } from 'rxjs';
import { take } from 'rxjs';
import { Router } from '@angular/router';

import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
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
import { ContentViewComponent } from '../content-view/content-view.component';
import { OutlinePanelComponent } from '../outline-panel/outline-panel.component';
import { EditorPanelComponent } from '../editor-panel/editor-panel.component';
import { AiActionsService } from '../../ai/ai-actions.service';
import { ToolsPanelComponent } from '../tools-panel/tools-panel.component';
import type { ComparisonSelection } from '../tools-panel/tools-panel.models';

type WorkspaceState = 'empty' | 'loading' | 'ready' | 'empty-doc' | 'partial' | 'error';

/** Workspace de solo lectura: carga un `.md`, índice y Previa/Raw (US1.1, US2.1). */
@Component({
  selector: 'aidlc-workspace-view',
  standalone: true,
  imports: [OutlinePanelComponent, ContentViewComponent, EditorPanelComponent, ToolsPanelComponent],
  template: `
    <div class="workspace min-h-0 bg-bg text-ink" data-testid="workspace">
      <header class="toolbar sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b border-border bg-panel/95 px-4 py-2 backdrop-blur">
        <input class="min-w-32 max-w-md flex-1 rounded-lg border border-border bg-panel px-3 py-2 text-ink placeholder:text-dim" type="search" placeholder="Buscar" aria-label="Buscar en el documento" data-testid="workspace-search" />
        @if (kind === 'markdown' && editable && !editorOpen) {
          <button #editButton class="rounded-lg border border-border bg-panel px-3 py-2 text-sm text-ink hover:bg-panel-2" type="button" data-testid="workspace-edit" (click)="openEditor()">Editar</button>
        }
        @if (path) {
          <button type="button" class="workspace-return rounded-lg border border-border bg-panel px-3 py-2 text-sm text-ink hover:bg-panel-2" data-testid="workspace-return" (click)="returnToList()">Volver a artefactos</button>
        }
        <button
          type="button"
          class="rounded-lg border border-border bg-panel px-3 py-2 text-sm text-ink hover:bg-panel-2"
          data-testid="toggle-tools"
          [attr.aria-expanded]="toolsOpen"
          (click)="toolsOpen = !toolsOpen"
        >
          Herramientas IA
        </button>
        <button class="rounded-lg border border-border bg-panel px-3 py-2 text-sm text-ink hover:bg-panel-2" type="button" data-testid="toggle-history">Historial</button>
      </header>

      @if (state === 'error') {
        <div class="banner error m-4 rounded-xl border border-red bg-red-soft p-4 text-ink" role="alert" data-testid="workspace-error">{{ errorMessage }}</div>
      } @else if (state === 'loading') {
        <div class="banner m-4 rounded-xl border border-border bg-panel p-4 text-dim" data-testid="workspace-loading">Cargando…</div>
      } @else if (state === 'empty' || state === 'empty-doc') {
        <div class="banner m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-panel p-4 text-dim" data-testid="workspace-empty">
          No hay un artefacto seleccionado. Elige un archivo Markdown desde Intents o Pipeline.
          <button type="button" class="workspace-return rounded-lg border border-border bg-panel px-3 py-2 text-sm text-ink hover:bg-panel-2" (click)="returnToList()">Volver a Intents</button>
        </div>
      } @else {
        @if (state === 'partial') {
          <div class="banner warn m-4 rounded-xl border border-yellow bg-yellow-soft p-3 text-ink" role="status" data-testid="workspace-partial">
            No se pudo actualizar el documento. Se conserva la última versión cargada.
          </div>
        }
        @if (state === 'ready' || state === 'partial') {
          <div class="layout grid min-w-0 grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)] items-start [&.with-tools]:grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)_minmax(18rem,22rem)]" [class.with-tools]="toolsOpen">
            <aidlc-outline-panel
              [sections]="sections"
              [showFilters]="kind === 'markdown'"
              [invariantCount]="analysis?.invariantCount ?? 0"
              [pendingTasksCount]="pendingTasksCount"
              [pendingTasksFilterActive]="filterSelection.pendingTasks"
              [invariantFilterActive]="filterSelection.invariants"
              [filtersActive]="filtersActive"
              [filterHasMatches]="filterHasMatches"
              [filterMatchesCount]="highlightLines.length"
              (jumpTo)="onJump($event)"
              (togglePendingTasks)="togglePendingTasks()"
              (toggleInvariants)="toggleInvariants()"
            />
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
            @if (toolsOpen) {
              <aidlc-tools-panel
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
                (togglePendingTasks)="togglePendingTasks()"
                (toggleInvariants)="toggleInvariants()"
              />
            }
          </div>
          @if (editorOpen && kind === 'markdown' && editable) {
            <aidlc-editor-panel
              [path]="path"
              [content]="content"
              [baseMtime]="mtimeMs"
              [editable]="editable"
              [focusTarget]="focusTarget"
              [blockTarget]="editorTarget"
              (saved)="onEditorSaved($event)"
              (closed)="closeEditor()"
            />
          }
        }
      }
    </div>
  `,
  styles: `
    .workspace {
      --workspace-border: var(--color-border, #dbe2ea);
      --workspace-panel: var(--color-panel, #fff);
      --workspace-ink: var(--color-ink, #172033);
      color: var(--workspace-ink);
      min-height: 0;
      background: var(--workspace-panel);
    }
    .toolbar {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      min-height: 3.5rem;
      padding: 0.5rem 1rem;
      border-bottom: 1px solid var(--workspace-border);
      background: var(--workspace-panel);
    }
    .toolbar input[type='search'] {
      flex: 1 1 14rem;
      min-width: 8rem;
      max-width: 28rem;
      height: 2.5rem;
      padding: 0 0.75rem;
      border: 1px solid var(--workspace-border);
      border-radius: 0.5rem;
      color: var(--workspace-ink);
      background: var(--workspace-panel);
    }
    .toolbar button,
    .workspace-return {
      min-height: 2.5rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--workspace-border);
      border-radius: 0.5rem;
      color: var(--workspace-ink);
      background: var(--workspace-panel);
      font: inherit;
      cursor: pointer;
    }
    .toolbar button:hover,
    .workspace-return:hover {
      background: color-mix(in srgb, var(--workspace-border) 30%, var(--workspace-panel));
    }
    .toolbar :is(button, input):focus-visible,
    .workspace-return:focus-visible {
      outline: 2px solid var(--color-brand, #4f46e5);
      outline-offset: 2px;
    }
    .banner {
      margin: 1rem;
      padding: 1rem;
      border: 1px solid var(--workspace-border);
      border-radius: 0.75rem;
      background: var(--workspace-panel);
    }
    .banner.error { border-color: #dc2626; }
    .banner.warn { border-color: #d97706; }
    @media (max-width: 80rem) {
      .layout.with-tools {
        grid-template-columns: minmax(13rem, 16rem) minmax(0, 1fr);
      }
      .layout.with-tools > aidlc-tools-panel {
        grid-column: 1 / -1;
      }
    }
    @media (max-width: 56rem) {
      .layout,
      .layout.with-tools { grid-template-columns: minmax(0, 1fr); }
      .layout > aidlc-outline-panel { max-height: 15rem; }
      .layout.with-tools > aidlc-tools-panel { grid-column: auto; }
    }
    @media (max-width: 42rem) {
      .toolbar { flex-wrap: wrap; padding: 0.5rem; }
      .toolbar input[type='search'] { flex-basis: 100%; max-width: none; }
      .toolbar button { flex: 1 1 auto; }
    }
  `,
})
export class WorkspaceViewComponent implements OnChanges, OnDestroy {
  @Input() intent = '';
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
  toolsOpen = true;
  comparison: ComparisonSelection | null = null;
  activeUnit = '';
  @ViewChild('editButton') private editButton?: ElementRef<HTMLButtonElement>;
  @ViewChild(ContentViewComponent) private contentView?: ContentViewComponent;
  private readonly injector = inject(Injector);
  private readonly aiActions = inject(AiActionsService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private loadSubscription?: Subscription;
  private eventsSubscription?: Subscription;
  private refreshInProgress = false;

  constructor(
    private readonly data: ViewerDataService,
    private readonly analyzer: ArtifactAnalyzerService,
    private readonly router: Router,
  ) {}

  returnToList(): void {
    const destination = this.returnTo === '/pipeline' || this.returnTo === '/intents' ? this.returnTo : '/intents';
    void this.router.navigateByUrl(destination);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['path']) return;
    this.eventsSubscription?.unsubscribe();
    if (this.path) {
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
          else this.state = document.content.trim().length === 0 ? 'empty-doc' : 'ready';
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
