// Tipos del módulo `server/lib/http.js` (CommonJS sin declaraciones de tipos).
// Los consumen los pasos BDD de `features/steps/activity.steps.ts`.

export interface ProblemDetail {
  readonly type: string;
  readonly title: string;
  readonly detail: string;
  readonly instance?: string;
}

export const PROBLEMS: {
  readonly origin: ProblemDetail;
  readonly invalidRequest: ProblemDetail;
  readonly internal: ProblemDetail;
};

export function problemBody(status: number, problem: ProblemDetail): Record<string, unknown>;

export function sendProblem(res: unknown, status: number, problem: ProblemDetail): void;

/**
 * Responde a un fallo inesperado con un problema RFC 9457 genérico: el
 * mensaje interno de la excepción se registra en el log del servidor y no se
 * envía al cliente.
 */
export function sendFailure(res: unknown, status: number, failure: unknown, context?: string): void;

export function send(res: unknown, code: number, body: unknown, type?: string): void;

export function readBody(req: unknown, limit: number): Promise<Buffer>;

export function sameOrigin(req: unknown): boolean;
