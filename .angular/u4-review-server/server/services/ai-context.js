'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SYSTEM = exports.MAX_HISTORY_CHARS = exports.MAX_HISTORY_TURNS = exports.MAX_TOTAL_CHARS = exports.MAX_FILE_CHARS = exports.MAX_FILES = exports.AI_TEXT_EXT = void 0;
exports.httpError = httpError;
exports.createContext = createContext;
// Contexto de análisis: valida el historial y arma el contexto documental.
const path = require('path');
function httpError(message, status) {
    return Object.assign(new Error(message), { status });
}
exports.AI_TEXT_EXT = new Set([
    '.md',
    '.markdown',
    '.txt',
    '.json',
    '.yml',
    '.yaml',
    '.csv',
    '.tsv',
    '.xml',
    '.html',
    '.htm',
    '.css',
    '.js',
    '.mjs',
    '.cjs',
    '.ts',
    '.tsx',
    '.jsx',
    '.sql',
    '.sh',
    '.ps1',
    '.py',
    '.env',
]);
exports.MAX_FILES = 40;
exports.MAX_FILE_CHARS = 60000;
exports.MAX_TOTAL_CHARS = 200000;
exports.MAX_HISTORY_TURNS = 40;
exports.MAX_HISTORY_CHARS = 100000;
exports.DEFAULT_SYSTEM = 'Eres un asistente experto en análisis de documentación de proyectos de software. ' +
    'Responde siempre en español, con Markdown claro y bien estructurado. Cita los archivos relevantes cuando sea útil ' +
    'y distingue claramente entre hechos presentes en los documentos e inferencias.';
function createContext(deps) {
    function normalizeHistory(value) {
        if (value == null)
            return [];
        if (!Array.isArray(value) || value.length > exports.MAX_HISTORY_TURNS)
            throw httpError('historial de conversación inválido', 400);
        let total = 0;
        return value.map((turn) => {
            if (!turn ||
                !['user', 'assistant'].includes(turn.role) ||
                typeof turn.content !== 'string' ||
                !turn.content.trim()) {
                throw httpError('historial de conversación inválido', 400);
            }
            total += turn.content.length;
            if (total > exports.MAX_HISTORY_CHARS)
                throw httpError('historial de conversación demasiado grande', 400);
            return { role: turn.role, content: turn.content.slice(0, exports.MAX_HISTORY_CHARS) };
        });
    }
    function readSelection(paths) {
        if (!Array.isArray(paths) || !paths.length)
            throw httpError('selecciona al menos un documento', 400);
        if (paths.length > exports.MAX_FILES)
            throw httpError(`máximo ${exports.MAX_FILES} documentos por análisis`, 400);
        const files = [];
        let total = 0;
        for (const rel of paths) {
            if (typeof rel !== 'string' || !rel.trim())
                continue;
            if (/(^|[\\/])\.env(?:\.|$)/i.test(rel))
                throw httpError('archivo .env no permitido', 400);
            const full = deps.documents.resolveSafe(rel);
            if (!full)
                throw httpError('ruta no permitida: ' + rel, 400);
            const st = deps.documents.statSafe(full);
            if (!st || !st.isFile())
                throw httpError('documento no encontrado: ' + rel, 400);
            const ext = path.extname(full).toLowerCase();
            if (!exports.AI_TEXT_EXT.has(ext))
                continue;
            let content = deps.documents.readText(full).replace(/\r\n/g, '\n');
            let truncated = false;
            if (content.length > exports.MAX_FILE_CHARS) {
                content = content.slice(0, exports.MAX_FILE_CHARS);
                truncated = true;
            }
            const remaining = exports.MAX_TOTAL_CHARS - total;
            if (remaining <= 0)
                break;
            if (content.length > remaining) {
                content = content.slice(0, remaining);
                truncated = true;
            }
            total += content.length;
            files.push({ rel: rel.split('\\').join('/'), ext: ext.replace(/^\./, '') || 'text', content, truncated });
        }
        if (!files.length)
            throw httpError('los documentos seleccionados no son de texto analizable', 400);
        return files;
    }
    function buildUserPrompt(files, prompt) {
        const parts = files.map((f) => {
            const note = f.truncated ? '\n\n[...contenido truncado...]' : '';
            return `### Archivo: ${f.rel}\n\n\`\`\`${f.ext}\n${f.content}${note}\n\`\`\``;
        });
        return `Analiza los siguientes documentos del proyecto.\n\n${parts.join('\n\n')}\n\n---\n\nPetición del usuario:\n${prompt}`;
    }
    return { normalizeHistory, readSelection, buildUserPrompt };
}
