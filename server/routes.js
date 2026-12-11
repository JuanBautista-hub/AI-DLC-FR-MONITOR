'use strict';
// Enrutador HTTP: define endpoints y delega en los módulos de dominio.
const { config } = require('./config');
const { fs, path, isDir, listDir, resolveSafe, statSafe, readBuffer } = require('./lib/fs-utils');
const { send, sendProblem, sendFailure, sameOrigin, trustedLocal, readBody, PROBLEMS } = require('./lib/http');
const aidlc = require('./aidlc');
const project = require('./project');
const files = require('./files');
const store = require('./store');
const mcp = require('./mcp');
const approvals = require('./approvals');
const approvalHistory = require('./approval-history');
const activity = require('./activity');
const ai = require('./ai');
const agent = require('./agent');

const STATIC_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};
const VENDOR_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.svg': 'image/svg+xml',
};

function sendStatus(res, err) {
  return send(res, err.status || 500, { error: String(err.message || err) });
}

// Entero no negativo de un parámetro de consulta; si no es válido, usa el valor
// por defecto (frontera del sistema: no se acepta un `limit`/`offset` arbitrario).
function readCount(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

// Escritura permitida: navegador de la UI (con token) o proceso local (plugin, sin Origin).
function canWrite(req) {
  return trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token);
}

function servePublic(res, name) {
  const full = path.resolve(config.publicDir, name);
  if (!full.startsWith(config.publicDir + path.sep)) return send(res, 404, { error: 'no encontrado' });
  const type = STATIC_TYPES[path.extname(full).toLowerCase()];
  if (!type) return send(res, 404, { error: 'no encontrado' });
  const st = statSafe(full);
  if (!st || !st.isFile()) return send(res, 404, { error: 'no encontrado' });
  return send(res, 200, readBuffer(full), type);
}

// Sirve el build Angular (walking skeleton U1) bajo /app/ con fallback SPA.
const APP_BUILD_DIR = path.join(config.appDir, 'dist', 'app', 'browser');

