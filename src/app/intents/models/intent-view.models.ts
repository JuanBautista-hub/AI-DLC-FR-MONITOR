/**
 * View models compartidos de la vista de Intents (contrato C3) y las funciones
 * puras que adaptan la API del backend (`/api/overview`, `/api/intent`) a esos
 * modelos. Este módulo no depende de Angular: lo consumen los servicios, los
 * componentes y los escenarios BDD.
 */
export type StageStatus =
  'pending' | 'running' | 'completed' | 'skipped' | 'awaiting' | 'revising' | 'declared' | 'unknown';

export type ViewStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error' | 'partial';

export interface SpaceView {
  readonly name: string;
  readonly default: boolean;
}

export interface RawSpaces {
  readonly spaces?: unknown;
  readonly default?: unknown;
}

export interface ProgressView {
  readonly done: number;
  readonly total: number;
  readonly percent: number;
}

export interface StageView {
  readonly id: string;
  readonly name: string;
  readonly phase: string;
  readonly status: StageStatus;
  readonly active: boolean;
  readonly live: boolean;
  readonly artifacts: readonly string[];
  readonly action: string;
}

export interface PhaseView {
  readonly phase: string;
  readonly stages: readonly StageView[];
  readonly progress: ProgressView;
  readonly state: string;
}

export interface IntentView {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly status: string;
  readonly active: boolean;
  readonly current: string;
  readonly scope: string;
  readonly progress: ProgressView;
  readonly available: boolean;
}

export interface LiveView {
  readonly stage: string;
  readonly phase: string;
  readonly unit: string;
  readonly agent: string;
  readonly actor: string;
  readonly stateCurrent: string;
  readonly mismatch: boolean;
  readonly event: string;
  readonly title: string;
  readonly time: string;
  readonly tool: string;
  readonly file: string;
}

export type UnitStatus = 'pending' | 'running' | 'completed' | 'unknown';

export interface UnitStageView {
  readonly name: string;
  readonly files: number;
  readonly done: boolean;
  readonly active: boolean;
}

export interface UnitView {
  readonly id: string;
  readonly dir: string;
  readonly name: string;
  readonly kind: string;
  readonly complexity: string;
  readonly deploy: string;
  readonly responsibilities: string;
  readonly bolt: string;
  readonly status: UnitStatus;
  readonly percent: number;
  readonly stages: readonly UnitStageView[];
  readonly currentStage: string;
}

export interface IntentDetail {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly progress: ProgressView;
  readonly current: string;
  readonly phases: readonly PhaseView[];
  readonly stages: readonly StageView[];
  readonly activeStage: string;
  readonly mismatch: boolean;
  readonly live: LiveView;
  readonly timingEvents: readonly PipelineTimingEventView[];
  readonly workflowOpen: boolean;
  readonly available: boolean;
  readonly units: readonly UnitView[];
}

export interface ViewerEvent {
  readonly type: string;
  readonly [key: string]: unknown;
}

export interface ViewerProblem {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
}

// ---------- Respuestas crudas del backend (solo lo que consume la ACL) ----------

export interface RawProgress {
  readonly done?: number;
  readonly total?: number;
  readonly percent?: number;
}

export interface RawIntentSummary {
  readonly dirName?: string;
  readonly slug?: string;
  readonly title?: string;
  readonly status?: string;
  readonly active?: boolean;
  readonly current?: string;
  readonly scope?: string;
  readonly progress?: RawProgress;
  readonly unreadable?: boolean;
}

export interface RawOverview {
  readonly intents?: ReadonlyArray<RawIntentSummary | null> | null;
}

export interface RawStage {
  readonly name?: string;
  readonly status?: string;
  readonly action?: string;
}

export interface RawLiveInfo {
  readonly stage?: string;
  readonly phase?: string;
  readonly unit?: string;
  readonly agent?: string;
  readonly actor?: string;
  readonly stateCurrent?: string;
  readonly mismatch?: boolean;
  readonly event?: string;
  readonly title?: string;
  readonly time?: string;
  readonly tool?: string;
  readonly file?: string;
}

export interface RawUnitStage {
  readonly name?: string;
  readonly files?: number;
  readonly done?: boolean;
}

