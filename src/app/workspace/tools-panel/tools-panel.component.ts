import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { finalize, take } from 'rxjs';

import { ViewerDataService } from '../../intents/services/viewer-data.service';
import type { IntentDetail, StageArtifact } from '../../intents/models/intent-view.models';
import { AiActionsService } from '../../ai/ai-actions.service';
import type { ArtifactHistory, VersionInfo } from '../models/artifact-history.models';
import { VersionHistoryClient } from '../services/version-history-client.service';
import {
  canCompareSelections,
  isCurrentSelectionRequest,
  isSelectableArtifact,
  quickQueryIsAccepted,
  type ComparisonSelection,
  type PanelLoadState,
} from './tools-panel.models';
import type { BlockAction } from '../models/block-actions.models';

const QUICK_QUERIES = ['Explicar este artefacto', 'Identificar dudas y riesgos', 'Proponer próximos pasos'] as const;

@Component({
  selector: 'aidlc-tools-panel',
  standalone: true,
  template: `
    <aside
      class="tools-panel flex flex-col gap-1 border-l border-border bg-panel p-4 pb-24 text-ink [overflow-wrap:anywhere]"
      aria-label="Herramientas AI-DLC"
      data-testid="tools-panel"
    >
      <h2 [class]="headingClass">Contexto</h2>
      <dl
        class="mb-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px] [&_dd]:m-0 [&_dd]:text-dim [&_dt]:font-semibold [&_dt]:text-ink"
      >
        <dt>Intent</dt>
        <dd>{{ intent || 'No disponible' }}</dd>
        <dt>Rama</dt>
        <dd>
          @if (branchState() === 'loading') {
            Cargando rama…
          } @else if (branchState() === 'error') {
            Rama no disponible
          } @else if (branchState() === 'absent') {
            Dato de rama ausente
          } @else if (branchState() === 'null') {
            Sin repositorio Git
          } @else {
            {{ branch() }}
          }
        </dd>
        <dt>Etapa activa</dt>
        <dd>{{ activeStage() || stage || 'No disponible' }}</dd>
        <dt>Unidad</dt>
        <dd>{{ activeUnit || resolvedUnit() || 'No disponible' }}</dd>
      </dl>

      <h2 [class]="headingClass">Comparar etapas</h2>
      <label for="tools-target-stage" class="mt-2 block text-[13px] font-semibold text-ink">Etapa de destino</label>
      <select
        [class]="selectClass"
        id="tools-target-stage"
        data-testid="target-stage"
        [disabled]="detailState() === 'loading' || detailState() === 'error'"
        (change)="selectStage($any($event.target).value)"
      >
        <option value="">Selecciona una etapa</option>
        @for (candidate of candidates(); track candidate.id) {
          <option [value]="candidate.id">{{ candidate.phase }} / {{ candidate.name }}</option>
        }
      </select>
      @if (detailState() === 'loading') {
        <p role="status">Cargando etapas…</p>
      }
      @if (detailState() === 'error') {
        <p role="alert">{{ detailError() }}</p>
        <button type="button" [class]="buttonClass" data-testid="retry-detail" (click)="loadDetail()">
          Reintentar etapas
        </button>
      }
      @if (stageState() === 'loading') {
        <p role="status">Cargando artefactos…</p>
      }
      @if (stageState() === 'error') {
        <p role="alert">{{ stageError() }}</p>
        <button type="button" [class]="buttonClass" data-testid="retry-stage" (click)="loadSelectedStage()">
          Reintentar artefactos
        </button>
      }
      @if (stageState() === 'empty') {
        <p role="status">La etapa no tiene artefactos disponibles.</p>
      }
      @if (artifacts().length) {
        <label for="tools-target-artifact" class="mt-2 block text-[13px] font-semibold text-ink"
          >Artefacto destino</label
        >
        <select
          [class]="selectClass"
          id="tools-target-artifact"
          data-testid="target-artifact"
          (change)="selectArtifact($any($event.target).value)"
        >
          <option value="">Selecciona un artefacto</option>
          @for (artifact of artifacts(); track artifact.path) {
            <option [value]="artifact.path">{{ artifact.unit ? artifact.unit + ' / ' : '' }}{{ artifact.name }}</option>
          }
        </select>
      }
      @if (baseHistoryState() === 'loading') {
        <p role="status">Cargando revisiones base…</p>
      }
      @if (baseHistoryState() === 'error') {
        <p role="alert">{{ baseError() }}</p>
      }
      @if (baseVersions().length) {
        <label for="tools-base-version" class="mt-2 block text-[13px] font-semibold text-ink">Revisión base</label>
        <select
          [class]="selectClass"
          id="tools-base-version"
          data-testid="base-version"
          (change)="selectBaseVersion($any($event.target).value)"
        >
          <option value="">Selecciona una revisión base</option>
          @for (version of baseVersions(); track version.id) {
            <option [value]="version.id">{{ version.message || version.commit }}</option>
          }
        </select>
      }
      @if (targetHistoryState() === 'loading') {
        <p role="status">Cargando revisiones destino…</p>
      }
      @if (targetHistoryState() === 'error') {
        <p role="alert">{{ targetError() }}</p>
      }
      @if (targetVersions().length) {
        <label for="tools-target-version" class="mt-2 block text-[13px] font-semibold text-ink">Revisión destino</label>
        <select
          [class]="selectClass"
          id="tools-target-version"
          data-testid="target-version"
          (change)="selectTargetVersion($any($event.target).value)"
        >
          <option value="">Selecciona una revisión destino</option>
          @for (version of targetVersions(); track version.id) {
            <option [value]="version.id">{{ version.message || version.commit }}</option>
          }
        </select>
      }
      <p class="selection [overflow-wrap:anywhere]" aria-live="polite">{{ selectionSummary() }}</p>
      <button
        type="button"
        [class]="primaryClass"
        data-testid="compare-confirm"
        [disabled]="!canCompare()"
        (click)="confirmCompare()"
      >
        Comparar selecciones
      </button>

      <h2 [class]="headingClass">Consultas rápidas</h2>
      @for (query of quickQueries; track query) {
        <button
          type="button"
          [class]="buttonClass"
          [attr.data-testid]="'quick-query-' + $index"
          (click)="requestQuickQuery(query, $event.currentTarget)"
        >
          {{ query }}
        </button>
      }
      <p role="status" aria-live="polite">{{ aiNotice() }}</p>
      <h2 [class]="headingClass">Sección seleccionada</h2>
      @if (selectedSectionId) {
        <p>{{ selectedSectionTitle }}</p>
        <button
          type="button"
          [class]="buttonClass"
          data-testid="section-jump"
          (click)="sectionJump.emit(selectedSectionId)"
        >
          Saltar a la sección
        </button>
      } @else {
        <p>Selecciona un bloque en el documento para activar sus acciones.</p>
      }
      @if (selectedSectionId) {
        <div class="mt-2 flex flex-col gap-1.5" role="group" aria-label="Acciones de la sección seleccionada">
          @for (action of sectionActions; track action) {
            @if (action !== 'edit' || editable) {
              <button
                type="button"
                [class]="action === 'edit' ? primaryClass : buttonClass"
                [attr.data-testid]="'section-action-' + action"
                [disabled]="!selectedSectionId"
                (click)="sectionAction.emit(action)"
              >
                {{ actionLabel(action) }}
              </button>
            }
          }
        </div>
      }
    </aside>
  `,
  host: { class: 'block min-w-64 text-ink' },
})
export class ToolsPanelComponent implements OnChanges {
  readonly headingClass = 'mt-4 mb-1 text-[11px] font-semibold uppercase tracking-widest text-dim first:mt-0';
  readonly selectClass =
    'my-1 w-full max-w-full rounded-lg border border-border bg-panel-2 px-2.5 py-1.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50';
  readonly buttonClass =
    'my-0.5 inline-flex w-full cursor-pointer select-none items-center justify-start gap-1.5 rounded-lg border border-border bg-panel px-3 py-1.5 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50';
  readonly primaryClass =
    'my-0.5 inline-flex w-full cursor-pointer select-none items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3 py-1.5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--color-brand)_88%,#000)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50';

