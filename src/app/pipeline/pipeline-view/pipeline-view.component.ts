import { Component, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { artifactsViewStatus } from '../models/pipeline-view.models';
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

/**
 * Contenedor de la vista `/pipeline` (US2.1, US2.2). Reutiliza el estado de U1
 * (intents + detalle del intent seleccionado) y carga bajo demanda los
 * artefactos de la etapa y el documento; los eventos SSE refrescan el timeline
 * y los artefactos sin recargar la página.
 */
@Component({
  selector: 'app-pipeline-view',
  standalone: true,
  imports: [PipelineTimelineComponent, StageArtifactsComponent, DocumentViewerComponent],
  template: `
    <div class="h-full min-h-0 overflow-auto p-4">
      <div class="grid gap-4 items-start" style="grid-template-columns: minmax(0, 1.4fr) minmax(280px, 1fr)">
        <app-pipeline-timeline
          [stages]="stages()"
          [status]="timelineStatus()"
          [activeStage]="activeStageName()"
          [error]="state.detailError()"
          (stageSelected)="chooseStage($event)"
          (retry)="state.refresh()"
        />

        <div class="flex flex-col gap-4 min-h-0">
          <app-stage-artifacts
            [artifacts]="artifacts()"
            [status]="artifactStatus()"
            [error]="artifactError()"
            [stageName]="selectedStage()?.name ?? ''"
            (open)="openDocument($event)"
            (retry)="retryArtifacts()"
          />

          @if (openPath()) {
            <app-document-viewer
              [path]="openPath()"
              [kind]="openKind()"
              (closed)="closeDocument()"
            />
          }
        </div>
      </div>
    </div>
  `,
})
export class PipelineViewComponent implements OnDestroy {
  protected readonly state = inject(ViewerStateService);
  private readonly data = inject(ViewerDataService);

  protected readonly selectedStage = signal<StageView | null>(null);
  protected readonly artifacts = signal<readonly StageArtifact[]>([]);
  protected readonly artifactStatus = signal<ViewStatus>('idle');
  protected readonly artifactError = signal<string | null>(null);
  protected readonly openPath = signal<string>('');
  protected readonly openKind = signal<DocumentKind | null>(null);

  protected readonly detail = computed(() => this.state.selected());
  protected readonly stages = computed(() => this.detail()?.stages ?? []);
  protected readonly activeStageName = computed(() => this.detail()?.activeStage ?? '');
  protected readonly timelineStatus = computed<ViewStatus>(() => {
    const status = this.state.detailStatus();
    return status === 'idle' ? 'loading' : status;
  });

  private artifactSubscription: Subscription | null = null;
  private lastDetail: IntentDetail | null = null;

  constructor() {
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
    this.state.load();
  }

  ngOnDestroy(): void {
    this.artifactSubscription?.unsubscribe();
  }

  protected chooseStage(stage: StageView): void {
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
    this.openPath.set(artifact.path);
    this.openKind.set(artifact.kind);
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