export interface RawUnit {
  readonly id?: string;
  readonly dir?: string;
  readonly name?: string;
  readonly kind?: string;
  readonly complexity?: string;
  readonly deploy?: string;
  readonly responsibilities?: string;
  readonly bolt?: string;
  readonly status?: string;
  readonly percent?: number;
  readonly stages?: ReadonlyArray<RawUnitStage | null> | null;
}

export interface RawIntentDetail {
  readonly dirName?: string;
  readonly slug?: string;
  readonly title?: string;
  readonly current?: string;
  readonly stages?: Readonly<Record<string, ReadonlyArray<RawStage | null> | undefined>>;
  readonly phaseProgress?: Readonly<Record<string, string>>;
  readonly progress?: RawProgress;
  readonly live?: RawLiveInfo;
  readonly pipelineEvents?: ReadonlyArray<RawPipelineTimingEvent | null> | null;
  readonly workflowOpen?: boolean;
  readonly unreadable?: boolean;
  readonly units?: ReadonlyArray<RawUnit | null> | null;
}

export interface RawPipelineTimingEvent {
  readonly time?: string;
  readonly event?: string;
  readonly fields?: Readonly<Record<string, string>>;
}

export interface PipelineTimingEventView {
  readonly time: string;
  readonly event: string;
  readonly fields: Readonly<Record<string, string>>;
}

const PHASE_ORDER: readonly string[] = ['initialization', 'ideation', 'inception', 'construction', 'operation'];
const KNOWN_STAGE_STATUSES: ReadonlySet<string> = new Set<StageStatus>([
  'pending',
  'running',
  'completed',
  'skipped',
  'awaiting',
  'revising',
  'declared',
]);

const EMPTY_LIVE: LiveView = {
  stage: '',
  phase: '',
  unit: '',
  agent: '',
  actor: '',
  stateCurrent: '',
  mismatch: false,
  event: '',
  title: '',
  time: '',
  tool: '',
  file: '',
};

function toStringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNumberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function firstString(...values: readonly unknown[]): string {
  for (const value of values) {
    const text = toStringValue(value);
    if (text) return text;
  }
  return '';
}

function toProgress(raw: RawProgress | undefined): ProgressView {
  const done = toNumberValue(raw?.done);
  const total = toNumberValue(raw?.total);
  const given = raw?.percent;
  const percent =
    typeof given === 'number' && Number.isFinite(given)
      ? Math.round(given)
      : total > 0
        ? Math.round((done / total) * 100)
        : 0;
  return { done, total, percent };
}