function serveAngularApp(res, pathname) {
  const rel = pathname.replace(/^\/app\/?/, '') || 'index.html';
  const full = path.resolve(APP_BUILD_DIR, rel);
  if (full !== APP_BUILD_DIR && !full.startsWith(APP_BUILD_DIR + path.sep)) {
    return send(res, 404, { error: 'no encontrado' });
  }
  const st = rel === 'index.html' ? null : statSafe(full);
  if (st && st.isFile()) {
    const type = STATIC_TYPES[path.extname(full).toLowerCase()];
    if (type) return send(res, 200, readBuffer(full), type);
  }
  const index = path.join(APP_BUILD_DIR, 'index.html');
  if (!statSafe(index)) {
    return send(res, 503, { error: 'La app Angular no está compilada. Ejecuta: npm run build:app' });
  }
  return send(res, 200, fs.readFileSync(index), 'text/html; charset=utf-8');
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    // ---- Assets estáticos ----
    if (p === '/vendor/mermaid.js') {
      const f = path.join(config.nodeModulesDir, 'mermaid', 'dist', 'mermaid.min.js');
      return fs.existsSync(f)
        ? send(res, 200, fs.readFileSync(f), 'text/javascript; charset=utf-8')
        : send(res, 404, { error: 'mermaid no instalado (npm install)' });
    }
    if (p.startsWith('/vendor/xterm/')) {
      const files = {
        '/vendor/xterm/xterm.js': {
          f: path.join(config.nodeModulesDir, '@xterm', 'xterm', 'lib', 'xterm.js'),
          t: 'text/javascript; charset=utf-8',
        },
        '/vendor/xterm/xterm.css': {
          f: path.join(config.nodeModulesDir, '@xterm', 'xterm', 'css', 'xterm.css'),
          t: 'text/css; charset=utf-8',
        },
        '/vendor/xterm/addon-fit.js': {
          f: path.join(config.nodeModulesDir, '@xterm', 'addon-fit', 'lib', 'addon-fit.js'),
          t: 'text/javascript; charset=utf-8',
        },
      };
      const item = files[p];
      if (!item) return send(res, 404, { error: 'no encontrado' });
      try {
        return send(res, 200, fs.readFileSync(item.f), item.t);
      } catch {
        return send(res, 404, { error: 'xterm no instalado (npm install)' });
      }
    }
    if (p.startsWith('/vendor/fontawesome/')) {
      const base = path.join(config.nodeModulesDir, '@fortawesome', 'fontawesome-free');
      const full = path.resolve(base, p.slice('/vendor/fontawesome/'.length));
      if (!full.startsWith(base + path.sep)) return send(res, 404, { error: 'no encontrado' });
      const type = VENDOR_TYPES[path.extname(full).toLowerCase()];
      const st = statSafe(full);
      if (!type || !st || !st.isFile()) return send(res, 404, { error: 'no encontrado' });
      return send(res, 200, readBuffer(full), type);
    }
    if (p === '/' || p === '/index.html') {
      res.writeHead(302, { Location: '/app/intents', 'Cache-Control': 'no-store' });
      return res.end();
    }
    if (p === '/legacy') {
      return send(res, 200, fs.readFileSync(path.join(config.publicDir, 'index.html')), 'text/html; charset=utf-8');
    }
    if (p === '/view' || p === '/viewer.html') {
      return send(res, 200, fs.readFileSync(path.join(config.publicDir, 'viewer.html')), 'text/html; charset=utf-8');
    }
    // App Angular (U1): build estático servido bajo /app/.
    if (p === '/app' || p.startsWith('/app/')) return serveAngularApp(res, p);
    // Ruta de la vista de Intents: redirige al build Angular.
    if (p === '/intents' || p.startsWith('/intents/')) {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      res.writeHead(302, { Location: '/app' + p });
      return res.end();
    }
    if (/^\/[\w.-]+\.(css|js|mjs|map|svg|png|ico|webp|woff2?|json)$/.test(p)) {
      return servePublic(res, p.slice(1));
    }

    // ---- Archivos raw ----
    if (p.startsWith('/raw/')) return files.serveRaw(req, res, p);

    // ---- MCP (Streamable HTTP) ----
    if (p === '/mcp') return mcp.handle(req, res);

    // ---- Aprobaciones, avisos y eventos (SSE) ----
    if (p === '/api/events' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      return store.subscribe(res);
    }
    if (p === '/api/notifications' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      return send(res, 200, { notifications: store.recentNotifications(50) });
    }
    // Feed de actividad del audit (contrato C1): lista plana de ActivityEventView.
    if (p === '/api/activity' && req.method === 'GET') {
      if (!sameOrigin(req)) return sendProblem(res, 403, PROBLEMS.origin);
      try {
        return send(res, 200, activity.listActivity());
      } catch (e) {
        console.error('[api] no se pudo leer la actividad:', String((e && e.message) || e));
        return sendProblem(res, 500, PROBLEMS.internal);
      }
    }
    if (p === '/api/notify' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 32 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      if (typeof body.message !== 'string' || !body.message.trim())
        return send(res, 400, { error: 'mensaje requerido' });
      return send(res, 200, { ok: true, notification: store.addNotification(body) });
    }
    if (p === '/api/approvals' && req.method === 'GET') {
      if (!sameOrigin(req)) return sendProblem(res, 403, PROBLEMS.origin);
      try {
        approvals.sync();
      } catch {
        /* ignore */
      }
      try {
        return send(res, 200, { approvals: store.listApprovals(url.searchParams.get('status') || undefined) });
      } catch (e) {
        // Error RFC 9457: el detalle interno se queda en el log del servidor.
        return sendFailure(res, 500, e, 'no se pudieron listar las aprobaciones');
      }
    }
    if (p === '/api/aidlc-approvals' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      return send(res, 200, { approvals: approvals.listPending() });
    }
    if (p === '/api/approvals' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 32 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      if (typeof body.title !== 'string' || !body.title.trim()) return send(res, 400, { error: 'title requerido' });
      return send(res, 200, { ok: true, approval: store.requestApproval(body) });
    }
    // Historial de decisiones: solo lectura, con paginación por `limit`/`offset`.
    // La fuente es el audit del motor (fuente durable), no el store en memoria:
    // `syncExternal` borra del store las aprobaciones ya resueltas.
    if (p === '/api/approvals/history' && req.method === 'GET') {
      if (!sameOrigin(req)) return sendProblem(res, 403, PROBLEMS.origin);
      const limit = Math.min(
        readCount(url.searchParams.get('limit'), config.approvalHistoryLimit),
        config.approvalHistoryMaxLimit,
      );
      const offset = readCount(url.searchParams.get('offset'), 0);
      try {
        return send(res, 200, approvalHistory.listApprovalHistory(limit, offset));
      } catch (e) {
        // Error RFC 9457: el detalle interno se queda en el log del servidor.
        return sendFailure(res, 500, e, 'no se pudo leer el historial de aprobaciones');
      }
    }
    const approvalMatch = p.match(/^\/api\/approvals\/([^/]+)$/);
    if (approvalMatch && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 16 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      if (body.decision !== 'approved' && body.decision !== 'rejected')
        return send(res, 400, { error: 'decisión inválida' });
      let id;
      try {
        id = decodeURIComponent(approvalMatch[1]);
      } catch {
        id = approvalMatch[1];
      }
      const approval = store.resolveApproval(id, body.decision, body.comment, body.by || 'human');
      return approval ? send(res, 200, { ok: true, approval }) : send(res, 404, { error: 'aprobación no encontrada' });
    }

    // ---- Módulo de IA ----
    if (p === '/api/ai/config' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      return send(res, 200, { config: ai.publicConfig() });
    }
    if (p === '/api/ai/config' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 64 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      try {
        return send(res, 200, { ok: true, config: ai.saveConfig(body || {}) });
      } catch (e) {
        return sendStatus(res, e);
      }
    }
    if (p === '/api/ai/models' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      try {
        return send(res, 200, await ai.listModels());
      } catch (e) {
        return sendStatus(res, e);
      }
    }
    if (p === '/api/ai/analyze' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 1024 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido o demasiado grande' });
      }
      try {
        await ai.analyze(req, res, body || {});
      } catch (e) {
        if (!res.headersSent) sendStatus(res, e);
      }
      return;
    }

    // ---- Terminal de agente (PTY) ----
    if (p === '/api/agent' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      return send(res, 200, { info: agent.info(), buffer: agent.getBuffer(), files: agent.getFiles() });
    }
    if (p === '/api/agent/files' && req.method === 'GET') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      return send(res, 200, { files: agent.getFiles() });
    }
    if (p === '/api/agent/start' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 64 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      try {
        return send(res, 200, { ok: true, info: agent.start(body || {}) });
      } catch (e) {
        return sendStatus(res, e);
      }
    }
    if (p === '/api/agent/input' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 256 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      try {
        agent.write(body && body.data);
        return send(res, 200, { ok: true });
      } catch (e) {
        return sendStatus(res, e);
      }
    }
    if (p === '/api/agent/resize' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 4 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      return send(res, 200, { info: agent.resize(body && body.cols, body && body.rows) });
    }
    if (p === '/api/agent/stop' && req.method === 'POST') {
      if (!canWrite(req)) return send(res, 403, { error: 'no autorizado' });
      return send(res, 200, { ok: true, info: agent.stop() });
    }

    // ---- API AI-DLC ----
    if (p === '/api/overview') {
      const { space } = aidlc.spaceDir();
      return send(res, 200, {
        root: config.root,
        project: config.projectRoot,
        space,
        exists: isDir(config.root),
        intents: aidlc.listIntents(),
        token: sameOrigin(req) ? config.token : null,
      });
    }
    if (p === '/api/intent') {
      const d = aidlc.intentDetail(url.searchParams.get('name'));
      return d ? send(res, 200, d) : send(res, 404, { error: 'intent no encontrado' });
    }
    if (p === '/api/stage') {
      const list = aidlc.stageFiles(
        url.searchParams.get('intent'),
        url.searchParams.get('phase'),
        url.searchParams.get('stage'),
      );
      return list ? send(res, 200, { files: list }) : send(res, 404, { error: 'etapa no encontrada' });
    }
    if (p === '/api/ls') {
      const full = resolveSafe(url.searchParams.get('path') || '');
      if (!full || !isDir(full)) return send(res, 404, { error: 'ruta inválida' });
      const items = listDir(full)
        .filter((e) => !e.name.startsWith('.'))
        .map((e) => ({ name: e.name, dir: e.isDirectory() }))
        .sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name));
      return send(res, 200, { items });
    }
    if (p === '/api/file' && req.method === 'GET') {
      const full = resolveSafe(url.searchParams.get('path') || '');
      if (!full || !config.textExt.has(path.extname(full).toLowerCase())) {
        return sendProblem(res, 400, {
          ...PROBLEMS.invalidRequest,
          detail: 'El archivo solicitado no está permitido.',
        });
      }
      const st = statSafe(full);
      if (!st || !st.isFile() || st.size > config.maxFile) {
        return sendProblem(res, 400, {
          ...PROBLEMS.invalidRequest,
          detail: 'El archivo solicitado no existe o excede el tamaño máximo.',
        });
      }
      return send(res, 200, {
        content: fs.readFileSync(full, 'utf8'),
        mtimeMs: st.mtimeMs,
        editable: files.isEditable(full),
      });
    }
    if (p === '/api/file' && req.method === 'PUT') return files.saveFile(req, res, url);

    // ---- Proyecto ----
    if (p === '/api/project') return send(res, 200, project.getProjectInfo());
    if (p === '/api/fs') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'origen no permitido' });
      try {
        return send(res, 200, project.browseData(url.searchParams.get('path') || ''));
      } catch (e) {
        return sendStatus(res, e);
      }
    }
    if (p === '/api/root' && req.method === 'POST') {
      if (!sameOrigin(req) || req.headers['x-viewer-token'] !== config.token)
        return send(res, 403, { error: 'no autorizado' });
      let body;
      try {
        body = JSON.parse(await readBody(req, 64 * 1024));
      } catch {
        return send(res, 400, { error: 'JSON inválido' });
      }
      try {
        return send(res, 200, project.applyProjectRoot(body && body.path));
      } catch (e) {
        return sendStatus(res, e);
      }
    }

    send(res, 404, { error: 'no encontrado' });
  } catch (e) {
    // El `catch` final no filtra el mensaje interno de la excepción: responde
    // con un problema RFC 9457 genérico y deja el detalle en el log.
    return sendFailure(res, 500, e, 'error no controlado');
  }
}

module.exports = { handle };
