'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.handle = handle;
// Enrutador HTTP: define endpoints y delega en los módulos de dominio.
const { config } = require('../infra/config');
const { fs, path, statSafe, readBuffer } = require('../lib/fs-utils');
const { send, sendFailure, sameOrigin } = require('../lib/http');
const route_adapters_1 = require("./route-adapters");
const artifact_history_routes_1 = require("./artifact-history-routes");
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
function servePublic(res, name) {
    const full = path.resolve(config.publicDir, name);
    if (!full.startsWith(config.publicDir + path.sep))
        return send(res, 404, { error: 'no encontrado' });
    const type = STATIC_TYPES[path.extname(full).toLowerCase()];
    if (!type)
        return send(res, 404, { error: 'no encontrado' });
    const st = statSafe(full);
    if (!st || !st.isFile())
        return send(res, 404, { error: 'no encontrado' });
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
        if (type)
            return send(res, 200, readBuffer(full), type);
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
            if (!item)
                return send(res, 404, { error: 'no encontrado' });
            try {
                return send(res, 200, fs.readFileSync(item.f), item.t);
            }
            catch {
                return send(res, 404, { error: 'xterm no instalado (npm install)' });
            }
        }
        if (p.startsWith('/vendor/fontawesome/')) {
            const base = path.join(config.nodeModulesDir, '@fortawesome', 'fontawesome-free');
            const full = path.resolve(base, p.slice('/vendor/fontawesome/'.length));
            if (!full.startsWith(base + path.sep))
                return send(res, 404, { error: 'no encontrado' });
            const type = VENDOR_TYPES[path.extname(full).toLowerCase()];
            const st = statSafe(full);
            if (!type || !st || !st.isFile())
                return send(res, 404, { error: 'no encontrado' });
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
        if (p === '/app' || p.startsWith('/app/'))
            return serveAngularApp(res, p);
        // Ruta de la vista de Intents: redirige al build Angular.
        if (p === '/intents' || p.startsWith('/intents/')) {
            if (!sameOrigin(req))
                return send(res, 403, { error: 'origen no permitido' });
            res.writeHead(302, { Location: '/app' + p });
            return res.end();
        }
        if (/^\/[\w.-]+\.(css|js|mjs|map|svg|png|ico|webp|woff2?|json)$/.test(p)) {
            return servePublic(res, p.slice(1));
        }
        if (await (0, artifact_history_routes_1.handleArtifactHistory)(req, res, url))
            return;
        if (await (0, route_adapters_1.handleWorkspace)(req, res, url))
            return;
        // ---- MCP (Streamable HTTP) ----
        if (p === '/mcp')
            return route_adapters_1.mcp.handle(req, res);
        if (await (0, route_adapters_1.handleApprovals)(req, res, url))
            return;
        if (await (0, route_adapters_1.handleAi)(req, res, p))
            return;
        if (await (0, route_adapters_1.handleTerminal)(req, res, p))
            return;
        send(res, 404, { error: 'no encontrado' });
    }
    catch (e) {
        // El `catch` final no filtra el mensaje interno de la excepción: responde
        // con un problema RFC 9457 genérico y deja el detalle en el log.
        return sendFailure(res, 500, e, 'error no controlado');
    }
}
module.exports = { handle };
