import { Component, OnDestroy, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';

import { artifactsViewStatus } from '../models/pipeline-view.models';
import { calculatePipelineMetrics } from '../models/pipeline-timing.models';
import {
  type DocumentKind,
  type IntentDetail,
  type StageArtifact,
  type StageView,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { ViewerStateService } from '../../intents/services/viewer-state.service';
import { DocumentViewerComponent } from '../../document/document-viewer/document-viewer.component';
import { PipelineTimelineComponent } from '../pipeline-timeline/pipeline-timeline.component';
import { StageArtifactsComponent } from '../stage-artifacts/stage-artifacts.component';
import { UnitsBoltsComponent } from '../units-bolts/units-bolts.component';

/**
 * Contenedor de la vista `/pipeline` (US2.1, US2.2). Reutiliza el estado de U1
 * (intents + detalle del intent seleccionado) y carga bajo demanda los
 * artefactos de la etapa y el documento; los eventos SSE refrescan el timeline
 * y los artefactos sin recargar la página.
 */
@Component({
  selector: 'app-pipeline-view',
  standalone: true,
  imports: [PipelineTimelineComponent, StageArtifactsComponent, UnitsBoltsComponent, DocumentViewerComponent],
  template: `
    <div class="h-full min-h-0 overflow-auto p-3 sm:p-4">
      @if (detail(); as current) {
        <section
          data-testid="intent-summary"
          aria-label="Resumen del intent"
          class="intent-summary relative mb-4 flex flex-wrap items-center gap-3 overflow-hidden rounded-xl border border-border bg-panel px-4 py-3 shadow-[0_10px_24px_-22px_color-mix(in_srgb,var(--color-brand)_70%,transparent)]"
        >
          <span class="absolute inset-y-4 left-0 w-1 rounded-r-full bg-brand" aria-hidden="true"></span>
          <span
            class="ml-1 grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
            aria-hidden="true"
          >
            <i class="fa-solid fa-diagram-project"></i>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex min-w-0 flex-wrap items-center gap-2">
              <h2 data-testid="intent-summary-title" class="m-0 min-w-0 truncate text-base font-semibold text-ink">
                {{ current.title }}
              </h2>
              @if (current.workflowOpen) {
                <span class="tag active shrink-0">
                  <i class="fa-solid fa-circle-play text-[0.55rem]" aria-hidden="true"></i>
                  En curso
                </span>
              } @else {
                <span class="tag shrink-0">
                  <i class="fa-solid fa-flag-checkered text-[0.6rem]" aria-hidden="true"></i>
                  Cerrado
                </span>
              }
              @if (current.mismatch) {
                <span class="tag shrink-0 border-yellow text-yellow" title="El estado declarado difiere del audit">
                  <i class="fa-solid fa-triangle-exclamation text-[0.6rem]" aria-hidden="true"></i>
                  Reconciliado
                </span>
              }
            </div>
            <div class="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] text-dim">
              <span class="mono inline-flex min-w-0 items-center gap-1.5">
                <i class="fa-solid fa-folder-tree shrink-0 opacity-70" aria-hidden="true"></i>
                <span class="truncate">{{ current.id }}</span>
              </span>
              @if (current.current) {
                <span
                  class="inline-flex min-w-0 items-center gap-1 rounded-full bg-yellow-soft px-2 py-[0.05rem] text-yellow"
                >
                  <i class="fa-solid fa-bolt shrink-0 text-[0.6rem]" aria-hidden="true"></i>
                  <span class="mono truncate">{{ current.current }}</span>
                </span>
              }
            </div>
          </div>
          <div class="flex min-w-[10rem] max-w-[22rem] flex-1 items-center gap-2">
            <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-2">
              <div
                class="h-full rounded-full bg-brand transition-[width] duration-300"
                [style.width.%]="current.progress.percent"
              ></div>
            </div>
            <span class="text-[0.7rem] font-medium text-dim tabular-nums"
              >{{ current.progress.done }}/{{ current.progress.total }}</span
            >
            <span class="text-[0.7rem] font-semibold text-brand tabular-nums">{{ current.progress.percent }}%</span>
          </div>
        </section>
      }
      <div data-testid="pipeline-layout" class="pipeline-layout flex flex-col gap-4" [class.document-open]="openPath()">
        <app-pipeline-timeline
          [stages]="stages()"
          [status]="timelineStatus()"
          [activeStage]="activeStageName()"
          [metrics]="timingMetrics()"
          [error]="state.detailError()"
          [activeContext]="activeContext()"
          (stageSelected)="chooseStage($event)"
          (retry)="state.refresh()"
        />

        <app-units-bolts [units]="units()" [activeUnit]="activeUnit()" />

        <div class="min-w-0">
          @if (openPath()) {
            <app-document-viewer
              [path]="openPath()"
              [kind]="openKind()"
              [contextKey]="state.selectedId()"
              closeLabel="Volver a artefactos"
              (closed)="closeDocument()"
            />
          } @else {
            <app-stage-artifacts
              [artifacts]="artifacts()"
              [status]="artifactStatus()"
              [error]="artifactError()"
              [stageName]="selectedStage()?.name ?? ''"
              (open)="openDocument($event)"
              (retry)="retryArtifacts()"
            />
          }
        </div>
      </div>
    </div>
  `,
})
export class PipelineViewComponent implements OnInit, OnDestroy {
  readonly embedded = input(false);
  protected readonly state = inject(ViewerStateService);
  private readonly data = inject(ViewerDataService);
  private readonly router = inject(Router);

  protected readonly selectedStage = signal<StageView | null>(null);
  protected readonly artifacts = signal<readonly StageArtifact[]>([]);
  protected readonly artifactStatus = signal<ViewStatus>('idle');
  protected readonly artifactError = signal<string | null>(null);
  protected readonly openPath = signal<string>('');
  protected readonly openKind = signal<DocumentKind | null>(null);
  private readonly clock = signal(Date.now());

  protected readonly detail = computed(() => this.state.selected());
  protected readonly stages = computed(() => this.detail()?.stages ?? []);
  protected readonly activeStageName = computed(() => this.detail()?.activeStage ?? '');
  protected readonly units = computed(() => this.detail()?.units ?? []);
  protected readonly activeUnit = computed(() => {
    const liveUnit = (this.detail()?.live.unit ?? '').trim().toLowerCase();
    if (!liveUnit) return '';
    const match = this.units().find(
      (unit) =>
        unit.id.toLowerCase() === liveUnit ||
        unit.dir.toLowerCase() === liveUnit ||
        unit.name.toLowerCase() === liveUnit,
    );
    return match?.dir ?? '';
  });
  protected readonly activeContext = computed(() => {
    const active = this.activeUnit();
    const unit = this.units().find((candidate) => candidate.dir === active);
    if (!unit) return '';
    const parts = [unit.id, unit.bolt].filter(Boolean);
    return `${parts.join(' · ')} · En vivo`;
  });
  protected readonly timingMetrics = computed(() => {
    const detail = this.detail();
    if (!detail) return null;
    const declaredActiveStages = detail.stages.filter((stage) => stage.name === detail.live.stateCurrent);
    const activeStageId = declaredActiveStages.length === 1 ? declaredActiveStages[0].id : '';
    return calculatePipelineMetrics(
      detail.timingEvents,
      detail.stages.map(({ phase, name }) => ({ phase, name })),
      activeStageId,
      detail.workflowOpen,
      this.clock(),
    );
  });
  protected readonly timelineStatus = computed<ViewStatus>(() => {
    const status = this.state.detailStatus();
    return status === 'idle' ? 'loading' : status;
  });

  private artifactSubscription: Subscription | null = null;
  private lastDetail: IntentDetail | null = null;
  private clockHandle: number | null = null;
  private previousIntentId: string | null = null;

  constructor() {
    effect(() => {
      const id = this.state.selectedId();
      if (this.previousIntentId !== null && id !== this.previousIntentId) {
        this.closeDocument();
        this.artifactSubscription?.unsubscribe();
        this.artifacts.set([]);
        this.artifactStatus.set('idle');
        this.selectedStage.set(null);
        this.lastDetail = null;
      }
      this.previousIntentId = id;
    });

    effect(() => {
      const intents = this.state.intents();
      if (this.state.selectedId()) return;
      const preferred = intents.find((intent) => intent.active) ?? intents[0];
      if (preferred) this.state.select(preferred.id);
    });

    effect(() => {
      const detail = this.detail();
      if (!detail) return;

      const changed = detail !== this.lastDetail;
      this.lastDetail = detail;
      const current = this.selectedStage();
      const sameStage = current ? detail.stages.find((stage) => stage.id === current.id) : undefined;

      if (!sameStage) {
        const target = detail.stages.find((stage) => stage.active) ?? detail.stages[0] ?? null;
        this.selectedStage.set(target);
        if (target) {
          this.loadArtifacts(detail.id, target);
        } else {
          this.artifacts.set([]);
          this.artifactStatus.set('empty');
        }
        return;
      }

      if (changed) {
        this.selectedStage.set(sameStage);
        this.loadArtifacts(detail.id, sameStage);
      }
    });
  }

  ngOnInit(): void {
    if (!this.embedded()) this.state.load();
    this.clockHandle = window.setInterval(() => this.clock.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    this.artifactSubscription?.unsubscribe();
    if (this.clockHandle !== null) window.clearInterval(this.clockHandle);
  }

  protected chooseStage(stage: StageView): void {
    if (this.selectedStage()?.id !== stage.id) this.closeDocument();
    this.selectedStage.set(stage);
    const detail = this.detail();
    if (detail) this.loadArtifacts(detail.id, stage);
  }

  protected retryArtifacts(): void {
    const detail = this.detail();
    const stage = this.selectedStage();
    if (detail && stage) this.loadArtifacts(detail.id, stage);
  }

  protected openDocument(artifact: StageArtifact): void {
    if (artifact.kind === 'markdown') {
      const detail = this.detail();
      const stage = this.selectedStage();
      void this.router.navigate(['/workspace'], {
        queryParams: {
          path: artifact.path,
          intent: detail?.id ?? '',
          phase: stage?.phase ?? '',
          stage: stage?.name ?? '',
          unit: artifact.unit || null,
          returnTo: this.workspaceReturnPath(),
        },
      });
      return;
    }
    this.openPath.set(artifact.path);
    this.openKind.set(artifact.kind);
  }

  private workspaceReturnPath(): '/intents' | '/pipeline' {
    const currentPath = this.router.url.split(/[?#]/, 1)[0];
    return currentPath === '/pipeline' ? '/pipeline' : '/intents';
  }

  protected closeDocument(): void {
    this.openPath.set('');
    this.openKind.set(null);
  }

  private loadArtifacts(intentId: string, stage: StageView): void {
    this.artifactStatus.set('loading');
    this.artifactError.set(null);
    this.artifactSubscription?.unsubscribe();
    this.artifactSubscription = this.data.getStageFiles(intentId, stage.phase, stage.name).subscribe({
      next: (files) => {
        this.artifacts.set(files);
        this.artifactStatus.set(artifactsViewStatus(files));
      },
      error: (failure: unknown) => {
        this.artifactStatus.set('error');
        this.artifactError.set(errorMessage(failure));
      },
    });
  }
}

function errorMessage(failure: unknown): string {
  if (failure instanceof ViewerProblemError) {
    return failure.problem.title || 'No se pudieron cargar los artefactos.';
  }
  if (failure instanceof Error) {
    return failure.message;
  }
  return 'No se pudieron cargar los artefactos.';
}