/** Título legible a partir del slug o del directorio (sin prefijo de fecha). */
export function prettyName(value: string): string {
  const text = value
    .replace(/^\d{6}-/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

export function normalizeStageStatus(raw: string | undefined): StageStatus {
  if (!raw) return 'pending';
  return KNOWN_STAGE_STATUSES.has(raw) ? (raw as StageStatus) : 'unknown';
}

function isUnreadable(raw: RawIntentSummary | null | undefined): boolean {
  return !raw || raw.unreadable === true || !toStringValue(raw.dirName);
}

/** Adapta `GET /api/spaces` a la lista de spaces disponibles. */
export function adaptSpaces(raw: RawSpaces | null | undefined): SpaceView[] {
  const list = Array.isArray(raw?.spaces) ? raw.spaces : [];
  const names = new Set<string>();
  const out: SpaceView[] = [];
  for (const item of list) {
    const value = item as { name?: unknown; default?: unknown } | null;
    const name = toStringValue(value?.name).trim();
    if (!name || names.has(name)) continue;
    names.add(name);
    out.push({ name, default: value?.default === true || name === 'default' });
  }
  return out;
}

/** Adapta `GET /api/overview` a la lista de intents de la vista (US1.1). */
export function adaptIntentList(overview: RawOverview | null | undefined): IntentView[] {
  const items = overview?.intents;
  if (!Array.isArray(items)) return [];
  return items.map((raw) => {
    const id = toStringValue(raw?.dirName) || toStringValue(raw?.slug);
    const slug = toStringValue(raw?.slug) || id;
    const available = !isUnreadable(raw);
    return {
      id,
      slug,
      title: toStringValue(raw?.title) || prettyName(slug || id),
      status: toStringValue(raw?.status) || (available ? 'unknown' : 'unavailable'),
      active: raw?.active === true,
      current: toStringValue(raw?.current),
      scope: toStringValue(raw?.scope),
      progress: toProgress(raw?.progress),
      available,
    };
  });
}

/** Estado de la lista: vacío, parcial (algún intent ilegible) o éxito. */
export function listViewStatus(intents: readonly IntentView[]): ViewStatus {
  if (intents.length === 0) return 'empty';
  return intents.some((intent) => !intent.available) ? 'partial' : 'success';
}

/** Filtro local de la búsqueda (recorta espacios, sin distinguir mayúsculas). */
export function filterIntents(intents: readonly IntentView[], query: string): IntentView[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...intents];
  return intents.filter((intent) =>
    [intent.id, intent.slug, intent.title, intent.scope, intent.current].some((value) =>
      value.toLowerCase().includes(needle),
    ),
  );
}

function adaptLive(raw: RawLiveInfo | undefined): LiveView {
  return {
    stage: toStringValue(raw?.stage),
    phase: toStringValue(raw?.phase),
    unit: toStringValue(raw?.unit),
    agent: toStringValue(raw?.agent),
    actor: toStringValue(raw?.actor),
    stateCurrent: toStringValue(raw?.stateCurrent),
    mismatch: raw?.mismatch === true,
    event: toStringValue(raw?.event),
    title: toStringValue(raw?.title),
    time: toStringValue(raw?.time),
    tool: toStringValue(raw?.tool),
    file: toStringValue(raw?.file),
  };
}

function adaptStage(
  raw: RawStage | null | undefined,
  phase: string,
  activeStage: string,
  liveStage: string,
): StageView {
  const name = toStringValue(raw?.name);
  return {
    id: `${phase}:${name}`,
    name,
    phase,
    status: normalizeStageStatus(raw?.status),
    active: Boolean(activeStage) && name === activeStage,
    live: Boolean(liveStage) && name === liveStage,
    artifacts: [],
    action: toStringValue(raw?.action),
  };
}

function progressOf(stages: readonly StageView[]): ProgressView {
  const relevant = stages.filter((stage) => stage.status !== 'skipped');
  const done = relevant.filter((stage) => stage.status === 'completed').length;
  return { done, total: relevant.length, percent: relevant.length ? Math.round((done / relevant.length) * 100) : 0 };
}

function comparePhases(a: string, b: string): number {
  const rank = (phase: string): number => {
    const index = PHASE_ORDER.indexOf(phase);
    return index === -1 ? PHASE_ORDER.length : index;
  };
  return rank(a) - rank(b);
}

const KNOWN_UNIT_STATUSES: ReadonlySet<string> = new Set(['pending', 'running', 'completed', 'unknown']);

function normalizeUnitStatus(raw: string | undefined): UnitStatus {
  if (!raw) return 'pending';
  return KNOWN_UNIT_STATUSES.has(raw) ? (raw as UnitStatus) : 'unknown';
}

function adaptUnits(rawUnits: RawIntentDetail['units'], live: LiveView): UnitView[] {
  if (!Array.isArray(rawUnits)) return [];
  const liveUnit = live.unit.trim().toLowerCase();
  return rawUnits
    .filter((raw): raw is RawUnit => Boolean(raw))
    .map((raw, index) => {
      const dir = toStringValue(raw.dir) || toStringValue(raw.name);
      const fallbackId = /^u\d+/i.exec(dir)?.[0] || `u${index + 1}`;
      const id = (toStringValue(raw.id) || fallbackId).toUpperCase();
      const status = normalizeUnitStatus(toStringValue(raw.status));
      const rawStages = Array.isArray(raw.stages)
        ? raw.stages.filter((stage): stage is RawUnitStage => Boolean(stage))
        : [];
      const stages = rawStages.map((stage) => ({
        name: toStringValue(stage.name),
        files: toNumberValue(stage.files),
        done: stage.done === true,
        active: false,
      }));
      const matchesLive = Boolean(liveUnit) && (liveUnit === dir.toLowerCase() || liveUnit === id.toLowerCase());
      const liveStage = stages.find((stage) => stage.name === live.stage)?.name ?? '';
      const pendingStage = stages.find((stage) => !stage.done)?.name ?? '';
      const currentStage =
        status === 'completed'
          ? (stages[stages.length - 1]?.name ?? '')
          : matchesLive && liveStage
            ? liveStage
            : pendingStage || (stages[stages.length - 1]?.name ?? '');
      const activeStageName = matchesLive && liveStage ? liveStage : status === 'running' ? currentStage : '';
      return {
        id,
        dir,
        name: toStringValue(raw.name) || dir,
        kind: toStringValue(raw.kind),
        complexity: toStringValue(raw.complexity),
        deploy: toStringValue(raw.deploy),
        responsibilities: toStringValue(raw.responsibilities),
        bolt: toStringValue(raw.bolt),
        status,
        percent: Math.round(toNumberValue(raw.percent)),
        stages: stages.map((stage) => ({
          ...stage,
          active: Boolean(activeStageName) && stage.name === activeStageName,
        })),
        currentStage,
      } satisfies UnitView;
    });
}

/**
 * Adapta `GET /api/intent` al detalle de un intent. La etapa activa sale del
 * audit (`live.stage`) y, si este no informa, del estado declarado (`current`):
 * así el audit gana sobre `aidlc-state.md` (US1.1 · AC1.1.5).
 */
export function adaptIntentDetail(raw: RawIntentDetail | null | undefined): IntentDetail {
  if (!raw) {
    return {
      id: '',
      slug: '',
      title: '',
      progress: { done: 0, total: 0, percent: 0 },
      current: '',
      phases: [],
      stages: [],
      activeStage: '',
      mismatch: false,
      live: EMPTY_LIVE,
      timingEvents: [],
      workflowOpen: false,
      available: false,
      units: [],
    };
  }

  const live = adaptLive(raw.live);
  const activeStage = raw.workflowOpen === false ? '' : live.stage || toStringValue(raw.current);
  const rawStages = raw.stages ?? {};
  const phaseNames = Object.keys(rawStages).sort(comparePhases);
  const phases: PhaseView[] = [];
  const stages: StageView[] = [];

  for (const phase of phaseNames) {
    const source = rawStages[phase] ?? [];
    const phaseStages = source.map((stage) =>
      adaptStage(stage, phase, activeStage, raw.workflowOpen === false ? '' : live.stage),
    );
    phases.push({
      phase,
      stages: phaseStages,
      progress: progressOf(phaseStages),
      state: toStringValue(raw.phaseProgress?.[phase]),
    });
    stages.push(...phaseStages);
  }

  return {
    id: toStringValue(raw.dirName) || toStringValue(raw.slug),
    slug: toStringValue(raw.slug) || toStringValue(raw.dirName),
    title: toStringValue(raw.title) || prettyName(toStringValue(raw.slug) || toStringValue(raw.dirName)),
    progress: toProgress(raw.progress),
    current: toStringValue(raw.current),
    phases,
    stages,
    activeStage,
    mismatch: raw.live?.mismatch === true,
    live,
    timingEvents: Array.isArray(raw.pipelineEvents)
      ? raw.pipelineEvents
          .filter((event): event is RawPipelineTimingEvent => Boolean(event))
          .map((event) => ({
            time: toStringValue(event.time),
            event: toStringValue(event.event),
            fields: event.fields && typeof event.fields === 'object' ? event.fields : {},
          }))
      : [],
    workflowOpen: raw.workflowOpen === true,
    available: raw.unreadable !== true,
    units: adaptUnits(raw.units, live),
  };
}

/** Estado del detalle: vacío (sin etapas), parcial (ilegible/desconocido) o éxito. */
export function detailViewStatus(detail: IntentDetail): ViewStatus {
  if (!detail.available) return 'partial';
  if (detail.stages.length === 0) return 'empty';
  if (detail.stages.some((stage) => stage.status === 'unknown')) return 'partial';
  return 'success';
}

/** Eventos SSE que obligan a refrescar la lista/detalle sin recargar (US1.1 · AC1.1.2). */
export function eventTriggersRefresh(event: { readonly type?: string } | null | undefined): boolean {
  return event?.type === 'change' || event?.type === 'sync';
}

/** Normaliza un error de la API a un problema RFC 9457, tolerando el formato legado. */
export function parseProblem(body: unknown, status: number): ViewerProblem {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    const title = firstString(record['title'], record['detail'], record['error'], record['message']);
    const resolvedStatus = typeof record['status'] === 'number' ? record['status'] : status;
    return {
      type: firstString(record['type']) || 'about:blank',
      title: title || 'Error de la API',
      status: resolvedStatus,
      detail: firstString(record['detail']) || undefined,
      instance: firstString(record['instance']) || undefined,
    };
  }
  return { type: 'about:blank', title: 'No se pudo conectar con la API', status };
}

