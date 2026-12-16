'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { config } from '../infra/config';
import { readBody, sameOrigin, sendProblem } from '../lib/http';
import {
  launchWindowsTerminal,
  type TerminalHost,
  type TerminalMode,
  type TerminalResult,
} from '../services/windows-terminal';

const ENDPOINT = '/api/windows-terminal';
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

const failures = {
  platform: [
    409,
    'Windows Terminal no disponible',
    'Esta acción solo está disponible si el monitor se ejecuta en Windows.',
  ],
  directory: [
    400,
    'Carpeta no válida',
    'La ruta del proyecto activo no se puede pasar de forma segura a Windows Terminal.',
  ],
  missing: [
    404,
    'Windows Terminal no encontrado',
    'Instala Windows Terminal o habilita el alias wt.exe e inténtalo de nuevo.',
  ],
  launch: [
    500,
    'No se pudo iniciar Windows Terminal',
    'Windows Terminal no pudo iniciarse. Revisa la instalación e inténtalo de nuevo.',
  ],
} satisfies Record<Exclude<TerminalResult, 'accepted'>, [number, string, string]>;

function problem(res: ServerResponse, kind: string, status: number, title: string, detail: string) {
  sendProblem(res, status, { type: `/problems/windows-terminal-${kind}`, title, detail, instance: ENDPOINT });
  return true;
}

function parseMode(body: string): TerminalMode | undefined {
  const value: unknown = JSON.parse(body);
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 1 || !Object.hasOwn(value, 'mode')) return;
  if ('mode' in value && (value.mode === 'window' || value.mode === 'tab')) return value.mode;
}

export function createWindowsTerminalHandler(getHost?: () => TerminalHost) {
  return async (req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> => {
    if (url.pathname !== ENDPOINT || req.method !== 'POST') return false;
    const peer = req.socket?.remoteAddress;
    if (
      !peer ||
      !LOOPBACK.has(peer) ||
      !req.headers.origin ||
      !sameOrigin(req) ||
      req.headers['x-viewer-token'] !== config.token
    ) {
      return problem(
        res,
        'forbidden',
        403,
        'Acceso denegado',
        'El lanzamiento requiere el origen local del monitor y su token.',
      );
    }

    let mode: TerminalMode | undefined;
    try {
      if (!url.search) mode = parseMode(await readBody(req, 1024));
    } catch {
      mode = undefined;
    }
    if (!mode) return problem(res, 'request', 400, 'Solicitud no válida', 'Indica únicamente el modo window o tab.');

    const result = await launchWindowsTerminal(mode, config.projectRoot, getHost?.());
    if (result !== 'accepted') return problem(res, result, ...failures[result]);

    res.writeHead(204, { 'Cache-Control': 'no-store' });
    res.end();
    return true;
  };
}

export const handleWindowsTerminal = createWindowsTerminalHandler();
