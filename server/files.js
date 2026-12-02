'use strict';
// Archivos: reglas de edición, guardado con copia de seguridad y entrega de binarios (raw).
const { config } = require('./config');
const { resolveSafe, statSafe, readBuffer, path, fs } = require('./lib/fs-utils');
const { send, hostAllowed, sameOrigin, readBody } = require('./lib/http');

function isEditable(full) {
  if (path.extname(full).toLowerCase() !== '.md') return false;
  if (config.protectedNames.has(path.basename(full).toLowerCase())) return false;
  return !path.relative(config.root, full).split(path.sep).some((s) => config.protectedDirs.has(s));
}

async function saveFile(req, res, url) {
  if (!sameOrigin(req) || req.headers['x-viewer-token'] !== config.token) return send(res, 403, { error: 'no autorizado' });
  const full = resolveSafe(url.searchParams.get('path') || '');
  if (!full || !isEditable(full)) return send(res, 403, { error: 'este archivo no es editable' });
  let body;
  try { body = JSON.parse(await readBody(req, config.maxFile + 4096)); } catch { return send(res, 400, { error: 'JSON inválido o muy grande' }); }
  if (typeof body.content !== 'string' || Buffer.byteLength(body.content) > config.maxFile) return send(res, 400, { error: 'contenido inválido' });
  const st = statSafe(full);
  if (!st) return send(res, 404, { error: 'el archivo no existe' });
  if (!st.isFile()) return send(res, 400, { error: 'no es un archivo' });
  if (body.baseMtime !== st.mtimeMs) return send(res, 409, { error: 'el archivo cambió en disco; recárgalo antes de guardar' });
  fs.mkdirSync(config.backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const rel = path.relative(config.root, full).split(path.sep).join('__');
  fs.copyFileSync(full, path.join(config.backupDir, `${stamp}__${rel}`));
  const tmp = full + '.viewer-tmp';
  fs.writeFileSync(tmp, body.content, 'utf8');
  fs.renameSync(tmp, full);
  return send(res, 200, { ok: true, mtimeMs: fs.statSync(full).mtimeMs });
}

// Sirve imágenes y HTML tal cual. El CSP `sandbox` sin allow-scripts impide ejecutar scripts.
function serveRaw(req, res, p) {
  if (!hostAllowed(req)) return send(res, 403, { error: 'host no permitido' });
  let rel;
  try { rel = decodeURIComponent(p.slice('/raw/'.length)); } catch { return send(res, 400, { error: 'ruta inválida' }); }
  const full = resolveSafe(rel);
  const type = full && config.rawTypes[path.extname(full).toLowerCase()];
  if (!type) return send(res, 400, { error: 'tipo no permitido' });
  const st = statSafe(full);
  if (!st) return send(res, 404, { error: 'no existe' });
  if (!st.isFile() || st.size > config.maxRaw) return send(res, 400, { error: 'no es archivo o es muy grande' });
  const buf = readBuffer(full);
  res.writeHead(200, {
    'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "sandbox; default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:",
  });
  res.end(buf);
}

module.exports = { isEditable, saveFile, serveRaw };
