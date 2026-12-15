'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
// Configuración central y estado mutable (raíz AI-DLC y proyecto).
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('./db');
// Raíz de la aplicación localizada por el `package.json` más cercano, de modo
// que la ruta es estable tanto en `server/` (fuente) como en `dist/server/`.
const APP_DIR = (() => {
    let dir = __dirname;
    for (let i = 0; i < 6; i++) {
        if (fs.existsSync(path.join(dir, 'package.json')))
            return dir;
        dir = path.dirname(dir);
    }
    return path.resolve(__dirname, '../..');
})();
const DEFAULT_PROJECT = path.join(APP_DIR, '..');
const PROJECT_ARG = process.argv[2] ? path.resolve(process.argv[2]) : null;
const STATE_FILE = path.join(APP_DIR, '.viewer-state.json');
const isDir = (p) => {
    try {
        return fs.statSync(p).isDirectory();
    }
    catch {
        return false;
    }
};
// Importa una sola vez el estado antiguo en archivo plano a la base de datos.
let legacyStateMigrated = false;
function migrateLegacyState() {
    if (legacyStateMigrated)
        return null;
    legacyStateMigrated = true;
    try {
        const saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8').replace(/^\uFEFF/, ''));
        if (saved && saved.root && saved.projectRoot) {
            db.setJSON('project.state', saved);
            try {
                fs.renameSync(STATE_FILE, STATE_FILE + '.imported');
            }
            catch {
                /* ignore */
            }
            return saved;
        }
    }
    catch {
        /* sin estado guardado */
    }
    return null;
}
function savedRoots() {
    if (process.env.AIDLC_ROOT || process.env.PROJECT_ROOT || PROJECT_ARG)
        return null;
    let saved = db.getJSON('project.state', null);
    if (!saved)
        saved = migrateLegacyState();
    if (saved && saved.root && saved.projectRoot && isDir(saved.root) && isDir(saved.projectRoot)) {
        return { root: saved.root, projectRoot: saved.projectRoot };
    }
    return null;
}
function initialRoots() {
    let projectRoot;
    if (process.env.PROJECT_ROOT)
        projectRoot = path.resolve(process.env.PROJECT_ROOT);
    else if (PROJECT_ARG)
        projectRoot = PROJECT_ARG;
    else if (process.env.AIDLC_ROOT)
        projectRoot = path.dirname(path.resolve(process.env.AIDLC_ROOT));
    else
        projectRoot = DEFAULT_PROJECT;
    const root = path.resolve(process.env.AIDLC_ROOT || (PROJECT_ARG ? path.join(PROJECT_ARG, 'aidlc') : path.join(projectRoot, 'aidlc')));
    return { root, projectRoot };
}
const { root, projectRoot } = savedRoots() || initialRoots();
const config = {
    port: Number(process.env.PORT) || 5600,
    host: '127.0.0.1',
    appDir: APP_DIR,
    stateFile: STATE_FILE,
    publicDir: path.join(APP_DIR, 'public'),
    backupDir: path.join(APP_DIR, 'backups'),
    nodeModulesDir: path.join(APP_DIR, 'node_modules'),
    projectArg: PROJECT_ARG,
    root,
    projectRoot,
    token: crypto.randomBytes(24).toString('hex'),
    mcpToken: process.env.AIDLC_MCP_TOKEN || null,
    watchEnabled: process.env.AIDLC_NO_WATCH !== '1',
    maxFile: 512 * 1024,
    maxRaw: 15 * 1024 * 1024,
    // Historial de aprobaciones: tramo por defecto y tope por petición (NFR4.2).
    approvalHistoryLimit: 100,
    approvalHistoryMaxLimit: 200,
    rawTypes: {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.bmp': 'image/bmp',
        '.ico': 'image/x-icon',
        '.svg': 'image/svg+xml',
        '.html': 'text/html; charset=utf-8',
        '.htm': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
    },
    textExt: new Set(['.md', '.json', '.txt', '.yml', '.yaml', '.tsv', '.csv', '.html', '.htm']),
    phases: new Set(['initialization', 'ideation', 'inception', 'construction', 'operation']),
    unitStages: ['functional-design', 'nfr-requirements', 'nfr-design', 'infrastructure-design', 'code-generation'],
    layers: ['domain', 'application', 'infrastructure', 'presentation'],
    protectedNames: new Set(['aidlc-state.md', 'memory.md']),
    protectedDirs: new Set(['audit']),
};
exports.config = config;
module.exports = { config };
