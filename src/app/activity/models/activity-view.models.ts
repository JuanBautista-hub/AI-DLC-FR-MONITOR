import type { ViewStatus } from '../../intents/models/intent-view.models';
import {
  normalizeToastLevel,
  type ToastLevel,
  type ToastSeed,
} from '../../shared/toast/toast.models';

export type { ToastLevel, ToastMessage, ToastSeed } from '../../shared/toast/toast.models';
export {
  DEFAULT_TOAST_DURATION_MS,
  MAX_TOASTS,
  dismissToast,
  pushToast,
  toastAriaRole,
  toastIcon,
  visibleToasts,
} from '../../shared/toast/toast.models';

/**
 * Modelos y funciones puras del feed de actividad y los toasts (US4.1, US5.1).
 * Este módulo no depende de Angular: lo consumen el servicio de datos, los
 * componentes y los escenarios BDD.
 */

/** Evento de actividad del audit, con su actor y su hora (contrato C3 `ActivityEventView`). */
export interface ActivityEventView {
  readonly id: string;
  readonly timestamp: string;
  readonly event: string;
  readonly stage: string;
  readonly actor: string;
}

/** Evento crudo tal y como lo entrega `GET /api/activity` (solo lo que consume la ACL). */
export interface RawActivityEvent {
  readonly id?: unknown;
  readonly timestamp?: unknown;
  readonly event?: unknown;
  readonly stage?: unknown;
  readonly actor?: unknown;
}

/**
 * Respuesta de `GET /api/activity` según C1: lista plana de `ActivityEventView`.
 * La ACL acepta la forma del contrato y, por tolerancia, la forma cruda.
 */
export type ActivityEventList = readonly (
  | ActivityEventView
  | RawActivityEvent
  | null
  | undefined
)[];

/** Resultado de adaptar la respuesta del audit: eventos legibles y cuántos se omitieron. */
export interface ActivityFeed {
  readonly events: readonly ActivityEventView[];
  readonly dropped: number;
}

/** Notificación del backend existente (`GET /api/notifications`). */
export interface RawNotification {
  readonly id?: unknown;
  readonly message?: unknown;
  readonly level?: unknown;
  readonly intent?: unknown;
  readonly source?: unknown;
  readonly time?: unknown;
}

/** Respuesta de `GET /api/notifications`. */
export interface RawNotifications {
  readonly notifications?: ReadonlyArray<RawNotification | null> | null;
}

/** Evento SSE del visor (contrato C2); se acepta la forma plana y la anidada del backend. */
export interface ViewerEventLike {
  readonly type?: string;
  readonly [key: string]: unknown;
}

export const MAX_ACTIVITY_EVENTS = 200;

const EVENT_LABELS: Readonly<Record<string, string>> = {
  STAGE_COMPLETED: 'Etapa completada',
  STAGE_FAILED: 'Etapa fallida',
  STAGE_REJECTED: 'Etapa rechazada',
  STAGE_AWAITING_APPROVAL: 'Aprobación pendiente',
  PHASE_COMPLETED: 'Fase completada',
  WORKFLOW_COMPLETED: 'Workflow completado',
  QUESTION_ASKED: 'Pregunta',
  QUESTION_UNANSWERED: 'Pregunta sin responder',
  REVIEW_REQUESTED: 'Revisión solicitada',
  DECISION_RECORDED: 'Decisión registrada',
  PLAN_APPROVAL_RECORDED: 'Plan aprobado',
  PLAN_APPROVAL_SKIPPED: 'Plan omitido',
  PLAN_APPROVAL_BLOCKED: 'Plan bloqueado',
  SUBAGENT_DISPATCHED: 'Subagente despachado',
};