  @Input() intent = '';
  @Input() stage = '';
  @Input() path = '';
  @Input() activeUnit = '';
  @Input() selectedSectionId = '';
  @Input() selectedSectionTitle = '';
  @Input() editable = false;
  @Output() readonly compare = new EventEmitter<ComparisonSelection>();
  @Output() readonly sectionAction = new EventEmitter<BlockAction>();
  @Output() readonly sectionJump = new EventEmitter<string>();
  @Output() readonly togglePendingTasks = new EventEmitter<void>();
  @Output() readonly toggleInvariants = new EventEmitter<void>();

  private readonly data = inject(ViewerDataService);
  private readonly historyClient = inject(VersionHistoryClient);
  private readonly aiActions = inject(AiActionsService);
  readonly quickQueries = QUICK_QUERIES;
  readonly sectionActions: readonly BlockAction[] = ['edit', 'ask', 'summarize', 'verify'];
  readonly detailState = signal<PanelLoadState>('idle');
  readonly detailError = signal('');
  readonly candidates = signal<readonly IntentDetail['stages'][number][]>([]);
  readonly stageState = signal<PanelLoadState>('idle');
  readonly stageError = signal('');
  readonly artifacts = signal<StageArtifact[]>([]);
  readonly baseHistoryState = signal<PanelLoadState>('idle');
  readonly targetHistoryState = signal<PanelLoadState>('idle');
  readonly baseError = signal('');
  readonly targetError = signal('');
  readonly baseVersions = signal<readonly VersionInfo[]>([]);
  readonly targetVersions = signal<readonly VersionInfo[]>([]);
  readonly baseVersion = signal<VersionInfo | null>(null);
  readonly targetVersion = signal<VersionInfo | null>(null);
  readonly selectedStageId = signal('');
  readonly targetPath = signal('');
  readonly branchState = signal<'loading' | 'known' | 'null' | 'absent' | 'error'>('loading');
  readonly branch = signal('');
  readonly aiNotice = signal('');
  readonly activeStage = signal('');
  readonly resolvedUnit = signal('');
  private detailRequest = 0;
  private stageRequest = 0;
  private baseRequest = 0;
  private targetRequest = 0;

