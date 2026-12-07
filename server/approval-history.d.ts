// Tipos del módulo `server/approval-history.js` (CommonJS sin declaraciones de
// tipos). Los consumen los pasos BDD de `features/steps/approvals.steps.ts`.

/** Entrada del audit tal y como la devuelve `parseAudit` (backend). */
export interface AuditEntry {
  readonly time: string;
  readonly event: string;
  readonly title: string;
  readonly fields: Record<string, string>;
  readonly detail: string;
  readonly actor: string;
}

/** Audit de un intent del espacio de trabajo: sus entradas y el intent al que pertenecen. */
export interface IntentAudit {
  readonly intent: string;
  readonly entries: readonly AuditEntry[];
}

/** Decisión resuelta del historial, con la forma que consume la vista. */
export interface ApprovalDecision {
  readonly id: string;
  readonly title: string;
  readonly stage: string;
  readonly status: string;
  readonly decidedAt: string;
  readonly documents: readonly unknown[];
  /** Intent del que viene la decisión (C3 ampliado en el loop-back 4). */
  readonly intent: string;
  /** Workspace (raíz AI-DLC) del que viene la decisión. */
  readonly workspace: string;
}

/** Tramo del historial con el total de decisiones registradas. */
export interface ApprovalHistoryPage {
  readonly approvals: ApprovalDecision[];
  readonly total: number;
}

/**
 * Traduce las entradas del audit a las decisiones del historial (más reciente
 * primero). El `intent` es el trabajo al que pertenece el audit y cada fila lo
 * declara.
 */
export function toApprovalDecisions(
  entries: readonly AuditEntry[],
  intent?: string,
): ApprovalDecision[];

/**
 * Agrega el historial de todos los intents del espacio de trabajo: cada
 * elemento es el audit de un intent (`{ intent, entries }`). Devuelve el
 * conjunto agregado, sin repetidas y de la decisión más reciente a la más
 * antigua.
 */
export function aggregateApprovalDecisions(
  intentLists: readonly IntentAudit[],
): ApprovalDecision[];

/** Une las decisiones de varios intents, sin repetidas y de la más reciente a la más antigua. */
export function mergeDecisions(
  decisionLists: readonly (readonly ApprovalDecision[])[],
): ApprovalDecision[];

/** Aplica `limit`/`offset` al historial completo. */
export function paginateApprovalDecisions(
  decisions: readonly ApprovalDecision[],
  limit: number,
  offset: number,
): ApprovalHistoryPage;

/** Historial del espacio de trabajo, leído del audit completo de todos sus intents. */
export function listApprovalHistory(limit?: number, offset?: number): ApprovalHistoryPage;

/** Workspace de las decisiones: la raíz AI-DLC que está leyendo el visor. */
export function historyWorkspace(): string;

/** Tramo por defecto del historial (NFR4.2). */
export const DEFAULT_HISTORY_LIMIT: number;
