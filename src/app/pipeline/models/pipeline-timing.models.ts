/** Datos temporales normalizados que llegan del audit de un intent. */
export interface PipelineTimingEvent {
  readonly time: string;
  readonly event: string;
  readonly fields: Readonly<Record<string, string>>;
}

export interface PipelineStageRef {
  readonly phase: string;
  readonly name: string;
}

export type StageTimingStatus = 'not-started' | 'running' | 'complete' | 'unavailable';

export interface ElapsedMetric {
  readonly status: 'running' | 'complete' | 'unavailable';
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly elapsedMs: number | null;
}

export interface StageElapsedMetric {
  readonly status: StageTimingStatus;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly elapsedMs: number | null;
}

export interface PipelineFileReference {
  readonly path: string;
  readonly time: string;
  readonly phase: string;
  readonly stage: string;
  readonly unit: string;
}

export interface PipelineMetrics {
  readonly workflow: ElapsedMetric;
  readonly stages: Readonly<Record<string, StageElapsedMetric>>;
  readonly latestFile: PipelineFileReference | null;
  readonly activeFile: PipelineFileReference | null;
}

const STAGE_START_EVENT = 'STAGE_STARTED';
const STAGE_END_EVENT = 'STAGE_COMPLETED';
const WORKFLOW_START_EVENT = 'WORKFLOW_STARTED';
const WORKFLOW_END_EVENT = 'WORKFLOW_COMPLETED';

function timestamp(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value)) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function field(event: PipelineTimingEvent, name: string): string {
  return event.fields[name] ?? '';
}

function elapsedMetric(
  startEvents: readonly PipelineTimingEvent[],
  endEvents: readonly PipelineTimingEvent[],
  isOpen: boolean,
  now: number,
): ElapsedMetric {
  if (startEvents.length !== 1 || endEvents.length > 1) return unavailableMetric();
  const startEvent = startEvents[0];
  const start = timestamp(startEvent.time);
  if (start === null) return unavailableMetric();

  if (endEvents.length === 1) {
    const endEvent = endEvents[0];
    const end = timestamp(endEvent.time);
    if (end === null || end <= start) return unavailableMetric();
    return { status: 'complete', startedAt: startEvent.time, completedAt: endEvent.time, elapsedMs: end - start };
  }

  if (!isOpen || !Number.isFinite(now) || now < start) return unavailableMetric();
  return { status: 'running', startedAt: startEvent.time, completedAt: null, elapsedMs: now - start };
}

function unavailableMetric(): ElapsedMetric {
  return { status: 'unavailable', startedAt: null, completedAt: null, elapsedMs: null };
}

function sameStage(event: PipelineTimingEvent, stage: PipelineStageRef, stages: readonly PipelineStageRef[]): boolean {
  if (field(event, 'Stage') !== stage.name) return false;
  const phase = field(event, 'Phase');
  if (phase) return phase === stage.phase;
  return stages.filter((candidate) => candidate.name === stage.name).length === 1;
}

function latestFile(events: readonly PipelineTimingEvent[]): PipelineFileReference | null {
  const candidates = events.flatMap((event) => {
    const path = field(event, 'File');
    const time = timestamp(event.time);
    return path && time !== null ? [{ event, path, time }] : [];
  });
  if (candidates.length === 0) return null;
  candidates.sort((left, right) => left.time - right.time);
  const newest = candidates[candidates.length - 1];
  if (candidates.length > 1 && candidates[candidates.length - 2].time === newest.time) return null;
  return {
    path: newest.path,
    time: newest.event.time,
    phase: field(newest.event, 'Phase'),
    stage: field(newest.event, 'Stage'),
    unit: field(newest.event, 'Unit'),
  };
}

/** Correlaciona duraciones solo cuando el audit contiene una pareja inequívoca. */
export function calculatePipelineMetrics(
  events: readonly PipelineTimingEvent[],
  stages: readonly PipelineStageRef[],
  activeStageId: string,
  workflowOpen: boolean,
  now: number,
): PipelineMetrics {
  const workflow = elapsedMetric(
    events.filter((event) => event.event === WORKFLOW_START_EVENT),
    events.filter((event) => event.event === WORKFLOW_END_EVENT),
    workflowOpen,
    now,
  );
  const stageMetrics: Record<string, StageElapsedMetric> = {};

  for (const stage of stages) {
    const key = `${stage.phase}:${stage.name}`;
    const matching = events.filter((event) =>
      (event.event === STAGE_START_EVENT || event.event === STAGE_END_EVENT) && sameStage(event, stage, stages),
    );
    if (matching.length === 0) {
      stageMetrics[key] = {
        status: 'not-started',
        startedAt: null,
        completedAt: null,
        elapsedMs: null,
      };
      continue;
    }
    const startEvents = matching.filter((event) => event.event === STAGE_START_EVENT);
    const endEvents = matching.filter((event) => event.event === STAGE_END_EVENT);
    const metric = elapsedMetric(
      startEvents,
      endEvents,
      workflowOpen && activeStageId === key,
      now,
    );
    stageMetrics[key] = metric;
  }

  return { workflow, stages: stageMetrics, latestFile: latestFile(events), activeFile: null };
}

/** Presenta una duración sin confundir segundos transcurridos con tiempo activo. */
export function formatElapsedDuration(milliseconds: number | null): string {
  if (milliseconds === null || !Number.isFinite(milliseconds) || milliseconds < 0) return 'No disponible';
  const totalSeconds = Math.floor(milliseconds / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  if (hours > 0) return `${hours} h ${minutes} min`;
  if (totalMinutes > 0) return `${totalMinutes} min ${seconds} s`;
  return `${seconds} s`;
}