  actionLabel(action: BlockAction): string {
    return { edit: 'Editar', ask: 'Preguntar IA', summarize: 'Resumir', verify: 'Verificar Invariantes' }[action];
  }

  ngOnChanges(): void {
    this.invalidateSelections();
    if (this.intent) this.loadDetail();
    if (this.path) this.loadBaseHistory();
  }

  loadDetail(): void {
    if (!this.intent) return;
    const request = ++this.detailRequest;
    this.detailState.set('loading');
    this.detailError.set('');
    this.data
      .getIntentState(this.intent)
      .pipe(take(1))
      .subscribe({
        next: (detail) => {
          if (request !== this.detailRequest) return;
          this.candidates.set(detail.stages ?? []);
          this.activeStage.set(detail.activeStage || detail.current);
          this.resolvedUnit.set(detail.live?.unit ?? '');
          this.detailState.set(detail.stages?.length ? 'ready' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.detailRequest) return;
          this.detailState.set('error');
          this.detailError.set(errorMessage(error, 'No se pudieron cargar las etapas.'));
        },
      });
  }

  selectStage(id: string): void {
    this.selectedStageId.set(id);
    this.stageRequest++;
    this.targetRequest++;
    this.artifacts.set([]);
    this.targetPath.set('');
    this.targetVersions.set([]);
    this.targetVersion.set(null);
    this.stageState.set('idle');
    this.targetHistoryState.set('idle');
    if (id) this.loadSelectedStage();
  }

  loadSelectedStage(): void {
    const stage = this.candidates().find((candidate) => candidate.id === this.selectedStageId());
    if (!stage || !this.intent) return;
    const request = ++this.stageRequest;
    this.stageState.set('loading');
    this.stageError.set('');
    this.data
      .getStageFiles(this.intent, stage.phase, stage.name)
      .pipe(take(1))
      .subscribe({
        next: (files) => {
          if (request !== this.stageRequest) return;
          const safe = files.filter(isSelectableArtifact);
          this.artifacts.set(safe);
          this.stageState.set(safe.length ? 'ready' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.stageRequest) return;
          this.stageState.set('error');
          this.stageError.set(errorMessage(error, 'No se pudieron cargar los artefactos.'));
        },
      });
  }