// ---------- Artefactos de etapa y documentos (C1: /api/stage, /api/file, /raw) ----------

/** Tipo de render de un documento (contrato C1 `DocumentView`). */
export type DocumentKind = 'markdown' | 'json' | 'image' | 'html' | 'table' | 'text';

/** Artefacto de una etapa, adaptado de `GET /api/stage`. */
export interface StageArtifact {
  readonly id: string;
  readonly name: string;
  readonly unit: string;
  readonly path: string;
  readonly size: number;
  readonly mtimeMs: number;
  readonly kind: DocumentKind;
  readonly readable: boolean;
}

/** Documento abierto (contrato C1 `DocumentView`). */
export interface DocumentView {
  readonly path: string;
  readonly content: string;
  readonly kind: DocumentKind;
  readonly editable?: boolean;
  readonly mtimeMs?: number;
}

export interface RawStageFile {
  readonly unit?: string;
  readonly name?: string;
  readonly path?: string;
  readonly size?: number;
  readonly mtimeMs?: number;
}

export interface RawStageFiles {
  readonly files?: ReadonlyArray<RawStageFile | null> | null;
}

export interface RawDocument {
  readonly content?: string;
  readonly mtimeMs?: number;
  readonly editable?: boolean;
}

/** Deduce el tipo de render a partir de la extensión del documento. */
export function documentKindFromPath(path: string): DocumentKind {
  const lower = (path || '').toLowerCase();
  const dot = lower.lastIndexOf('.');
  const ext = dot === -1 ? '' : lower.slice(dot);
  if (ext === '.md' || ext === '.markdown') return 'markdown';
  if (ext === '.json') return 'json';
  if (/\.(png|jpe?g|gif|webp|bmp|ico|svg)$/.test(lower)) return 'image';
  if (ext === '.html' || ext === '.htm') return 'html';
  if (ext === '.tsv' || ext === '.csv') return 'table';
  return 'text';
}

