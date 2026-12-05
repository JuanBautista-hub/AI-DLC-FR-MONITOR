/**
 * Funciones puras de la vista de pipeline (US2.1). No dependen de Angular: las
 * consumen los componentes, los servicios y los escenarios BDD.
 */
import type {
  StageArtifact,
  StageStatus,
  StageView,
  ViewStatus,
} from '../../intents/models/intent-view.models';

const PHASE_ORDER: readonly string[] = ['initialization', 'ideation', 'inception', 'construction', 'operation'];

const PHASE_LABELS: Readonly<Record<string, string>> = {
  initialization: 'Inicialización',
  ideation: 'Ideación',
  inception: 'Incepción',
  construction: 'Construcción',
  operation: 'Operación',
};

const STATUS_LABELS: Readonly<Record<StageStatus, string>> = {
  pending: 'Pendiente',
  running: 'En curso',
  completed: 'Completada',
  skipped: 'Omitida',
  declared: 'Declarada',
  awaiting: 'En espera',
  revising: 'Revisando',
  unknown: 'Desconocida',
};

/** Grupo de etapas por fase, en orden canónico. */
export interface PhaseGroup {
  readonly phase: string;
  readonly label: string;
  readonly stages: readonly StageView[];
  readonly active: boolean;
  readonly done: number;
  readonly total: number;
}

/** Etiqueta en español del estado de una etapa (incluye el estado "desconocido"). */
export function stageStatusLabel(status: StageStatus): string {
  return STATUS_LABELS[status] ?? STATUS_LABELS.unknown;
}

/** Nombre legible de una fase. */
export function phaseLabel(phase: string): string {
  return PHASE_LABELS[phase] ?? phase;
}

function phaseRank(phase: string): number {
  const index = PHASE_ORDER.indexOf(phase);
  return index === -1 ? PHASE_ORDER.length : index;
}

/**
 * Agrupa las etapas por fase en el orden inicialización → operación. Un estado
 * desconocido no rompe el timeline: se agrupa y se etiqueta como desconocido.
 */
export function groupStagesByPhase(stages: readonly StageView[]): PhaseGroup[] {
  const byPhase = new Map<string, StageView[]>();
  for (const stage of stages) {
    const list = byPhase.get(stage.phase) ?? [];
    list.push(stage);
    byPhase.set(stage.phase, list);
  }

  return [...byPhase.entries()]
    .sort(([first], [second]) => phaseRank(first) - phaseRank(second))
    .map(([phase, phaseStages]) => {
      const relevant = phaseStages.filter((stage) => stage.status !== 'skipped');
      const done = relevant.filter((stage) => stage.status === 'completed').length;
      return {
        phase,
        label: phaseLabel(phase),
        stages: phaseStages,
        active: phaseStages.some((stage) => stage.active),
        done,
        total: relevant.length,
      };
    });
}

/** Estado de la vista de pipeline: vacío, parcial (estado desconocido) o éxito. */
export function pipelineViewStatus(stages: readonly StageView[]): ViewStatus {
  if (stages.length === 0) return 'empty';
  return stages.some((stage) => stage.status === 'unknown') ? 'partial' : 'success';
}

/** Estado de la lista de artefactos: vacío, parcial (no legible) o éxito. */
export function artifactsViewStatus(artifacts: readonly StageArtifact[]): ViewStatus {
  if (artifacts.length === 0) return 'empty';
  return artifacts.some((artifact) => !artifact.readable) ? 'partial' : 'success';
}

/** Indica si una etapa está activa (por marca derivada o por nombre). */
export function isStageActive(stage: StageView, activeStage: string): boolean {
  return stage.active || (Boolean(activeStage) && stage.name === activeStage);
}

/** Tamaño legible de un artefacto. */
export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
