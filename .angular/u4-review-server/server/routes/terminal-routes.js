'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTerminalHandler = createTerminalHandler;
function createTerminalHandler(deps) {
    const { config, terminal: agent } = deps;
    const { send, sameOrigin, trustedLocal, readBody } = deps.http;
    function canWrite(req) {
        return trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token);
    }
    return async function handleTerminal(req, res, path) {
        const reads = ['/api/agent', '/api/agent/files'];
        const writes = ['/api/agent/start', '/api/agent/input', '/api/agent/resize', '/api/agent/stop'];
        if (req.method === 'GET' && reads.includes(path)) {
            if (!sameOrigin(req))
                send(res, 403, { error: 'origen no permitido' });
            else if (path === '/api/agent')
                send(res, 200, { info: agent.info(), buffer: agent.getBuffer(), files: agent.getFiles() });
            else
                send(res, 200, { files: agent.getFiles() });
            return true;
        }
        if (req.method !== 'POST' || !writes.includes(path))
            return false;
        if (!canWrite(req)) {
            send(res, 403, { error: 'no autorizado' });
            return true;
        }
        if (path === '/api/agent/stop') {
            try {
                send(res, 200, { ok: true, info: await agent.stop() });
            }
            catch (error) {
                send(res, error.status || 500, { error: 'No se pudo cerrar la sesión de terminal.' });
            }
            return true;
        }
        let body;
        try {
            const limit = path === '/api/agent/input' ? 256 * 1024 : path === '/api/agent/resize' ? 4 * 1024 : 64 * 1024;
            body = JSON.parse(await readBody(req, limit));
        }
        catch {
            send(res, 400, { error: 'JSON inválido' });
            return true;
        }
        try {
            if (path === '/api/agent/start')
                send(res, 200, { ok: true, info: await agent.start(body || {}) });
            else if (path === '/api/agent/input') {
                agent.write(body && body.data);
                send(res, 200, { ok: true });
            }
            else
                send(res, 200, { info: agent.resize(body && body.cols, body && body.rows) });
        }
        catch (error) {
            send(res, error.status || 500, { error: String(error.message || error) });
        }
        return true;
    };
}