  selectArtifact(path: string): void {
    const artifact = this.artifacts().find((candidate) => candidate.path === path);
    this.targetPath.set(artifact?.path ?? '');
    this.targetRequest++;
    this.targetVersions.set([]);
    this.targetVersion.set(null);
    if (!artifact) {
      this.targetHistoryState.set('idle');
      return;
    }
    const request = ++this.targetRequest;
    this.targetHistoryState.set('loading');
    this.targetError.set('');
    this.historyClient
      .history(artifact.path)
      .pipe(take(1))
      .subscribe({
        next: (history) => {
          if (!isCurrentSelectionRequest(request, this.targetRequest, this.targetPath(), artifact.path)) return;
          this.targetVersions.set(history.versions ?? []);
          this.targetHistoryState.set(history.versions?.length ? 'ready' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.targetRequest) return;
          this.targetHistoryState.set('error');
          this.targetError.set(errorMessage(error, 'No se pudo cargar el historial destino.'));
        },
      });
  }

  selectBaseVersion(id: string): void {
    this.baseVersion.set(this.baseVersions().find((version) => version.id === id) ?? null);
  }

  selectTargetVersion(id: string): void {
    this.targetVersion.set(this.targetVersions().find((version) => version.id === id) ?? null);
  }

  canCompare(): boolean {
    return canCompareSelections(
      this.path,
      this.baseVersion()?.id ?? '',
      this.targetPath(),
      this.targetVersion()?.id ?? '',
    );
  }

  confirmCompare(): void {
    const base = this.baseVersion();
    const target = this.targetVersion();
    if (!this.canCompare() || !base || !target) return;
    this.compare.emit({
      base: { path: publicPath(this.path), version: base },
      target: { path: this.targetPath(), version: target },
    });
  }

  selectionSummary(): string {
    const base = this.baseVersion();
    const target = this.targetVersion();
    return `Base: ${base ? `${publicPath(this.path)} · ${base.id}` : 'sin seleccionar'}; destino: ${
      target ? `${this.targetPath()} · ${target.id}` : 'sin seleccionar'
    }.`;
  }

  requestQuickQuery(prompt: string, trigger: EventTarget | null): void {
    const accepted =
      quickQueryIsAccepted(this.aiActions.active() || this.aiActions.pendingIntent()?.status === 'idle') &&
      this.aiActions.requestQuickQuery(prompt, trigger instanceof HTMLElement ? trigger : null);
    this.aiNotice.set(
      accepted ? 'Consulta preparada en el asistente; revísala antes de enviarla.' : this.aiActions.notice(),
    );
  }

  private loadBaseHistory(): void {
    const request = ++this.baseRequest;
    const requestedPath = publicPath(this.path);
    this.baseHistoryState.set('loading');
    this.baseError.set('');
    this.branchState.set('loading');
    this.historyClient
      .history(requestedPath)
      .pipe(
        take(1),
        finalize(() => undefined),
      )
      .subscribe({
        next: (history: ArtifactHistory) => {
          if (request !== this.baseRequest || requestedPath !== publicPath(this.path)) return;
          this.baseVersions.set(history.versions ?? []);
          this.baseHistoryState.set(history.versions?.length ? 'ready' : 'empty');
          if (!Object.prototype.hasOwnProperty.call(history, 'branch')) this.branchState.set('absent');
          else if (history.branch === null) this.branchState.set('null');
          else {
            this.branch.set(String(history.branch));
            this.branchState.set('known');
          }
        },
        error: (error: unknown) => {
          if (request !== this.baseRequest) return;
          this.baseHistoryState.set('error');
          this.baseError.set(errorMessage(error, 'No se pudo cargar el historial base.'));
          this.branchState.set('error');
        },
      });
  }

  private invalidateSelections(): void {
    this.detailRequest++;
    this.stageRequest++;
    this.baseRequest++;
    this.targetRequest++;
    this.candidates.set([]);
    this.artifacts.set([]);
    this.baseVersions.set([]);
    this.targetVersions.set([]);
    this.baseVersion.set(null);
    this.targetVersion.set(null);
    this.targetPath.set('');
    this.selectedStageId.set('');
  }
}

function publicPath(path: string): string {
  return path.startsWith('aidlc/') ? path : `aidlc/${path}`;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
