'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleArtifactHistory = handleArtifactHistory;
const config_1 = require("../infra/config");
const http_1 = require("../lib/http");
const artifact_history_1 = require("../services/artifact-history");
async function handleArtifactHistory(req, res, url) {
    const instance = url.pathname;
    if (req.method !== 'GET' || (instance !== '/api/artifact/history' && instance !== '/api/artifact/content'))
        return false;
    if (!(0, http_1.sameOrigin)(req)) {
        (0, http_1.sendProblem)(res, 403, { ...http_1.PROBLEMS.origin, instance });
        return true;
    }
    const settings = { projectRoot: config_1.config.projectRoot, root: config_1.config.root, maxFile: config_1.config.maxFile };
    const handler = new artifact_history_1.ArtifactHistoryHandler(settings);
    let artifact;
    try {
        const resolved = await (0, artifact_history_1.canonicalArtifact)(settings.projectRoot, settings.root, url.searchParams.get('path'));
        artifact = resolved.publicPath;
        const result = instance.endsWith('/history')
            ? await handler.history(resolved)
            : await handler.content(resolved.gitPath, url.searchParams.get('revision'));
        (0, http_1.send)(res, 200, result);
    }
    catch (error) {
        if (error instanceof artifact_history_1.ArtifactProblem) {
            (0, http_1.sendProblem)(res, error.status, {
                type: 'about:blank',
                title: error.status === 400 ? 'Solicitud no válida' : 'No encontrado',
                detail: error.message,
                instance,
            });
        }
        else {
            console.error('[api] historial de artefacto', { status: 500, category: 'lectura-historial', path: artifact });
            (0, http_1.sendProblem)(res, 500, { ...http_1.PROBLEMS.internal, instance });
        }
    }
    return true;
}
