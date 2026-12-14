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
    <div class="workspace" data-testid="workspace">
      <header class="toolbar">
        <input type="search" placeholder="Buscar" aria-label="Buscar en el documento" data-testid="workspace-search" />
        @if (kind === 'markdown' && editable && !editorOpen) {
          <button #editButton type="button" data-testid="workspace-edit" (click)="openEditor()">Editar</button>
        }
        <button
          type="button"
          data-testid="toggle-tools"
          [attr.aria-expanded]="toolsOpen"
          (click)="toolsOpen = !toolsOpen"
        >
          Herramientas IA
        </button>
        <button type="button" data-testid="toggle-history">Historial</button>
      </header>

      @if (state === 'error') {
        <div class="banner error" role="alert" data-testid="workspace-error">{{ errorMessage }}</div>
      } @else if (state === 'loading') {
        <div class="banner" data-testid="workspace-loading">Cargando…</div>
      } @else if (state === 'empty' || state === 'empty-doc') {
        <div class="banner" data-testid="workspace-empty">No hay contenido para mostrar.</div>
      } @else if (state === 'partial') {
        <div class="banner warn" data-testid="workspace-partial">Contenido cargado; el refresco falló.</div>
      } @else {
        <div class="layout" [class.with-tools]="toolsOpen">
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
    </div>
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
    }
    .layout.with-tools {
      grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
    }
    @media (max-width: 70rem) {
      .layout.with-tools {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class WorkspaceViewComponent implements OnChanges, OnDestroy {
  @Input() intent = '';
  @Input() stage = '';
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

  constructor(
    private readonly data: ViewerDataService,
    private readonly analyzer: ArtifactAnalyzerService,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['path']) return;
    if (this.path) this.load(this.path);
    else {
      this.loadSubscription?.unsubscribe();
      this.blockSource = this.blockContext = null;
      this.editorOpen = false;
      this.editable = false;
      this.state = 'empty';
    }
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
  }

  load(path: string): void {
    this.loadSubscription?.unsubscribe();
    const restoreFocus = this.contentView?.captureBlockFocus();
    this.blockSource = this.blockContext = null;
    this.editorOpen = false;
    this.editorTarget = null;
    this.editable = false;
    this.state = 'loading';
    this.errorMessage = '';
    this.analysis = null;
    this.sections = [];
    this.highlightLines = [];
    this.loadSubscription = this.data
      .getDocument(path)
      .pipe(take(1))
      .subscribe({
        next: (document) => {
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
          this.state = 'error';
          this.errorMessage =
            error instanceof ViewerProblemError ? error.problem.title : 'No se pudo cargar el documento.';
          console.error('No se pudo cargar el documento', { path: this.path }, error);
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
