'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';
import { isSpaceError, resolveSpace, spaceFromQuery } from '../services/spaces';

interface CodekbResult {
  ok: boolean;
  status?: number;
  detail?: string;
  file?: unknown;
}

export function createCodekbHandler(deps: {
  http: HttpPort;
  codekb: {
    listCodekb(space?: unknown): unknown;
    readCodekbFile(project: string, path: string, space?: unknown): CodekbResult;
  };
}) {
  const { send, sendProblem, PROBLEMS } = deps.http;

  function invalidSpace(res: ServerResponse, url: URL, error: unknown): void {
    const status = isSpaceError(error) ? error.status : 400;
    sendProblem(res, status, {
      type: status === 404 ? '/problems/not-found' : PROBLEMS.invalidRequest.type,
      title: status === 404 ? 'No encontrado' : PROBLEMS.invalidRequest.title,
      detail: error instanceof Error ? error.message : 'El espacio indicado no es válido.',
      instance: url.pathname,
    });
  }

  return async function handleCodekb(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    if (url.pathname === '/api/codekb' && req.method === 'GET') {
      let selected;
      try {
        selected = resolveSpace(spaceFromQuery(url));
      } catch (error) {
        invalidSpace(res, url, error);
        return true;
      }
      send(res, 200, deps.codekb.listCodekb(selected.space));
      return true;
    }
    if (url.pathname === '/api/codekb/file' && req.method === 'GET') {
      let selected;
      try {
        selected = resolveSpace(spaceFromQuery(url));
      } catch (error) {
        invalidSpace(res, url, error);
        return true;
      }
      const result = deps.codekb.readCodekbFile(
        url.searchParams.get('project') || '',
        url.searchParams.get('path') || '',
        selected.space,
      );
      if (!result.ok) {
        const status = result.status || 400;
        sendProblem(res, status, {
          type: status === 404 ? '/problems/not-found' : PROBLEMS.invalidRequest.type,
          title: status === 404 ? 'No encontrado' : PROBLEMS.invalidRequest.title,
          detail: result.detail || PROBLEMS.invalidRequest.detail,
        });
        return true;
      }
      send(res, 200, result.file);
      return true;
    }
    return false;
  };
}
