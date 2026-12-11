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
      class="flex flex-col gap-2 rounded-xl border border-border bg-panel p-3 min-h-0"
      aria-label="Artefactos de la etapa"
    >
      <header class="flex items-baseline gap-2">
        <h3 class="text-[11px] font-semibold uppercase tracking-wide text-dim">Artefactos de la etapa</h3>
        @if (stageName()) {
          <span class="mono text-[11px] text-dim truncate">{{ stageName() }}</span>
        }
      </header>

      @if (status() === 'loading' || status() === 'idle') {
        <div data-testid="stage-artifacts-loading" class="flex items-center gap-2 p-2 text-dim">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>Cargando artefactos…</span>
        </div>
      } @else if (status() === 'error') {
        <div data-testid="stage-artifacts-error" class="p-2">
          <p class="text-red text-[13px]">{{ error() || 'No se pudieron cargar los artefactos.' }}</p>
          <button data-testid="stage-artifacts-retry" class="btn mt-2" type="button" (click)="retry.emit()">
            <i class="fa-solid fa-rotate-right"></i>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (status() === 'empty') {
        <div data-testid="stage-artifacts-empty" class="rounded-lg border border-border bg-panel-2 p-3 text-dim">
          <p class="text-[13px]">Esta etapa no ha producido archivos.</p>
        </div>
      } @else {
        @if (status() === 'partial') {
          <div
            data-testid="stage-artifacts-partial"
            class="rounded-lg border border-yellow bg-yellow-soft px-3 py-2 text-[12px] text-yellow"
          >
            <i class="fa-solid fa-circle-half-stroke"></i>
            <span> Algunos artefactos no están disponibles.</span>
          </div>
        }

        <ul class="flex flex-col gap-1 overflow-auto" role="list">
          @for (artifact of artifacts(); track artifact.id) {
            <li>
              <button
                type="button"
                data-testid="stage-artifact"
                class="w-full text-left flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 transition-colors hover:bg-panel-2"
                [class.opacity-60]="!artifact.readable"
                [disabled]="!artifact.readable"
                (click)="openArtifact(artifact)"
              >
                <i [class]="'text-[12px] text-dim ' + iconFor(artifact.kind)"></i>
                <span class="text-[12px] text-ink truncate">{{ artifact.name }}</span>
                @if (!artifact.readable) {
                  <span data-testid="artifact-unavailable" class="tag text-red border-red">No disponible</span>
                }
                @if (artifact.unit) {
                  <span class="ml-auto mono text-[10px] text-dim truncate">{{ artifact.unit }}</span>
                }
                <span class="text-[10px] text-dim shrink-0">{{ sizeLabel(artifact) }}</span>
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
