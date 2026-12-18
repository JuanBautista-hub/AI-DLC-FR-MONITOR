import type { IntentDetail, StageStatus } from '../../intents/models/intent-view.models';

/**
 * Modelos y funciones puras de los recordatorios opcionales de Pre-Construction
 * (contrato C3 `PreConstructionRemindersServiceContract`). Este módulo no depende
 * de Angular: lo consumen el servicio, el banner y los escenarios BDD.
 */
export type ReminderKey = 'database' | 'uiMockups';
export type ReminderStatus = 'pending' | 'drafted' | 'approved' | 'skipped';
export type ReminderTool = 'penpot' | 'figma' | 'html-prototype' | 'excalidraw';
export type ApplicabilityState = 'applies' | 'not-applicable';

export interface DesignArtifact {
  readonly path: string;
  readonly kind: 'database-schema' | 'ui-mockups';
  readonly exists: boolean;
  readonly content: string | null;
}

export interface DatabaseReminder {
  readonly enabled: boolean;
  readonly mode: 'optional';
  readonly artifact: 'database-schema.md';
  readonly format: 'mermaid-er';
  readonly status: ReminderStatus;
}

export interface UiMockupsReminder {
  readonly enabled: boolean;
  readonly mode: 'optional';
  readonly tool: ReminderTool;
  readonly artifact: 'ui-mockups.md';
  readonly externalUrl: string;
  readonly status: ReminderStatus;
}

export interface ReminderConfiguration {
  readonly scope?: 'project';
  readonly database: DatabaseReminder;
  readonly uiMockups: UiMockupsReminder;
}

export interface Applicability {
  readonly database: ApplicabilityState;
  readonly uiMockups: ApplicabilityState;
  readonly intent?: string;
}

export interface Prompts {
  readonly database: string;
  readonly uiMockups: string;
}

export interface RemindersState {
  readonly configuration: ReminderConfiguration;
  readonly applicability: Applicability;
  readonly prompts: Prompts;
  readonly intent: string;
}

export interface DesignArtifacts {
  readonly intent: string;
  readonly database: DesignArtifact;
  readonly uiMockups: DesignArtifact;
}

export interface Problem {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly instance: string;
}

export interface MermaidBlock {
  readonly index: number;
  readonly source: string;
}

export type DesignSectionState = 'loading' | 'not-applicable' | 'empty' | 'error' | 'ready';

export const EXTERNAL_LINK_TARGET = '_blank';
export const EXTERNAL_LINK_REL = 'noopener noreferrer';

export const DESIGN_LABELS = {
  notApplicable: 'No aplica',
  approve: 'Marcar como aprobado',
  approved: 'Aprobado',
  retry: 'Reintentar',
  loading: 'Cargando…',
  externalEmpty: 'Sin enlace externo configurado',
  externalLink: 'Abrir mockups externos',
  databaseEmpty: 'Sin datos: el archivo database-schema.md aún no existe o está vacío.',
  mockupsEmpty: 'Sin datos: el archivo ui-mockups.md aún no existe o está vacío.',
  databaseNoErd: 'Sin diagrama ERD en database-schema.md.',
  databaseError: 'No se pudieron cargar los datos de esta sección.',
  mockupsError: 'No se pudieron cargar los datos de esta sección.',
} as const;

export const PRE_CONSTRUCTION_LABELS = {
  optionalSuggested: 'Opcional / Sugerido',
  copyPrompt: 'Copiar prompt para la IA',
  continueToConstruction: 'Continuar a Construction',
  disableReminder: 'No volver a recordar en este intent',
} as const;

export const DISABLE_CONFIRMATION_MESSAGE =
  '¿No volver a recordar en este intent? Los recordatorios de Pre-Construction se desactivarán para todo el proyecto.';

const REMINDER_KEYS: readonly ReminderKey[] = ['database', 'uiMockups'];
const REMINDER_STATUSES: readonly ReminderStatus[] = ['pending', 'drafted', 'approved', 'skipped'];
const REMINDER_TOOLS: readonly ReminderTool[] = ['penpot', 'figma', 'html-prototype', 'excalidraw'];
const CONSTRUCTION_ACTIVE_STATUSES: readonly StageStatus[] = ['running', 'awaiting', 'revising'];

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function firstText(...values: readonly unknown[]): string {
  for (const value of values) {
    const text = toText(value);
    if (text) return text;
  }
  return '';
}

function isReminderStatus(value: unknown): value is ReminderStatus {
  return typeof value === 'string' && REMINDER_STATUSES.includes(value as ReminderStatus);
}

function isReminderTool(value: unknown): value is ReminderTool {
  return typeof value === 'string' && REMINDER_TOOLS.includes(value as ReminderTool);
}

/** Configuración por defecto de proyecto (FR1.3). */
export function defaultConfiguration(): ReminderConfiguration {
  return {
    scope: 'project',
    database: {
      enabled: true,
      mode: 'optional',
      artifact: 'database-schema.md',
      format: 'mermaid-er',
      status: 'pending',
    },
    uiMockups: {
      enabled: true,
      mode: 'optional',
      tool: 'penpot',
      artifact: 'ui-mockups.md',
      externalUrl: '',
      status: 'pending',
    },
  };
}

export function defaultDesignArtifacts(intent = ''): DesignArtifacts {
  return {
    intent,
    database: {
      path: 'inception/pre-construction/database-schema.md',
      kind: 'database-schema',
      exists: false,
      content: null,
    },
    uiMockups: {
      path: 'inception/pre-construction/ui-mockups.md',
      kind: 'ui-mockups',
      exists: false,
      content: null,
    },
  };
}

