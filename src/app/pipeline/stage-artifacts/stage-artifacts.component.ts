import { Component, input, output } from '@angular/core';

import type { StageArtifact, ViewStatus } from '../../intents/models/intent-view.models';
import { formatSize } from '../models/pipeline-view.models';

const KIND_ICONS: Readonly<Record<string, string>> = {
  markdown: 'fa-brands fa-markdown',
  json: 'fa-solid fa-file-code',
  image: 'fa-solid fa-file-image',
  html: 'fa-brands fa-html5',
  table: 'fa-solid fa-file-csv',
  text: 'fa-solid fa-file-lines',
};

/**
 * Artefactos de la etapa seleccionada (US2.2). Presentacional: recibe la lista
 * y los estados vacío/carga/éxito/error/parcial; abrir un artefacto emite el
 * evento que monta `DocumentViewerComponent`.
 */
@Component({
  selector: 'app-stage-artifacts',
  standalone: true,
  template: `
    <section
      data-testid="stage-artifacts"
      class="flex min-h-0 flex-col gap-2.5 rounded-xl border border-border bg-panel p-3"
      aria-label="Artefactos de la etapa"
    >
      <div class="flex flex-wrap items-center gap-2 border-b border-border pb-2">
        <span class="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand" aria-hidden="true">
          <i class="fa-solid fa-folder-open text-[0.7rem]"></i>
        </span>
        <h3 class="m-0 text-[0.7rem] font-semibold uppercase tracking-wide text-dim">Artefactos de la etapa</h3>
        @if (stageName()) {
          <span class="mono truncate rounded-full bg-panel-2 px-2 py-[0.1rem] text-[0.68rem] text-dim">{{
            stageName()
          }}</span>
        }
        @if (status() === 'success' || status() === 'partial') {
          <span class="ml-auto rounded-full border border-border px-2 py-[0.1rem] text-[0.66rem] text-dim tabular-nums">
            {{ artifacts().length }}
          </span>
        }
      </div>

      @if (status() === 'loading' || status() === 'idle') {
        <div data-testid="stage-artifacts-loading" class="flex items-center gap-2.5 p-2 text-[13px] text-dim">
          <i class="fa-solid fa-circle-notch fa-spin text-brand" aria-hidden="true"></i>
          <span>Cargando artefactos…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="stage-artifacts-error" class="rounded-lg border border-red/40 bg-red-soft p-3">
          <p class="m-0 flex items-start gap-2 text-[13px] text-red">
            <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
            <span>{{ error() || 'No se pudieron cargar los artefactos.' }}</span>
          </p>
          <button data-testid="stage-artifacts-retry" class="btn mt-2.5" type="button" (click)="retry.emit()">
            <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div
          data-testid="stage-artifacts-empty"
          class="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-panel-2 p-4 text-center text-dim"
        >
          <i class="fa-regular fa-folder-open text-xl opacity-45" aria-hidden="true"></i>
          <p class="m-0 text-[12px]">Esta etapa no ha producido archivos.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="stage-artifacts-partial"
            class="flex items-start gap-2 rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke mt-0.5 shrink-0" aria-hidden="true"></i>
            <span>Algunos artefactos no están disponibles.</span>
          </div>
        }

        <ul class="m-0 flex list-none flex-col gap-1 overflow-auto p-0" role="list">
          @for (artifact of artifacts(); track artifact.id) {
            <li>
              <button
                type="button"
                data-testid="stage-artifact"
                class="group flex w-full items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-left transition-colors hover:border-brand/35 hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2"
                [class.opacity-60]="!artifact.readable"
                [disabled]="!artifact.readable"
                (click)="openArtifact(artifact)"
              >
                <span
                  class="grid size-6 shrink-0 place-items-center rounded-md bg-panel-2 text-dim group-hover:text-brand"
                  aria-hidden="true"
                >
                  <i [class]="'text-[0.72rem] ' + iconFor(artifact.kind)"></i>
                </span>
                <span class="min-w-0 flex-1 truncate text-[12px] text-ink">{{ artifact.name }}</span>
                @if (!artifact.readable) {
                  <span data-testid="artifact-unavailable" class="tag shrink-0 border-red text-red">
                    <i class="fa-solid fa-triangle-exclamation text-[0.55rem]" aria-hidden="true"></i>
                    No disponible
                  </span>
                }
                @if (artifact.unit) {
                  <span class="mono hidden shrink-0 truncate text-[10px] text-dim sm:inline">{{ artifact.unit }}</span>
                }
                <span class="shrink-0 text-[10px] text-dim">{{ sizeLabel(artifact) }}</span>
                @if (artifact.readable) {
                  <i
                    class="fa-solid fa-chevron-right shrink-0 text-[0.55rem] text-dim opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  ></i>
                }
              </button>
            </li>
          } @empty {
            <li class="p-2 text-[12px] text-dim">Sin artefactos.</li>
          }
        </ul>
      }
    </section>
  `,
})
export class StageArtifactsComponent {
  readonly artifacts = input<readonly StageArtifact[]>([]);
  readonly status = input<ViewStatus>('idle');
  readonly error = input<string | null>(null);
  readonly stageName = input<string>('');

  readonly open = output<StageArtifact>();
  readonly retry = output<void>();

  protected iconFor(kind: string): string {
    return KIND_ICONS[kind] ?? KIND_ICONS['text'];
  }

  protected sizeLabel(artifact: StageArtifact): string {
    return formatSize(artifact.size);
  }

  protected openArtifact(artifact: StageArtifact): void {
    this.open.emit(artifact);
  }
}