function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function firstText(...values: readonly unknown[]): string {
  for (const value of values) {
    const text = textValue(value);
    if (text) return text;
  }
  return '';
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function isReadableTimestamp(value: string): boolean {
  return value.length > 0 && !Number.isNaN(Date.parse(value));
}

/** Hora `HH:mm:ss` del timestamp ISO, tal y como la registra el audit. */
export function formatActivityTime(timestamp: string): string {
  const match = /T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(timestamp || '');
  if (!match) return '';
  const seconds = match[3] ?? '00';
  return `${match[1]}:${match[2]}:${seconds}`;
}

/** Adapta un evento crudo; devuelve `null` si es ilegible (se omite sin romper el feed). */
export function adaptActivityEvent(
  raw: RawActivityEvent | null | undefined,
): ActivityEventView | null {
  if (!raw) return null;
  const timestamp = firstText(raw.timestamp);
  const event = firstText(raw.event);
  if (!isReadableTimestamp(timestamp) || !event) return null;
  const actor = firstText(raw.actor);
  const stage = firstText(raw.stage);
  const id = firstText(raw.id) || `${timestamp}:${event}:${actor}:${stage}`;
  return { id, timestamp, event, stage, actor };
}

/** Adapta la respuesta de `GET /api/activity`, contando los eventos omitidos. */
export function adaptActivity(
  raw: ActivityEventList | null | undefined,
): ActivityFeed {
  if (!Array.isArray(raw)) return { events: [], dropped: 0 };
  const events: ActivityEventView[] = [];
  let dropped = 0;
  for (const item of raw) {
    const event = adaptActivityEvent(item);
    if (event) events.push(event);
    else dropped += 1;
  }
  return { events, dropped };
}

/**
 * Adapta `GET /api/notifications` (backend existente) al feed de actividad.
 * El contrato C1 pide alinear las rutas con las ya existentes, así que este
 * adaptador sirve de respaldo cuando `/api/activity` todavía no está expuesto.
 */
export function adaptNotifications(
  raw: RawNotifications | null | undefined,
): ActivityFeed {
  const list = raw?.notifications;
  if (!Array.isArray(list)) return { events: [], dropped: 0 };

  const events: ActivityEventView[] = [];
  let dropped = 0;
  for (const item of list) {
    const timestamp = firstText(item?.time);
    const message = firstText(item?.message);
    if (!isReadableTimestamp(timestamp) || !message) {
      dropped += 1;
      continue;
    }
    const actor = firstText(item?.source);
    const id = firstText(item?.id) || `${timestamp}:${message}:${actor}`;
    events.push({ id, timestamp, event: message, stage: '', actor });
  }
  return { events, dropped };
}

/** Estado del feed: vacío, parcial (hubo eventos ilegibles) o éxito (US4.1). */
export function activityViewStatus(feed: ActivityFeed): ViewStatus {
  if (feed.events.length === 0) return feed.dropped > 0 ? 'partial' : 'empty';
  return feed.dropped > 0 ? 'partial' : 'success';
}

/** Adapta un evento SSE a actividad legible, tolerando la forma plana y la anidada. */
export function activityFromViewerEvent(
  event: ViewerEventLike | null | undefined,
): ActivityEventView | null {
  if (!event) return null;
  const notification = asRecord(event['notification']);
  const approval = asRecord(event['approval']);
  const source = notification ?? approval ?? event;

  const timestamp = firstText(source['time'], source['timestamp'], event['timestamp']);
  const eventName = firstText(
    event['event'],
    notification ? notification['message'] : '',
    approval ? `Aprobación: ${firstText(approval['title'])}` : '',
    event['type'],
  );
  if (!isReadableTimestamp(timestamp) || !eventName) return null;

  const actor = firstText(source['actor'], source['source']);
  const stage = firstText(source['stage'], approval?.['stage']);
  const id = firstText(source['id'], event['id']) || `${timestamp}:${eventName}:${actor}`;
  return { id, timestamp, event: eventName, stage, actor };
}

/** Antepone un evento nuevo al feed, sin duplicados y con tope de memoria. */
export function prependActivity(
  events: readonly ActivityEventView[],
  event: ActivityEventView,
  max = MAX_ACTIVITY_EVENTS,
): readonly ActivityEventView[] {
  const next = [event, ...events.filter((item) => item.id !== event.id)];
  return next.length > max ? next.slice(0, max) : next;
}

/** Nivel de toast del evento, o `null` cuando no es notable (US5.1). */
export function eventLevel(event: Pick<ActivityEventView, 'event'>): ToastLevel | null {
  const name = (event.event || '').toUpperCase();
  if (/FAIL|ERROR|REJECT|BLOCKED|DENIED/.test(name)) return 'error';
  if (/AWAITING|QUESTION|DECISION|PLAN_APPROVAL|REVIEW|PENDING|WARNING/.test(name)) return 'warning';
  if (/COMPLETED|COMPLETE|APPROVED|SUCCESS|DONE/.test(name)) return 'success';
  if (/NOTIFY|NOTABLE|APPROVAL/.test(name)) return 'info';
  return null;
}

/** Texto en español del evento del audit (sin datos personales). */
export function eventLabel(eventName: string): string {
  return EVENT_LABELS[eventName] || eventName;
}

/** Convierte un evento de actividad en un toast con nivel, si es notable. */
export function toastForActivity(event: ActivityEventView): ToastSeed | null {
  const level = eventLevel(event);
  if (!level) return null;
  const where = event.stage ? `: ${event.stage}` : '';
  return { level, message: `${eventLabel(event.event)}${where}` };
}

/**
 * Convierte un evento SSE en un toast. Las notificaciones del backend y las
 * aprobaciones/pendientes ya traen su nivel; el resto se deriva del evento.
 */
export function toastFromViewerEvent(
  event: ViewerEventLike | null | undefined,
): ToastSeed | null {
  if (!event) return null;
  const notification = asRecord(event['notification']);
  if (notification) {
    const level = normalizeToastLevel(notification['level']);
    const message = firstText(notification['message']);
    if (level && message) return { level, message };
  }

  const approval = asRecord(event['approval']);
  if (approval) {
    const title = firstText(approval['title']) || 'Aprobación';
    const stage = firstText(approval['stage']);
    const status = firstText(approval['status']);
    const level: ToastLevel =
      event['type'] === 'decision' ? (status === 'approved' ? 'success' : 'error') : 'warning';
    return { level, message: `${title}${stage ? `: ${stage}` : ''}` };
  }

  const activity = activityFromViewerEvent(event);
  return activity ? toastForActivity(activity) : null;
}