/** Adapta la respuesta de la API (o un evento SSE) a `RemindersState`. */
export function adaptRemindersState(raw: unknown): RemindersState {
  const record = toRecord(raw);
  const configurationRaw = toRecord(record['configuration']);
  const databaseRaw = toRecord(configurationRaw['database']);
  const uiMockupsRaw = toRecord(configurationRaw['uiMockups']);
  const applicabilityRaw = toRecord(record['applicability']);
  const promptsRaw = toRecord(record['prompts']);

  const configuration: ReminderConfiguration = {
    scope: 'project',
    database: {
      enabled: typeof databaseRaw['enabled'] === 'boolean' ? databaseRaw['enabled'] : true,
      mode: 'optional',
      artifact: 'database-schema.md',
      format: 'mermaid-er',
      status: isReminderStatus(databaseRaw['status']) ? databaseRaw['status'] : 'pending',
    },
    uiMockups: {
      enabled: typeof uiMockupsRaw['enabled'] === 'boolean' ? uiMockupsRaw['enabled'] : true,
      mode: 'optional',
      tool: isReminderTool(uiMockupsRaw['tool']) ? uiMockupsRaw['tool'] : 'penpot',
      artifact: 'ui-mockups.md',
      externalUrl: toText(uiMockupsRaw['externalUrl']),
      status: isReminderStatus(uiMockupsRaw['status']) ? uiMockupsRaw['status'] : 'pending',
    },
  };

  const applicability: Applicability = {
    database: applicabilityRaw['database'] === 'applies' ? 'applies' : 'not-applicable',
    uiMockups: applicabilityRaw['uiMockups'] === 'applies' ? 'applies' : 'not-applicable',
  };

  const prompts: Prompts = {
    database: toText(promptsRaw['database']),
    uiMockups: toText(promptsRaw['uiMockups']),
  };

  return { configuration, applicability, prompts, intent: toText(record['intent']) };
}

function adaptArtifact(raw: unknown, kind: DesignArtifact['kind'], fileName: string): DesignArtifact {
  const record = toRecord(raw);
  return {
    path: toText(record['path']) || `inception/pre-construction/${fileName}`,
    kind,
    exists: record['exists'] === true,
    content: typeof record['content'] === 'string' ? record['content'] : null,
  };
}

/** Adapta la respuesta de `GET /api/pre-construction/artifacts`. */
export function adaptDesignArtifacts(raw: unknown): DesignArtifacts {
  const record = toRecord(raw);
  return {
    intent: toText(record['intent']),
    database: adaptArtifact(record['database'], 'database-schema', 'database-schema.md'),
    uiMockups: adaptArtifact(record['uiMockups'], 'ui-mockups', 'ui-mockups.md'),
  };
}

/** Normaliza un error de la API a un problema RFC 9457, tolerando el formato legado. */
export function parseProblem(body: unknown, status: number): Problem {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    const title = firstText(record['title'], record['error'], record['message']) || 'Error de la API';
    const detail = firstText(record['detail'], record['error']) || title;
    return {
      type: firstText(record['type']) || 'about:blank',
      title,
      status: typeof record['status'] === 'number' ? record['status'] : status,
      detail,
      instance: firstText(record['instance']),
    };
  }
  return {
    type: 'about:blank',
    title: 'No se pudo conectar con la API',
    status,
    detail: '',
    instance: '',
  };
}

/** Prompt del recordatorio indicado (BR3.2). */
export function promptFor(prompts: Prompts, key: ReminderKey): string {
  return prompts[key];
}

/** Recordatorios que deben mostrarse en el banner: aplicables, habilitados y pending (BR2.7). */
export function activeReminderKeys(configuration: ReminderConfiguration, applicability: Applicability): ReminderKey[] {
  return REMINDER_KEYS.filter(
    (key) => configuration[key].enabled && configuration[key].status === 'pending' && applicability[key] === 'applies',
  );
}

/** Visibilidad del banner: transición a Construction y algún recordatorio activo (BR2.7, BR3.5). */
export function isBannerVisible(
  configuration: ReminderConfiguration,
  applicability: Applicability,
  inConstruction = true,
): boolean {
  return Boolean(inConstruction) && activeReminderKeys(configuration, applicability).length > 0;
}

/** ¿El intent seleccionado está en fase Construction? Detección de la transición (FR2.1). */
export function isConstructionState(detail: IntentDetail | null | undefined): boolean {
  if (!detail) return false;
  const construction = detail.phases.find((phase) => phase.phase === 'construction');
  if (!construction) return false;
  if ((construction.state || '').trim().toLowerCase() === 'active') return true;
  return construction.stages.some((stage) => CONSTRUCTION_ACTIVE_STATUSES.includes(stage.status));
}

/** ¿El bloque Mermaid declara un diagrama entidad-relación? (FR4.1, W2). */
export function isErDiagramSource(source: string | null | undefined): boolean {
  return typeof source === 'string' && /^\s*erDiagram\b/.test(source);
}

/** Extrae los bloques delimitados ```mermaid de un artefacto Markdown (FR4.1, W2). */
export function extractMermaidBlocks(content: string | null | undefined): MermaidBlock[] {
  if (typeof content !== 'string' || !content) return [];
  const blocks: MermaidBlock[] = [];
  const pattern = /```mermaid[ \t]*\r?\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null = pattern.exec(content);
  while (match !== null) {
    const source = match[1].trim();
    if (source) blocks.push({ index: blocks.length, source });
    match = pattern.exec(content);
  }
  return blocks;
}

/** URL externa segura para el enlace de mockups: solo http/https válidas (FR4.2, NFR3). */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}
