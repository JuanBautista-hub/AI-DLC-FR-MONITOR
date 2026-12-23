'use strict';

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';

export function createSpacesHandler(deps: { http: HttpPort; spaces: { listSpaces(): unknown } }) {
  const { send, sendProblem, PROBLEMS } = deps.http;
  return async function handleSpaces(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    if (url.pathname !== '/api/spaces') return false;
    if (req.method !== 'GET') {
      sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'Método no permitido.', instance: url.pathname });
      return true;
    }
    send(res, 200, deps.spaces.listSpaces());
    return true;
  };
}
