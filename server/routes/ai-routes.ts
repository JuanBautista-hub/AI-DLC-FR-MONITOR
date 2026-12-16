'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';

export function createAiHandler(
  config: { token: string },
  http: HttpPort,
  ai: {
    publicConfig(): unknown;
    saveConfig(body: unknown): unknown;
    setProjectContext?(body: unknown): unknown;
    listModels(): Promise<unknown>;
    analyzeStream(body: unknown, options: { signal: AbortSignal; onEvent: (event: object) => void }): Promise<void>;
  },
) {
  const { send, sameOrigin, trustedLocal, readBody } = http;

  // El adaptador HTTP es el único que habla SSE: abre el canal al primer evento
  // (así una validación fallida aún puede responderse como error HTTP), serializa
  // los eventos de aplicación y cierra la respuesta.
  async function streamAnalysis(req: IncomingMessage, res: ServerResponse, body: unknown) {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on('close', onClose);
    const timeout = setTimeout(() => controller.abort(), 180000);
    let opened = false;
    const onEvent = (event: object) => {
      if (!opened) {
        opened = true;
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-store',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
      }
      try {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      } catch {
        /* cliente desconectado */
      }
    };
    try {
      await ai.analyzeStream(body, { signal: controller.signal, onEvent });
    } finally {
      clearTimeout(timeout);
      res.removeListener('close', onClose);
      if (res.headersSent) {
        try {
          res.end();
        } catch {
          /* el canal pudo cerrarse */
        }
      }
    }
  }

  return async function handleAi(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
    const readable = req.method === 'GET' && ['/api/ai/config', '/api/ai/models'].includes(path);
    const writable =
      req.method === 'POST' && ['/api/ai/config', '/api/ai/analyze', '/api/ai/project-context'].includes(path);
    if (!readable && !writable) return false;
    if (readable && !sameOrigin(req)) {
      send(res, 403, { error: 'origen no permitido' });
      return true;
    }
    if (writable && !(trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token))) {
      send(res, 403, { error: 'no autorizado' });
      return true;
    }
    let body;
    if (writable) {
      try {
        body = JSON.parse(await readBody(req, path === '/api/ai/analyze' ? 1024 * 1024 : 64 * 1024));
      } catch {
        send(res, 400, { error: path === '/api/ai/analyze' ? 'JSON inválido o demasiado grande' : 'JSON inválido' });
        return true;
      }
    }
    try {
      if (readable && path === '/api/ai/config') send(res, 200, { config: ai.publicConfig() });
      else if (readable) send(res, 200, await ai.listModels());
      else if (path === '/api/ai/config') send(res, 200, { ok: true, config: ai.saveConfig(body || {}) });
      else if (path === '/api/ai/project-context' && ai.setProjectContext)
        send(res, 200, { projectContext: ai.setProjectContext(body) });
      else if (path === '/api/ai/project-context') return false;
      else await streamAnalysis(req, res, body || {});
    } catch (error) {
      if (!res.headersSent) send(res, error.status || 500, { error: String(error.message || error) });
    }
    return true;
  };
}
