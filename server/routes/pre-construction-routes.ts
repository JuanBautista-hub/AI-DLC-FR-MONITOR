'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolveSpace, spaceFromQuery } from '../services/spaces';

// Rutas HTTP JSON (contrato C1) y stream SSE nuevo (contrato C2) de los
// recordatorios opcionales de Pre-Construction. Las rutas HTTP exigen mismo
// origen + x-viewer-token. Los errores se responden
// como RFC 9457 (application/problem+json) con instancia de la petición.
const INTENT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const REMINDER_KEYS = ['database', 'uiMockups'];

interface ProblemShape {
  type: string;
  title: string;
  detail: string;
}

interface PreConstructionHttp {
  send(res: ServerResponse, code: number, body: unknown, type?: string): void;
  sendProblem(res: ServerResponse, status: number, problem: Record<string, unknown>): void;
  sameOrigin(req: IncomingMessage): boolean;
  readBody(req: IncomingMessage, limit: number): Promise<string>;
  PROBLEMS: Record<string, ProblemShape>;
}

function positiveNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function isValidIntentSlug(value: string): boolean {
  return typeof value === 'string' && INTENT_PATTERN.test(value);
}

function isSafeReminderKey(value: string): boolean {
  return REMINDER_KEYS.includes(value);
}

export function createPreConstructionHandler(deps: {
  config: { token: string };
  http: PreConstructionHttp;
  reminders: any;
  design?: any;
  activeIntent?: (space?: string) => string;
}) {
  const { config, reminders } = deps;
  const { send, sendProblem, sameOrigin, readBody, PROBLEMS } = deps.http;
  const connections = new Set<any>();
  const heartbeatMs = positiveNumber(process.env.AIDLC_PRE_CONSTRUCTION_HEARTBEAT_MS, 25000);
  const pollMs = positiveNumber(process.env.AIDLC_PRE_CONSTRUCTION_POLL_MS, 1500);
  let eventSeq = 0;
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  function activeIntentSlug(space: string): string {
    try {
      return typeof deps.activeIntent === 'function' ? String(deps.activeIntent(space) || '').trim() : '';
    } catch {
      return '';
    }
  }

  function spaceFor(url: URL, body?: any): string {
    const bodySpace = body && typeof body.space === 'string' ? body.space : undefined;
    return resolveSpace(spaceFromQuery(url) ?? bodySpace).space;
  }

  function sendProblemFor(res: ServerResponse, status: number, problem: ProblemShape, url: URL): void {
    sendProblem(res, status, { ...problem, instance: url.pathname });
  }

  function safeDetail(error: unknown, fallback: string): string {
    const message =
      error && typeof (error as { message?: unknown }).message === 'string'
        ? String((error as { message: string }).message).trim()
        : '';
    return message || fallback;
  }

  function handleRouteError(res: ServerResponse, url: URL, error: unknown): void {
    if (res.headersSent) {
      try {
        res.end();
      } catch {
        /* respuesta ya cerrada */
      }
      return;
    }
    const status =
      error && typeof (error as { status?: unknown }).status === 'number'
        ? Number((error as { status: number }).status)
        : 500;
    if (status === 400) {
      sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: safeDetail(error, 'Solicitud no válida.') }, url);
      return;
    }
    if (status === 403) {
      sendProblemFor(
        res,
        403,
        { type: '/problems/forbidden', title: 'Acceso denegado', detail: safeDetail(error, 'Acceso denegado.') },
        url,
      );
      return;
    }
    if (status === 404) {
      sendProblemFor(
        res,
        404,
        { type: '/problems/not-found', title: 'No encontrado', detail: safeDetail(error, 'Recurso no encontrado.') },
        url,
      );
      return;
    }
    if (status === 409) {
      sendProblemFor(
        res,
        409,
        {
          type: '/problems/conflict',
          title: 'Conflicto',
          detail: safeDetail(error, 'La operación no es válida en el estado actual.'),
        },
        url,
      );
      return;
    }
    console.error('[api] pre-construction:', String((error && (error as Error).message) || error));
    sendProblemFor(res, 500, PROBLEMS.internal, url);
  }

  function readIntentQuery(url: URL, required: boolean): { intent?: string; error?: string } {
    const raw = url.searchParams.get('intent');
    const intent = raw === null ? '' : raw.trim();
    if (!intent) {
      if (required) return { error: 'El parámetro intent es obligatorio.' };
      return { intent: '' };
    }
    if (!isValidIntentSlug(intent)) return { error: 'El intent indicado no es válido.' };
    return { intent };
  }

  function readIntentBody(body: any): { intent?: string; error?: string } {
    const intent = body && typeof body.intent === 'string' ? body.intent.trim() : '';
    if (!intent) return { error: 'El campo intent es obligatorio.' };
    if (!isValidIntentSlug(intent)) return { error: 'El intent indicado no es válido.' };
    return { intent };
  }

  async function readJsonBody(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
  ): Promise<{ ok: true; body: any } | { ok: false }> {
    let raw: string;
    try {
      raw = await readBody(req, 64 * 1024);
    } catch {
      sendProblemFor(
        res,
        400,
        { ...PROBLEMS.invalidRequest, detail: 'El cuerpo de la solicitud es demasiado grande.' },
        url,
      );
      return { ok: false };
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: 'El cuerpo debe ser un objeto JSON.' }, url);
        return { ok: false };
      }
      return { ok: true, body: parsed };
    } catch {
      sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: 'JSON inválido.' }, url);
      return { ok: false };
    }
  }

  function authorizeHttp(req: IncomingMessage): { ok: boolean; problem?: ProblemShape } {
    if (!sameOrigin(req)) return { ok: false, problem: PROBLEMS.origin };
    if (req.headers['x-viewer-token'] !== config.token) {
      return {
        ok: false,
        problem: {
          type: '/problems/forbidden',
          title: 'Acceso denegado',
          detail: 'Falta el token de sesión del visor o no es válido.',
        },
      };
    }
    return { ok: true };
  }

  function writeSseEvent(connection: any, payload: Record<string, unknown>): void {
    if (connection.closed) return;
    eventSeq += 1;
    const id = `${Date.now()}-${eventSeq}`;
    try {
      connection.res.write(`id: ${id}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch {
      closeConnection(connection);
    }
  }

  function closeConnection(connection: any): void {
    if (connection.closed) return;
    connection.closed = true;
    if (connection.heartbeat) {
      clearInterval(connection.heartbeat);
      connection.heartbeat = null;
    }
    connections.delete(connection);
    if (connections.size === 0 && pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function ensurePolling(): void {
    if (pollTimer || connections.size === 0) return;
    pollTimer = setInterval(() => {
      const scopes = new Map<string, { intent: string; space: string }>();
      for (const connection of connections) {
        scopes.set(`${connection.space}|${connection.intent}`, {
          intent: connection.intent,
          space: connection.space,
        });
      }
      for (const { intent, space } of scopes.values()) {
        try {
          reminders.checkArtifacts(intent, space);
        } catch {
          /* la siguiente lectura reintenta; nunca bloquea el stream */
        }
      }
    }, pollMs);
    if (typeof pollTimer.unref === 'function') pollTimer.unref();
  }

  function handleServiceChange(change: {
    reminders?: boolean;
    artifacts?: boolean;
    intent?: string;
    space?: string;
  }): void {
    if (!change || connections.size === 0) return;
    for (const connection of [...connections]) {
      if (change.space && connection.space !== change.space) continue;
      if (change.intent && connection.intent !== change.intent) continue;
      if (change.reminders) {
        try {
          const state = reminders.getState(connection.intent, connection.space);
          if (state) writeSseEvent(connection, { event: 'reminders', ...state });
        } catch {
          /* un fallo de lectura no cierra el stream */
        }
      }
      if (change.artifacts) {
        try {
          const artifacts = reminders.getArtifacts(connection.intent, connection.space);
          if (artifacts) writeSseEvent(connection, { event: 'artifacts', artifacts });
        } catch {
          /* un fallo de lectura no cierra el stream */
        }
      }
    }
  }

  if (typeof reminders.subscribe === 'function') {
    reminders.subscribe(handleServiceChange);
  }

  function openEventStream(req: IncomingMessage, res: ServerResponse, url: URL, intent: string, space: string): void {
    let state;
    let artifacts;
    try {
      state = reminders.getState(intent, space);
      artifacts = reminders.getArtifacts(intent, space);
    } catch (error) {
      handleRouteError(res, url, error);
      return;
    }
    if (!state || !artifacts) {
      sendProblemFor(
        res,
        404,
        { type: '/problems/not-found', title: 'No encontrado', detail: 'El intent indicado no existe.' },
        url,
      );
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
    });
    res.write('retry: 3000\n\n');
    const connection: any = { res, intent, space, heartbeat: null, closed: false };
    connections.add(connection);
    writeSseEvent(connection, { event: 'reminders', ...state });
    writeSseEvent(connection, { event: 'artifacts', artifacts });
    connection.heartbeat = setInterval(() => {
      if (connection.closed) return;
      try {
        res.write(': ping\n\n');
      } catch {
        closeConnection(connection);
      }
    }, heartbeatMs);
    if (typeof connection.heartbeat.unref === 'function') connection.heartbeat.unref();
    res.on('close', () => closeConnection(connection));
    req.on('close', () => closeConnection(connection));
    ensurePolling();
  }

  return async function handlePreConstruction(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    const p = url.pathname;
    if (p !== '/api/pre-construction' && !p.startsWith('/api/pre-construction/')) return false;
    const method = req.method || 'GET';

    // C2: el stream SSE comparte la autorización de origen y sesión de C1.
    if (p === '/api/pre-construction/events' && method === 'GET') {
      const auth = authorizeHttp(req);
      if (!auth.ok) {
        sendProblemFor(res, 403, auth.problem || PROBLEMS.origin, url);
        return true;
      }
      const query = readIntentQuery(url, true);
      if (query.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: query.error }, url);
        return true;
      }
      let space: string;
      try {
        space = spaceFor(url);
      } catch (error) {
        handleRouteError(res, url, error);
        return true;
      }
      openEventStream(req, res, url, query.intent as string, space);
      return true;
    }

    const disableMatch = p.match(/^\/api\/pre-construction\/reminders\/([^/]+)\/disable$/);
    const approveMatch = p.match(/^\/api\/pre-construction\/reminders\/([^/]+)\/approve$/);
    const knownC1 =
      (method === 'GET' && p === '/api/pre-construction/reminders') ||
      (method === 'PUT' && p === '/api/pre-construction/reminders') ||
      (method === 'POST' && p === '/api/pre-construction/reminders/continue') ||
      (method === 'POST' && Boolean(disableMatch)) ||
      (method === 'POST' && Boolean(approveMatch)) ||
      (method === 'GET' && p === '/api/pre-construction/artifacts');
    if (!knownC1) return false;

    const auth = authorizeHttp(req);
    if (!auth.ok) {
      sendProblemFor(res, 403, auth.problem || PROBLEMS.origin, url);
      return true;
    }

    if (method === 'GET' && p === '/api/pre-construction/reminders') {
      const query = readIntentQuery(url, true);
      if (query.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: query.error }, url);
        return true;
      }
      try {
        const state = reminders.getState(query.intent, spaceFor(url));
        if (!state) {
          sendProblemFor(
            res,
            404,
            { type: '/problems/not-found', title: 'No encontrado', detail: 'El intent indicado no existe.' },
            url,
          );
          return true;
        }
        send(res, 200, state);
      } catch (error) {
        handleRouteError(res, url, error);
      }
      return true;
    }

    if (method === 'PUT' && p === '/api/pre-construction/reminders') {
      const query = readIntentQuery(url, false);
      if (query.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: query.error }, url);
        return true;
      }
      const parsed = await readJsonBody(req, res, url);
      if (!parsed.ok) return true;
      try {
        const space = spaceFor(url, parsed.body);
        const selected = (query.intent || activeIntentSlug(space) || '').trim();
        const state = reminders.updateConfiguration(parsed.body, selected, space);
        send(res, 200, state);
      } catch (error) {
        handleRouteError(res, url, error);
      }
      return true;
    }

    if (method === 'POST' && p === '/api/pre-construction/reminders/continue') {
      const parsed = await readJsonBody(req, res, url);
      if (!parsed.ok) return true;
      const intentBody = readIntentBody(parsed.body);
      if (intentBody.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: intentBody.error }, url);
        return true;
      }
      try {
        const state = reminders.continueToConstruction(intentBody.intent, spaceFor(url, parsed.body));
        if (!state) {
          sendProblemFor(
            res,
            404,
            { type: '/problems/not-found', title: 'No encontrado', detail: 'El intent indicado no existe.' },
            url,
          );
          return true;
        }
        send(res, 200, state);
      } catch (error) {
        handleRouteError(res, url, error);
      }
      return true;
    }

    if (method === 'POST' && disableMatch) {
      let reminderKey = disableMatch[1];
      try {
        reminderKey = decodeURIComponent(reminderKey);
      } catch {
        /* se valida abajo */
      }
      if (!isSafeReminderKey(reminderKey)) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: 'El recordatorio indicado no es válido.' }, url);
        return true;
      }
      const query = readIntentQuery(url, false);
      if (query.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: query.error }, url);
        return true;
      }
      try {
        const space = spaceFor(url);
        const selected = (query.intent || activeIntentSlug(space) || '').trim();
        const state = reminders.disableReminder(reminderKey, selected, space);
        if (!state) {
          sendProblemFor(
            res,
            404,
            { type: '/problems/not-found', title: 'No encontrado', detail: 'El recordatorio indicado no existe.' },
            url,
          );
          return true;
        }
        send(res, 200, state);
      } catch (error) {
        handleRouteError(res, url, error);
      }
      return true;
    }

    if (method === 'POST' && approveMatch) {
      let reminderKey = approveMatch[1];
      try {
        reminderKey = decodeURIComponent(reminderKey);
      } catch {
        /* se valida abajo */
      }
      if (!isSafeReminderKey(reminderKey)) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: 'El recordatorio indicado no es válido.' }, url);
        return true;
      }
      const parsed = await readJsonBody(req, res, url);
      if (!parsed.ok) return true;
      const intentBody = readIntentBody(parsed.body);
      if (intentBody.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: intentBody.error }, url);
        return true;
      }
      try {
        const state = reminders.approveReminder(reminderKey, intentBody.intent, spaceFor(url, parsed.body));
        if (!state) {
          sendProblemFor(
            res,
            404,
            {
              type: '/problems/not-found',
              title: 'No encontrado',
              detail: 'El intent o el recordatorio indicado no existe.',
            },
            url,
          );
          return true;
        }
        send(res, 200, state);
      } catch (error) {
        handleRouteError(res, url, error);
      }
      return true;
    }

    if (method === 'GET' && p === '/api/pre-construction/artifacts') {
      const query = readIntentQuery(url, true);
      if (query.error) {
        sendProblemFor(res, 400, { ...PROBLEMS.invalidRequest, detail: query.error }, url);
        return true;
      }
      try {
        const artifacts = reminders.getArtifacts(query.intent, spaceFor(url));
        if (!artifacts) {
          sendProblemFor(
            res,
            404,
            { type: '/problems/not-found', title: 'No encontrado', detail: 'El intent indicado no existe.' },
            url,
          );
          return true;
        }
        send(res, 200, artifacts);
      } catch (error) {
        handleRouteError(res, url, error);
      }
      return true;
    }

    return false;
  };
}
