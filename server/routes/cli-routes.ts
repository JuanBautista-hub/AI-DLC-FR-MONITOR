'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';
import { buildLaunchCommand, listRunners, type LaunchResult, type RunnerOption } from '../services/command-catalog';

interface TerminalPort {
  info(): { running?: boolean; available?: boolean; [key: string]: unknown };
  write(data: unknown): unknown;
}

interface CatalogPort {
  list(): RunnerOption[];
  build(runnerId: unknown, description: unknown): LaunchResult;
}

const ACTIONS = new Set(['preview', 'copy', 'send']);
const BODY_LIMIT = 16 * 1024;

function problem(
  sendProblem: HttpPort['sendProblem'],
  res: ServerResponse,
  status: number,
  type: string,
  title: string,
  detail: string,
  instance: string,
): void {
  sendProblem(res, status, { type, title, detail, instance });
}

export function createCliHandler(deps: {
  config: { token: string };
  http: Pick<HttpPort, 'send' | 'sendProblem' | 'sameOrigin' | 'readBody' | 'PROBLEMS'>;
  agent: TerminalPort;
  catalog?: CatalogPort;
}) {
  const { config, http, agent } = deps;
  const { send, sendProblem, sameOrigin, readBody, PROBLEMS } = http;
  const catalog = deps.catalog ?? { list: listRunners, build: buildLaunchCommand };

  function canWrite(req: IncomingMessage): boolean {
    return sameOrigin(req) && req.headers['x-viewer-token'] === config.token;
  }

  return async function handleCli(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
    if (path === '/api/cli/runners') {
      if (req.method !== 'GET') {
        problem(
          sendProblem,
          res,
          400,
          PROBLEMS.invalidRequest.type,
          PROBLEMS.invalidRequest.title,
          'Método no permitido.',
          path,
        );
        return true;
      }
      if (!sameOrigin(req)) {
        sendProblem(res, 403, { ...PROBLEMS.origin, instance: path });
        return true;
      }
      send(res, 200, { runners: catalog.list() });
      return true;
    }

    if (path !== '/api/cli/launch') return false;
    if (req.method !== 'POST') {
      problem(
        sendProblem,
        res,
        400,
        PROBLEMS.invalidRequest.type,
        PROBLEMS.invalidRequest.title,
        'Método no permitido.',
        path,
      );
      return true;
    }
    if (!canWrite(req)) {
      problem(
        sendProblem,
        res,
        403,
        '/problems/forbidden',
        'Acceso denegado',
        'El envío de comandos requiere el origen local del visor y su token.',
        path,
      );
      return true;
    }

    let body: unknown;
    try {
      body = JSON.parse(await readBody(req, BODY_LIMIT));
    } catch {
      problem(
        sendProblem,
        res,
        400,
        PROBLEMS.invalidRequest.type,
        PROBLEMS.invalidRequest.title,
        'JSON inválido.',
        path,
      );
      return true;
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      problem(
        sendProblem,
        res,
        400,
        PROBLEMS.invalidRequest.type,
        PROBLEMS.invalidRequest.title,
        'El cuerpo debe ser un objeto JSON.',
        path,
      );
      return true;
    }

    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((key) => !['runnerId', 'description', 'action'].includes(key))) {
      problem(
        sendProblem,
        res,
        400,
        PROBLEMS.invalidRequest.type,
        PROBLEMS.invalidRequest.title,
        'El cuerpo contiene campos no permitidos.',
        path,
      );
      return true;
    }
    const action = input.action === undefined ? 'preview' : input.action;
    if (typeof action !== 'string' || !ACTIONS.has(action)) {
      problem(
        sendProblem,
        res,
        400,
        PROBLEMS.invalidRequest.type,
        PROBLEMS.invalidRequest.title,
        'La acción debe ser preview, copy o send.',
        path,
      );
      return true;
    }

    let result: LaunchResult;
    try {
      result = catalog.build(input.runnerId, input.description);
    } catch (error) {
      const failure = error as { status?: number; message?: string };
      const status = typeof failure.status === 'number' ? failure.status : 400;
      problem(
        sendProblem,
        res,
        status,
        status === 404 ? '/problems/not-found' : '/problems/invalid-request',
        status === 404 ? 'No encontrado' : 'Solicitud no válida',
        failure.message || 'El comando indicado no es válido.',
        path,
      );
      return true;
    }

    if (action === 'send') {
      const info = agent.info();
      if (!info || !info.running) {
        problem(
          sendProblem,
          res,
          409,
          '/problems/terminal-not-running',
          'Terminal del agente detenida',
          'Inicia la terminal del agente en la vista Terminal antes de enviar el comando.',
          path,
        );
        return true;
      }
      try {
        agent.write(`${result.command}\r`);
      } catch (error) {
        const failure = error as { status?: number; message?: string };
        const status = typeof failure.status === 'number' ? failure.status : 500;
        problem(
          sendProblem,
          res,
          status,
          status === 409 ? '/problems/terminal-not-running' : '/problems/internal-error',
          status === 409 ? 'Terminal del agente detenida' : 'No se pudo enviar el comando',
          status === 409
            ? failure.message || 'No hay una sesión de terminal activa.'
            : 'No se pudo escribir en la terminal del agente.',
          path,
        );
        return true;
      }
      send(res, 200, { ok: true, command: result.command, runner: result.runner, sent: true });
      return true;
    }

    send(res, 200, { ok: true, command: result.command, runner: result.runner, sent: false });
    return true;
  };
}
