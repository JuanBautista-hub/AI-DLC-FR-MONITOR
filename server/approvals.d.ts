// Tipos del módulo `server/approvals.js` (CommonJS sin declaraciones de
// tipos). Los consumen los pasos BDD de `features/steps/approvals.steps.ts`.

/** Documento que acompaña a una aprobación pendiente. */
export interface PendingApprovalDocument {
  readonly name: string;
  readonly label: string;
  readonly path: string;
  readonly unit: string;
}

/** Aprobación pendiente del motor: el ámbito se decide por su `intent`. */
export interface PendingApproval {
  readonly id: string;
  readonly kind: string;
  readonly title: string;
  readonly detail: string;
  readonly choices: readonly string[];
  readonly stage: string;
  readonly phase: string;
  readonly unit: string;
  readonly intent: string;
  readonly chat: string;
  readonly documents: readonly PendingApprovalDocument[];
  readonly questionsFile: string;
  readonly createdAt: string;
  readonly readOnly: boolean;
}

/** Ámbito del espacio de trabajo completo (el de esta unidad). */
export const WORKSPACE_SCOPE: string;

/**
 * ¿La aprobación del intent indicado cae en el ámbito pedido? Con el ámbito del
 * espacio de trabajo se quedan todas; con un nombre de intent, solo las suyas.
 */
export function inScope(intent: string, scope: string): boolean;

/** Filtra las aprobaciones por el ámbito pedido. */
export function filterByScope(
  approvals: readonly PendingApproval[],
  scope: string,
): PendingApproval[];

/** Aprobaciones pendientes del ámbito (por defecto, todo el espacio de trabajo). */
export function listPending(scope?: string): PendingApproval[];
