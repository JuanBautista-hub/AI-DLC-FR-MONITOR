/**
 * View models de la vista de aprobaciones (contrato C3) y las funciones puras
 * que adaptan la API del backend (`/api/approvals`, `/api/approvals/history`) a
 * esos modelos. Este módulo no depende de Angular: lo consumen los servicios,
 * los componentes y los escenarios BDD.
 */
import type { ViewStatus } from '../../intents/models/intent-view.models';

/** Aprobación vista en la consola (contrato C3 `ApprovalView`). */
export interface ApprovalView {
  readonly id: string;
  readonly stage: string;
  readonly title: string;
  readonly documentPath: string;
  readonly decision: string;
  readonly date: string;
  /** Trabajo (intent) del que viene la fila: distinte las de otros trabajos. */
  readonly intent: string;
  /** Workspace (raíz AI-DLC) del que viene la fila. */
  readonly workspace: string;
}

/** Tramo de historial adaptado: decisiones cargadas y total de decisiones. */
export interface ApprovalHistory {
  readonly approvals: readonly ApprovalView[];
  readonly total: number;
}

// ---------- Respuestas crudas del backend (solo lo que consume la ACL) ----------

export interface RawApproval {
  readonly id?: string;
  readonly title?: string;
  readonly stage?: string;
  readonly status?: string;
  readonly createdAt?: string;
  readonly decidedAt?: string;
  readonly documents?: ReadonlyArray<{ readonly path?: string } | null> | null;
  /** Trabajo (intent) al que pertenece la fila. */
  readonly intent?: string;
  /** Workspace (raíz AI-DLC) al que pertenece la fila. */
  readonly workspace?: string;
}

export interface RawApprovalList {
  readonly approvals?: ReadonlyArray<RawApproval | null> | null;
}

export interface RawApprovalHistory {
  readonly approvals?: ReadonlyArray<RawApproval | null> | null;
  readonly total?: number;
}

const DECISIONS: ReadonlySet<string> = new Set(['approved', 'rejected']);

function toStringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNumberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Ruta del documento a revisar: la del primer documento que la trae. Queda vacía
 * cuando la aprobación no trae documento (estado «no disponible», AC3.1.4).
 */
function documentPathOf(raw: RawApproval | null | undefined): string {
  const documents = raw?.documents;
  if (!Array.isArray(documents)) return '';
  for (const document of documents) {
    const path = toStringValue(document?.path);
    if (path) return path;
  }
  return '';
}

/** Decisión registrada ('approved'/'rejected'); vacía si la aprobación sigue pendiente. */
function decisionOf(raw: RawApproval | null | undefined): string {
  const status = toStringValue(raw?.status);
  return DECISIONS.has(status) ? status : '';
}

/** Adapta una aprobación del backend al view model compartido (C3). */
export function adaptApproval(raw: RawApproval | null | undefined): ApprovalView {
  return {
    id: toStringValue(raw?.id),
    stage: toStringValue(raw?.stage),
    title: toStringValue(raw?.title),
    documentPath: documentPathOf(raw),
    decision: decisionOf(raw),
    date: toStringValue(raw?.decidedAt),
    intent: toStringValue(raw?.intent),
    workspace: toStringValue(raw?.workspace),
  };
}

/** Adapta la lista de aprobaciones de `GET /api/approvals`. */
export function adaptApprovalList(raw: RawApprovalList | null | undefined): ApprovalView[] {
  const items = raw?.approvals;
  if (!Array.isArray(items)) return [];
  return items.filter((item): item is RawApproval => Boolean(item)).map(adaptApproval);
}

/** Adapta la página de historial de `GET /api/approvals/history`. */
export function adaptApprovalHistory(raw: RawApprovalHistory | null | undefined): ApprovalHistory {
  const approvals = adaptApprovalList(raw);
  const total = toNumberValue(raw?.total);
  return { approvals, total: total > 0 ? total : approvals.length };
}

/** ¿La aprobación trae documento para revisar? */
export function hasDocument(approval: ApprovalView): boolean {
  return Boolean(approval?.documentPath);
}

/** Estado de las pendientes: vacío, parcial (falta un documento) o éxito. */
export function approvalListStatus(approvals: readonly ApprovalView[]): ViewStatus {
  if (approvals.length === 0) return 'empty';
  return approvals.some((approval) => !hasDocument(approval)) ? 'partial' : 'success';
}

/** Estado del historial: vacío, parcial (tramo cargado frente al total) o éxito. */
export function approvalHistoryStatus(history: ApprovalHistory): ViewStatus {
  if (history.approvals.length === 0) return 'empty';
  return history.approvals.length < history.total ? 'partial' : 'success';
}
