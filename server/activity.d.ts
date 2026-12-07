// Tipos del módulo `server/activity.js` (CommonJS sin declaraciones de tipos).
// Los consumen los pasos BDD de `features/steps/activity.steps.ts`.

export interface ActivityEventViewDto {
  readonly id: string;
  readonly timestamp: string;
  readonly event: string;
  readonly stage: string;
  readonly actor: string;
}

/** Traduce entradas del audit a la lista plana de `ActivityEventView` que declara C1. */
export function toActivityEvents(entries: readonly unknown[]): ActivityEventViewDto[];

/** Traduce una entrada del audit a un único `ActivityEventView`. */
export function toActivityEvent(entry: unknown): ActivityEventViewDto | null;

/** Feed del audit del intent activo, del más reciente al más antiguo. */
export function listActivity(): ActivityEventViewDto[];
