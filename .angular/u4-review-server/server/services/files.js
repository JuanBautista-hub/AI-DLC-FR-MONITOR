'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.isEditable = isEditable;
exports.saveFile = saveFile;
exports.serveRaw = serveRaw;
const file_service_1 = require("./file-service");
// Archivos: reglas de edición, guardado con copia de seguridad y entrega de binarios (raw).
const { config } = require('../infra/config');
const { resolveSafe, statSafe, readBuffer, path, fs } = require('../lib/fs-utils');
const { send, hostAllowed, sameOrigin, readBody } = require('../lib/http');
function isEditable(full) {
    if (path.extname(full).toLowerCase() !== '.md')
        return false;
    if (config.protectedNames.has(path.basename(full).toLowerCase()))
        return false;
    return !path
        .relative(config.root, full)
        .split(path.sep)
        .some((s) => config.protectedDirs.has(s));
}
async function saveFile(req, res, url) {
    if (!sameOrigin(req) || req.headers['x-viewer-token'] !== config.token)
        return send(res, 403, { error: 'no autorizado' });
    const relative = url.searchParams.get('path') || '';
    let body;
    try {
        body = JSON.parse(await readBody(req, config.maxFile + 4096));
    }
    catch {
        return send(res, 400, { error: 'JSON inválido o muy grande' });
    }
    const result = fileService.save(relative, body);
    return send(res, result.status, result.body);
}
function replaceWithBackup(full, content) {
    fs.mkdirSync(config.backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const rel = path.relative(config.root, full).split(path.sep).join('__');
    fs.copyFileSync(full, path.join(config.backupDir, `${stamp}__${rel}`));
    const tmp = full + '.' + require('node:crypto').randomUUID() + '.viewer-tmp';
    fs.writeFileSync(tmp, content, { encoding: 'utf8', flag: 'wx' });
    try {
        fs.renameSync(tmp, full);
    }
    finally {
        fs.rmSync(tmp, { force: true });
    }
    return fs.statSync(full).mtimeMs;
}
const fileService = (0, file_service_1.createFileService)({ resolve: resolveSafe, stat: statSafe, replace: replaceWithBackup }, isEditable, () => config.maxFile);
// Sirve imágenes y HTML tal cual. El CSP `sandbox` sin allow-scripts impide ejecutar scripts.
function serveRaw(req, res, p) {
    if (!hostAllowed(req))
        return send(res, 403, { error: 'host no permitido' });
    let rel;
    try {
        rel = decodeURIComponent(p.slice('/raw/'.length));
    }
    catch {
        return send(res, 400, { error: 'ruta inválida' });
    }
    const full = resolveSafe(rel);
    const type = full && config.rawTypes[path.extname(full).toLowerCase()];
    if (!type)
        return send(res, 400, { error: 'tipo no permitido' });
    const st = statSafe(full);
    if (!st)
        return send(res, 404, { error: 'no existe' });
    if (!st.isFile() || st.size > config.maxRaw)
        return send(res, 400, { error: 'no es archivo o es muy grande' });
    const buf = readBuffer(full);
    res.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "sandbox; default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:",
    });
    res.end(buf);
}
module.exports = { isEditable, saveFile, serveRaw };
