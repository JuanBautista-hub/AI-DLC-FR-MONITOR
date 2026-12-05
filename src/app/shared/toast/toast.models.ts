/**
 * Niveles, cola y accesibilidad de los toasts (US5.1). Módulo puro, sin Angular:
 * lo consumen el componente de toasts, el servicio de overlay, la actividad y
 * los escenarios BDD.
 */

/** Nivel visual de un toast notable. */
export type ToastLevel = 'info' | 'success' | 'warning' | 'error';

/** Mensaje de toast ya normalizado, con su contador para agrupar ráfagas. */
export interface ToastMessage {
  readonly id: string;
  readonly level: ToastLevel;
  readonly message: string;
  readonly count: number;
}

/** Nivel y texto de un toast antes de entrar en la cola. */
export interface ToastSeed {
  readonly level: ToastLevel;
  readonly message: string;
}

/** Máximo de toasts simultáneos para no saturar la pantalla. */
export const MAX_TOASTS = 3;

/** Tiempo por defecto antes de cerrar un toast automáticamente. */
export const DEFAULT_TOAST_DURATION_MS = 4000;

const TOAST_ICONS: Readonly<Record<ToastLevel, string>> = {
  info: 'fa-solid fa-circle-info',
  success: 'fa-solid fa-circle-check',
  warning: 'fa-solid fa-triangle-exclamation',
  error: 'fa-solid fa-circle-xmark',
};

/** Normaliza un nivel recibido de la API; `null` si no es un nivel conocido. */
export function normalizeToastLevel(value: unknown): ToastLevel | null {
  return value === 'info' || value === 'success' || value === 'warning' || value === 'error'
    ? value
    : null;
}

/** Encola un toast agrupando ráfagas idénticas y limitando la cola a `MAX_TOASTS`. */
export function pushToast(
  queue: readonly ToastMessage[],
  level: ToastLevel,
  message: string,
  id: string,
): readonly ToastMessage[] {
  const clean = message.trim();
  if (!clean) return queue;

  const existing = queue.findIndex((item) => item.level === level && item.message === clean);
  if (existing >= 0) {
    const updated: ToastMessage = { ...queue[existing], count: queue[existing].count + 1 };
    const rest = queue.filter((_, index) => index !== existing);
    return capToasts([...rest, updated]);
  }

  return capToasts([...queue, { id, level, message: clean, count: 1 }]);
}

function capToasts(queue: readonly ToastMessage[]): readonly ToastMessage[] {
  return queue.length > MAX_TOASTS ? queue.slice(queue.length - MAX_TOASTS) : queue;
}

/** Quita un toast de la cola por su id. */
export function dismissToast(queue: readonly ToastMessage[], id: string): readonly ToastMessage[] {
  return queue.filter((item) => item.id !== id);
}

/** Toasts visibles: nunca más de `max`, mostrando los más recientes. */
export function visibleToasts(
  queue: readonly ToastMessage[],
  max = MAX_TOASTS,
): readonly ToastMessage[] {
  return queue.length > max ? queue.slice(queue.length - max) : queue;
}

/** Rol accesible del toast: `alert` para avisos/errores y `status` para el resto. */
export function toastAriaRole(level: ToastLevel): 'status' | 'alert' {
  return level === 'warning' || level === 'error' ? 'alert' : 'status';
}

/** Icono Font Awesome de cada nivel de toast. */
export function toastIcon(level: ToastLevel): string {
  return TOAST_ICONS[level];
}
