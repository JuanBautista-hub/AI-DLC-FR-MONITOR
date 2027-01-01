import { browserChannelLabel, type E2EBrowserChannel, type E2EEnvironment } from './environment';

export type E2EPrerequisiteStatus = 'ok' | 'missing-browser' | 'missing-server';

export interface E2EPrerequisiteCheck {
  readonly browserChannel: E2EBrowserChannel;
  readonly serverUrl: string;
  readonly browserAvailable: boolean;
  readonly serverReachable: boolean;
  readonly status: E2EPrerequisiteStatus;
  readonly message: string | null;
}

export interface PrerequisiteCheckInput {
  readonly environment: Pick<E2EEnvironment, 'browserChannel' | 'baseUrl' | 'port'>;
  readonly browserAvailable: boolean;
  readonly serverReachable: boolean;
  /** Causa breve y segura en español (sin trazas crudas ni JSON). */
  readonly serverCause?: string;
}

export function formatMissingBrowserMessage(channel: E2EBrowserChannel): string {
  const label = browserChannelLabel(channel);
  return `No se encontró ${label} en el sistema (canal ${channel}). Instala ${label} o cambia de navegador con E2E_BROWSER_CHANNEL=chrome|msedge y vuelve a ejecutar la suite; la suite no descarga navegadores.`;
}

export function formatMissingServerMessage(input: { url: string; port: number; cause: string }): string {
  const cause = input.cause.trim() || 'el servidor local no respondió';
  return `El servidor local del visor no está disponible en ${input.url} (puerto ${input.port}): ${cause}. Libera el puerto o cámbialo con E2E_PORT y vuelve a ejecutar la suite; si falla el build, revisa la salida de npm run build:server y npm run build:app.`;
}

export function buildPrerequisiteCheck(input: PrerequisiteCheckInput): E2EPrerequisiteCheck {
  const { environment, browserAvailable, serverReachable } = input;
  const base = {
    browserChannel: environment.browserChannel,
    serverUrl: environment.baseUrl,
    browserAvailable,
    serverReachable,
  };
  if (!serverReachable) {
    return {
      ...base,
      status: 'missing-server',
      message: formatMissingServerMessage({
        url: environment.baseUrl,
        port: environment.port,
        cause: input.serverCause ?? 'el servidor local no respondió',
      }),
    };
  }
  if (!browserAvailable) {
    return {
      ...base,
      status: 'missing-browser',
      message: formatMissingBrowserMessage(environment.browserChannel),
    };
  }
  return {
    ...base,
    status: 'ok',
    message: null,
  };
}

export function assertPrerequisites(check: E2EPrerequisiteCheck): void {
  if (check.status === 'ok') return;
  const error = new Error(check.message ?? `Preparación E2E fallida (${check.status}).`);
  error.name = check.status;
  throw error;
}
