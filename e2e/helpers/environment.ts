/**
 * Entorno local de la suite E2E: puerto dedicado, URL base de loopback,
 * navegador del sistema por canal y tiempos de espera. Solo valores locales;
 * no se admite `E2E_BASE_URL` ni servicios externos.
 */

export type E2EBrowserChannel = 'chrome' | 'msedge';

export interface E2EEnvironment {
  readonly port: number;
  readonly baseUrl: string;
  readonly browserChannel: E2EBrowserChannel;
  readonly headless: boolean;
  readonly serverStartTimeoutMs: number;
  readonly actionTimeoutMs: number;
  readonly testTimeoutMs: number;
}

export const DEFAULT_E2E_PORT = 5617;
export const MIN_E2E_PORT = 1024;
export const MAX_E2E_PORT = 65535;
export const DEFAULT_E2E_BROWSER_CHANNEL: E2EBrowserChannel = 'chrome';
export const DEFAULT_SERVER_START_TIMEOUT_MS = 180000;
export const DEFAULT_ACTION_TIMEOUT_MS = 15000;
export const DEFAULT_TEST_TIMEOUT_MS = 90000;

/** Valida un puerto local (entero 1024–65535); rechaza vacío, texto y fuera de rango. */
export function validateE2EPort(raw: unknown): number {
  const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
  if (!text || !/^[0-9]+$/.test(text)) {
    throw new Error(
      `El puerto E2E_PORT no es válido. Debe ser un entero entre ${MIN_E2E_PORT} y ${MAX_E2E_PORT}; ajusta E2E_PORT o elimínalo para usar el valor por defecto ${DEFAULT_E2E_PORT}.`,
    );
  }
  const port = Number(text);
  if (!Number.isInteger(port) || port < MIN_E2E_PORT || port > MAX_E2E_PORT) {
    throw new Error(
      `El puerto E2E_PORT no es válido: debe estar entre ${MIN_E2E_PORT} y ${MAX_E2E_PORT}. Ajusta E2E_PORT o elimínalo para usar el valor por defecto ${DEFAULT_E2E_PORT}.`,
    );
  }
  return port;
}

/** `E2E_PORT` ausente usa 5617; si está presente debe ser un puerto local válido. */
export function resolveE2EPort(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_E2E_PORT;
  return validateE2EPort(raw);
}

/** `msedge` selecciona Edge del sistema; cualquier otro valor o ausencia usa Chrome. */
export function resolveBrowserChannel(raw: string | undefined): E2EBrowserChannel {
  const normalized = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return normalized === 'msedge' ? 'msedge' : DEFAULT_E2E_BROWSER_CHANNEL;
}

export function browserChannelLabel(channel: E2EBrowserChannel): string {
  return channel === 'msedge' ? 'Edge' : 'Chrome';
}

export function resolveEnvironment(env: Record<string, string | undefined> = process.env): E2EEnvironment {
  const port = resolveE2EPort(env.E2E_PORT);
  const browserChannel = resolveBrowserChannel(env.E2E_BROWSER_CHANNEL);
  return {
    port,
    baseUrl: `http://127.0.0.1:${port}`,
    browserChannel,
    headless: true,
    serverStartTimeoutMs: DEFAULT_SERVER_START_TIMEOUT_MS,
    actionTimeoutMs: DEFAULT_ACTION_TIMEOUT_MS,
    testTimeoutMs: DEFAULT_TEST_TIMEOUT_MS,
  };
}
