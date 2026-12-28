'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';

function requestedProject(url: URL): string | undefined {
  const value = url.searchParams.get('project');
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1024) return undefined;
  return trimmed;
}

export function createLiveHandler(deps: {
  config: { token: string };
  http: HttpPort;
  live: {
    snapshot(project?: string): unknown;
    subscribe(res: ServerResponse, project?: string): void;
    ingest(input: unknown): number;
    clear(project?: string): void;
    startDemo(): boolean;
  };
  liveFs?: { ensureStarted(): void };
}) {
  const { config, http, live, liveFs } = deps;
  const { send, sameOrigin, trustedLocal, readBody } = http;

  function canWrite(req: IncomingMessage): boolean {
    return trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token);
  }

  return async function handleLive(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    const path = url.pathname;
    const project = requestedProject(url);
    const reads = ['/api/live', '/api/live/stream'];
    const writes = ['/api/live/ingest', '/api/live/clear', '/api/live/demo'];
    if (req.method === 'GET' && reads.includes(path)) {
      if (!sameOrigin(req)) {
        send(res, 403, { error: 'origen no permitido' });
        return true;
      }
      try {
        liveFs?.ensureStarted();
      } catch {
        /* la vigilancia de disco es opcional */
      }
      if (path === '/api/live/stream') live.subscribe(res, project);
      else send(res, 200, live.snapshot(project));
      return true;
    }
    if (req.method !== 'POST' || !writes.includes(path)) return false;
    if (!canWrite(req)) {
      send(res, 403, { error: 'no autorizado' });
      return true;
    }
    if (path === '/api/live/ingest') {
      let body;
      try {
        body = JSON.parse(await readBody(req, 4 * 1024 * 1024));
      } catch {
        send(res, 400, { error: 'JSON inválido' });
        return true;
      }
      send(res, 200, { ok: true, accepted: live.ingest(body) });
      return true;
    }
    if (path === '/api/live/clear') {
      live.clear(project);
      send(res, 200, { ok: true });
      return true;
    }
    send(res, 200, { ok: true, demo: live.startDemo() });
    return true;
  };
}