/**
 * Confina la ruta de un documento a la raíz AI-DLC: rechaza rutas absolutas,
 * segmentos `..` y segmentos ocultos (NFR4.3).
 */
export function isSafeDocumentPath(path: string): boolean {
  if (typeof path !== 'string' || !path.trim()) return false;
  if (path.includes('\u0000')) return false;
  if (/^[\\/]/.test(path)) return false;
  if (/^[a-zA-Z]:/.test(path)) return false;
  const segments = path.split(/[\\/]+/).filter((segment) => segment.length > 0);
  if (segments.length === 0) return false;
  return segments.every((segment) => segment !== '..' && !segment.startsWith('.'));
}

/** URL codificada para servir imágenes/HTML desde `GET /raw/*`. */
export function rawUrl(path: string): string {
  const encoded = String(path || '')
    .split(/[\\/]+/)
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `/raw/${encoded}`;
}

function artifactNameFromPath(path: string, name: string): string {
  if (name) return name;
  const parts = String(path || '').split('/');
  return parts[parts.length - 1] || '';
}

/** Adapta `GET /api/stage` a la lista de artefactos de la etapa (US2.2). */
export function adaptStageFiles(raw: RawStageFiles | null | undefined): StageArtifact[] {
  const files = raw?.files;
  if (!Array.isArray(files)) return [];
  return files
    .filter((file): file is RawStageFile => Boolean(file))
    .map((file) => {
      const path = toStringValue(file.path);
      const name = artifactNameFromPath(path, toStringValue(file.name));
      return {
        id: path || name,
        name,
        unit: toStringValue(file.unit),
        path,
        size: toNumberValue(file.size),
        mtimeMs: toNumberValue(file.mtimeMs),
        kind: documentKindFromPath(path || name),
        readable: Boolean(path),
      };
    });
}

/** Adapta `GET /api/file` al documento abierto (contrato C1). */
export function adaptDocument(path: string, raw: RawDocument | null | undefined): DocumentView {
  return {
    path,
    content: typeof raw?.content === 'string' ? raw.content : '',
    kind: documentKindFromPath(path),
    editable: raw?.editable === true,
    mtimeMs: typeof raw?.mtimeMs === 'number' ? raw.mtimeMs : undefined,
  };
}
