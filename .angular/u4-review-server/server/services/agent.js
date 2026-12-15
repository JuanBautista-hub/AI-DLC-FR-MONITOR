'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.shutdown = exports.getFiles = exports.getBuffer = exports.stop = exports.resize = exports.write = exports.start = exports.info = void 0;
exports.createTerminalService = createTerminalService;
// Terminal PTY para ejecutar/observar agentes (opencode, kiro, shell) desde la web.
// La salida se guarda en un buffer y se reenvía a la UI por SSE (type: 'agent').
const fs = require('fs');
const path = require('path');
const pty_adapter_1 = require("../adapters/pty-adapter");
const { config } = require('../infra/config');
const store = require('./store');
const MAX_BUFFER = 400 * 1024;
const FLUSH_MS = 25;
// Detección de archivos mencionados en la salida del agente (para abrirlos/revisarlos en la web).
const TEXT_EXTS = new Set([
    '.md',
    '.markdown',
    '.txt',
    '.json',
    '.yml',
    '.yaml',
    '.tsv',
    '.csv',
    '.xml',
    '.html',
    '.htm',
    '.css',
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.mjs',
    '.cjs',
    '.sh',
    '.bash',
    '.ps1',
    '.py',
]);
const FILE_RE = /(?:[A-Za-z]:[\\/]|\.{1,2}[\\/])?[\w.@+\-\\/]+\.(?:md|markdown|json|txt|ya?ml|tsv|csv|xml|html?|css|tsx?|jsx?|mjs|cjs|sh|bash|ps1|py|png|jpe?g|gif|webp|bmp|ico|svg|pdf)\b/gi;
const SCAN_WINDOW = 24000;
function createTerminalService(pty, publish, config, statFile) {
    let term = null;
    let stopping = false;
    let buffer = '';
    let pending = '';
    let flushTimer = null;
    let sessionId = 0;
    let lastFiles = [];
    let lastFilesKey = '';
    let scanTimer = null;
    let state = {
        available: pty.available,
        running: false,
        cwd: config.projectRoot,
        pid: null,
        cols: 100,
        rows: 30,
        startedAt: null,
        command: '',
        exitCode: null,
        error: '',
    };
    function info() {
        return { ...state, available: pty.available, ptyError: pty.error };
    }
    function emit(event) {
        try {
            publish({ type: 'agent', ...event });
        }
        catch {
            /* ignore */
        }
    }
    function append(chunk) {
        const text = String(chunk || '');
        if (!text)
            return;
        buffer += text;
        if (buffer.length > MAX_BUFFER)
            buffer = buffer.slice(buffer.length - MAX_BUFFER);
        pending += text;
        if (!flushTimer)
            flushTimer = setTimeout(flush, FLUSH_MS);
    }
    function flush() {
        flushTimer = null;
        if (!pending)
            return;
        const data = pending;
        pending = '';
        emit({ event: 'data', data });
        scheduleScan();
    }
    // ---------- Detección de archivos en la salida del agente ----------
    function stripAnsi(text) {
        return String(text || '')
            .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, ' ')
            .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, ' ')
            .replace(/\x1b[@-_]/g, ' ')
            .replace(/\r/g, '\n');
    }
    function relativeToRoot(absPath) {
        let abs;
        try {
            abs = path.resolve(absPath);
        }
        catch {
            return null;
        }
        const base = config.root;
        if (abs !== base && !abs.startsWith(base + path.sep))
            return null;
        const rel = path.relative(base, abs).split(path.sep).join('/');
        if (!rel || rel.split('/').some((s) => s.startsWith('.')))
            return null;
        return rel;
    }
    function isOpenable(rel) {
        const abs = path.join(config.root, rel);
        let st;
        try {
            st = statFile(abs);
        }
        catch {
            return false;
        }
        if (!st.isFile())
            return false;
        const ext = path.extname(abs).toLowerCase();
        if (TEXT_EXTS.has(ext))
            return st.size <= config.maxFile;
        if (config.rawTypes[ext])
            return st.size <= config.maxRaw;
        return false;
    }
    function resolveToOpenable(raw) {
        const norm = raw.replace(/\\/g, '/');
        const tries = [];
        if (/^[A-Za-z]:\//.test(norm))
            tries.push(norm);
        else if (norm.startsWith('/'))
            tries.push(norm);
        else {
            tries.push(path.resolve(config.projectRoot, norm));
            tries.push(path.resolve(config.root, norm));
            tries.push(path.resolve(config.root, norm.replace(/^aidlc\//i, '')));
        }
        for (const t of tries) {
            const rel = relativeToRoot(t);
            if (rel && isOpenable(rel))
                return rel;
        }
        return null;
    }
    function scanForFiles() {
        const clean = stripAnsi(buffer.slice(-SCAN_WINDOW));
        const found = new Map();
        FILE_RE.lastIndex = 0;
        let m;
        while ((m = FILE_RE.exec(clean))) {
            const index = m.index;
            let raw = m[0].replace(/^[`'"(\[{<>]+/, '').replace(/[`'")\]}>.,;:]+$/, '');
            if (!raw)
                continue;
            if (!/[\\/]/.test(raw) && !/^[A-Za-z]:/.test(raw))
                continue;
            const rel = resolveToOpenable(raw);
            if (!rel)
                continue;
            const prev = found.get(rel);
            if (!prev || index >= prev.index) {
                found.set(rel, { path: rel, name: rel.split('/').pop(), index });
            }
        }
        const files = [...found.values()]
            .sort((a, b) => a.index - b.index)
            .slice(-10)
            .reverse()
            .map(({ index, ...rest }) => rest);
        const key = files.map((f) => f.path).join('|');
        if (key !== lastFilesKey) {
            lastFilesKey = key;
            lastFiles = files;
            emit({ event: 'files', files });
        }
        return files;
    }
    function scheduleScan() {
        if (scanTimer)
            return;
        scanTimer = setTimeout(() => {
            scanTimer = null;
            try {
                scanForFiles();
            }
            catch {
                /* ignore */
            }
        }, 600);
    }
    function getFiles() {
        return lastFiles;
    }
    function clampInt(value, min, max, fallback) {
        const n = parseInt(value, 10);
        if (!Number.isFinite(n))
            return fallback;
        return Math.max(min, Math.min(max, n));
    }
    async function start(opts = {}) {
        if (!pty.available) {
            const e = Object.assign(new Error('node-pty no está disponible: ' + (pty.error || 'módulo no instalado')), {
                status: 501,
            });
            throw e;
        }
        if (term)
            await stop();
        const cwd = typeof opts.cwd === 'string' && opts.cwd.trim() ? path.resolve(opts.cwd) : config.projectRoot;
        const cols = clampInt(opts.cols, 2, 500, 100);
        const rows = clampInt(opts.rows, 1, 300, 30);
        const command = typeof opts.command === 'string' ? opts.command.trim() : '';
        const session = pty.open({ cwd, cols, rows });
        sessionId += 1;
        const id = sessionId;
        term = session;
        buffer = '';
        pending = '';
        lastFiles = [];
        lastFilesKey = '';
        state = {
            available: true,
            running: true,
            cwd,
            pid: session.pid,
            cols,
            rows,
            startedAt: new Date().toISOString(),
            command,
            exitCode: null,
            error: '',
        };
        session.onData((data) => {
            if (id === sessionId)
                append(data);
        });
        session.onExit(({ exitCode }) => {
            if (id !== sessionId)
                return;
            append('\r\n[proceso finalizado' + (exitCode != null ? ' (código ' + exitCode + ')' : '') + ']\r\n');
            flush();
            state.running = false;
            state.exitCode = exitCode == null ? null : exitCode;
            term = null;
            emit({ event: 'state', info: info() });
        });
        emit({ event: 'state', info: info() });
        emit({ event: 'files', files: [] });
        // Si se indicó un comando, se inyecta en el shell ya abierto y se mantiene la sesión.
        if (command) {
            setTimeout(() => {
                try {
                    if (id === sessionId && term)
                        term.write(command + '\r');
                }
                catch {
                    /* ignore */
                }
            }, 400);
        }
        return info();
    }
    function write(data) {
        if (!term || stopping) {
            const e = Object.assign(new Error('no hay una sesión de terminal activa'), { status: 409 });
            throw e;
        }
        term.write(String(data == null ? '' : data));
        return true;
    }
    function resize(cols, rows) {
        if (!term || stopping)
            return info();
        const c = clampInt(cols, 2, 500, state.cols);
        const r = clampInt(rows, 1, 300, state.rows);
        try {
            term.resize(c, r);
        }
        catch (failure) {
            const e = Object.assign(new Error('no se pudo redimensionar la terminal'), { status: 500, cause: failure });
            throw e;
        }
        state.cols = c;
        state.rows = r;
        return info();
    }
    async function stop() {
        const current = term;
        if (!current) {
            state.running = false;
            emit({ event: 'state', info: info() });
            return info();
        }
        if (stopping)
            return info();
        stopping = true;
        if (flushTimer) {
            clearTimeout(flushTimer);
            flushTimer = null;
        }
        flush();
        try {
            await pty.close(current);
        }
        catch (failure) {
            stopping = false;
            throw Object.assign(new Error('no se pudo cerrar la sesión de terminal'), { status: 500, cause: failure });
        }
        sessionId += 1; // invalida callbacks tardíos de esta sesión
        term = null;
        flush();
        state.running = false;
        stopping = false;
        emit({ event: 'state', info: info() });
        return info();
    }
    function getBuffer() {
        return buffer;
    }
    async function shutdown() {
        try {
            await stop();
        }
        catch {
            /* el cierre de la sesión no debe bloquear la parada del proceso */
        }
    }
    return { info, start, write, resize, stop, getBuffer, getFiles, shutdown };
}
const terminalService = createTerminalService((0, pty_adapter_1.createNodePty)(), (event) => store.publish(event), config, (file) => fs.statSync(file));
module.exports = Object.assign({ createTerminalService }, terminalService);
exports.info = terminalService.info, exports.start = terminalService.start, exports.write = terminalService.write, exports.resize = terminalService.resize, exports.stop = terminalService.stop, exports.getBuffer = terminalService.getBuffer, exports.getFiles = terminalService.getFiles, exports.shutdown = terminalService.shutdown;
