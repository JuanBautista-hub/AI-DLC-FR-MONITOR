import { relative, resolve, sep } from 'node:path';
import { terminalFiles } from '../services/terminal-files';
import { edits } from '../services/session-edits';
const { config } = require('../infra/config');
const { readBody, sameOrigin, send, sendFailure } = require('../lib/http');
import { publishEdits } from '../services/edit-observer';

export async function handleTerminalFile(req, res, route: string) {
  const notify = route === '/api/agent/edited';
  if (req.method !== 'POST' || (!notify && route !== '/api/agent/file')) return false;
  const root = config.projectRoot;
  const authorized = () =>
    notify
      ? edits.accepts(root, req.headers['x-edit-session'])
      : sameOrigin(req) && req.headers['x-viewer-token'] === config.token;
  if (!authorized()) {
    send(res, 403, { error: 'Acceso denegado.' });
    return true;
  }
  let body;
  try {
    body = JSON.parse(await readBody(req, notify ? 16384 : config.maxFile * 6 + 16384));
  } catch {
    send(res, 400, { error: 'Solicitud inválida.' });
    return true;
  }
  if (!authorized() || root !== config.projectRoot || (!notify && body?.project !== root)) {
    send(res, 403, { error: 'El proyecto cambió. Vuelve a abrir la terminal.' });
    return true;
  }
  try {
    const files = terminalFiles(root, config.maxFile);
    if (notify && typeof body?.path === 'string') {
      const path = relative(root, resolve(root, body.path)).split(sep).join('/');
      files.read(path);
      edits.record(path, files.modified(path));
      publishEdits();
      send(res, 200, { ok: true });
    } else if (notify) send(res, 400, { error: 'Ruta inválida.' });
    else if (body?.action === 'preview') {
      const { bytes, mime } = files.preview(body.path);
      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': bytes.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "sandbox; default-src 'none'",
      });
      res.end(bytes);
    } else if (body?.action === 'read') send(res, 200, files.read(body.path));
    else if (body.action === 'write') {
      const result = files.write(body.path, body.content, body.version, body.copy);
      send(res, 200, result);
    } else send(res, 400, { error: 'Acción inválida.' });
  } catch (e) {
    if (e.status) send(res, e.status, { error: e.message });
    else sendFailure(res, 500, e, 'No se pudo acceder al archivo.');
  }
  return true;
}
