'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.createWorkspaceHandler = createWorkspaceHandler;
const node_path_1 = require("node:path");
function createWorkspaceHandler(deps) {
    const { config, aidlc, project, files } = deps;
    const { isDir, listDir, resolveSafe, statSafe, readText } = deps.filesystem;
    const { send, sendProblem, sameOrigin, readBody, PROBLEMS } = deps.http;
    return async function handleWorkspace(req, res, url) {
        const p = url.pathname;
        if (p.startsWith('/raw/')) {
            files.serveRaw(req, res, p);
            return true;
        }
        if (p === '/api/overview') {
            const { space } = aidlc.spaceDir();
            send(res, 200, {
                root: config.root,
                project: config.projectRoot,
                space,
                exists: isDir(config.root),
                intents: aidlc.listIntents(),
                token: sameOrigin(req) ? config.token : null,
            });
            return true;
        }
        if (p === '/api/intent') {
            const data = aidlc.intentDetail(url.searchParams.get('name'));
            data ? send(res, 200, data) : send(res, 404, { error: 'intent no encontrado' });
            return true;
        }
        if (p === '/api/stage') {
            const list = aidlc.stageFiles(url.searchParams.get('intent'), url.searchParams.get('phase'), url.searchParams.get('stage'));
            list ? send(res, 200, { files: list }) : send(res, 404, { error: 'etapa no encontrada' });
            return true;
        }
        if (p === '/api/ls') {
            const full = resolveSafe(url.searchParams.get('path') || '');
            if (!full || !isDir(full))
                send(res, 404, { error: 'ruta inválida' });
            else {
                const items = listDir(full)
                    .filter((e) => !e.name.startsWith('.'))
                    .map((e) => ({ name: e.name, dir: e.isDirectory() }))
                    .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name));
                send(res, 200, { items });
            }
            return true;
        }
        if (p === '/api/file' && req.method === 'GET') {
            const full = resolveSafe(url.searchParams.get('path') || '');
            if (!full || !config.textExt.has((0, node_path_1.extname)(full).toLowerCase())) {
                sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'El archivo solicitado no está permitido.' });
            }
            else {
                const st = statSafe(full);
                if (!st || !st.isFile() || st.size > config.maxFile)
                    sendProblem(res, 400, {
                        ...PROBLEMS.invalidRequest,
                        detail: 'El archivo solicitado no existe o excede el tamaño máximo.',
                    });
                else
                    send(res, 200, {
                        content: readText(full),
                        mtimeMs: st.mtimeMs,
                        editable: files.isEditable(full),
                    });
            }
            return true;
        }
        if (p === '/api/file' && req.method === 'PUT') {
            await files.saveFile(req, res, url);
            return true;
        }
        if (p === '/api/project') {
            send(res, 200, project.getProjectInfo());
            return true;
        }
        if (p === '/api/fs') {
            if (!sameOrigin(req))
                send(res, 403, { error: 'origen no permitido' });
            else {
                try {
                    send(res, 200, project.browseData(url.searchParams.get('path') || ''));
                }
                catch (e) {
                    send(res, e.status || 500, { error: String(e.message || e) });
                }
            }
            return true;
        }
        if (p === '/api/root' && req.method === 'POST') {
            if (!sameOrigin(req) || req.headers['x-viewer-token'] !== config.token) {
                send(res, 403, { error: 'no autorizado' });
                return true;
            }
            let body;
            try {
                body = JSON.parse(await readBody(req, 64 * 1024));
            }
            catch {
                send(res, 400, { error: 'JSON inválido' });
                return true;
            }
            try {
                send(res, 200, project.applyProjectRoot(body && body.path));
            }
            catch (e) {
                send(res, e.status || 500, { error: String(e.message || e) });
            }
            return true;
        }
        return false;
    };
}
