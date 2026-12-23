/**
 * Funciones puras de la vista de pipeline (US2.1). No dependen de Angular: las
 * consumen los componentes, los servicios y los escenarios BDD.
 */
import type {
  StageArtifact,
  StageStatus,
  StageView,
  UnitStatus,
  UnitView,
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

export interface BoltGroup {
  readonly id: string;
  readonly name: string;
  readonly units: readonly UnitView[];
  readonly status: 'pending' | 'running' | 'completed';
  readonly doneStages: number;
  readonly totalStages: number;
  readonly percent: number;
}

export interface BoltUnitCounts {
  readonly pending: number;
  readonly running: number;
  readonly completed: number;
}

const UNIT_STATUS_LABELS: Readonly<Record<UnitStatus, string>> = {
  pending: 'Pendiente',
  running: 'En curso',
  completed: 'Completada',
  unknown: 'Desconocida',
};

const BOLT_STATUS_LABELS: Readonly<Record<BoltGroup['status'], string>> = {
  pending: 'Pendiente',
  running: 'En curso',
  completed: 'Completada',
};

const STAGE_ACRONYMS: Readonly<Record<string, string>> = {
  nfr: 'NFR',
  ci: 'CI',
  ui: 'UI',
  ux: 'UX',
  api: 'API',
  db: 'DB',
  pr: 'PR',
  erd: 'ERD',
};

/** Nombre legible de una etapa (`code-generation` → `Code Generation`). */
export function stageDisplayName(name: string): string {
  return String(name || '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => STAGE_ACRONYMS[word.toLowerCase()] ?? word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Etiqueta en español del estado de una unidad. */
export function unitStatusLabel(status: UnitStatus): string {
  return UNIT_STATUS_LABELS[status] ?? UNIT_STATUS_LABELS.unknown;
}

/** Etiqueta en español del estado de un Bolt. */
export function boltStatusLabel(status: BoltGroup['status']): string {
  return BOLT_STATUS_LABELS[status] ?? BOLT_STATUS_LABELS.pending;
}

function boltRank(id: string): number {
  const match = /(\d+)/.exec(id);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

/** Agrupa las unidades por Bolt conservando el orden natural (Bolt 1, Bolt 2…). */
export function groupUnitsByBolt(units: readonly UnitView[]): BoltGroup[] {
  const byBolt = new Map<string, UnitView[]>();
  for (const unit of units) {
    const key = unit.bolt.trim() || 'Sin Bolt';
    const list = byBolt.get(key) ?? [];
    list.push(unit);
    byBolt.set(key, list);
  }
  return [...byBolt.entries()]
    .sort(([first], [second]) => {
      const rankDiff = boltRank(first) - boltRank(second);
      return rankDiff !== 0 ? rankDiff : first.localeCompare(second);
    })
    .map(([name, boltUnits]) => {
      const sortedUnits = [...boltUnits].sort((a, b) => a.id.localeCompare(b.id));
      const doneStages = sortedUnits.reduce(
        (total, unit) => total + unit.stages.filter((stage) => stage.done).length,
        0,
      );
      const totalStages = sortedUnits.reduce((total, unit) => total + unit.stages.length, 0);
      const status: BoltGroup['status'] = sortedUnits.some((unit) => unit.status === 'running')
        ? 'running'
        : sortedUnits.length > 0 && sortedUnits.every((unit) => unit.status === 'completed')
          ? 'completed'
          : 'pending';
      return {
        id: name,
        name,
        units: sortedUnits,
        status,
        doneStages,
        totalStages,
        percent: totalStages > 0 ? Math.round((doneStages / totalStages) * 100) : 0,
      };
    });
}

/** Cuenta unidades por estado para las cabeceras de las columnas Scrum. */
export function countUnitsByStatus(units: readonly UnitView[]): BoltUnitCounts {
  const counts = { pending: 0, running: 0, completed: 0 };
  for (const unit of units) {
    if (unit.status === 'completed') counts.completed += 1;
    else if (unit.status === 'running') counts.running += 1;
    else counts.pending += 1;
  }
  return counts;
}
