'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
// Base de datos local de configuraciones globales del visor.
// Usa SQLite nativo (node:sqlite) cuando está disponible; si no, un almacén JSON.
// Ambas implementaciones exponen la misma interfaz clave/valor con valores JSON.
const fs = require('fs');
const path = require('path');
// Raíz de la aplicación localizada por el `package.json` más cercano, estable
// entre `server/` (fuente) y `dist/server/` (compilado).
const APP_DIR = (() => {
    let dir = __dirname;
    for (let i = 0; i < 6; i++) {
        if (fs.existsSync(path.join(dir, 'package.json')))
            return dir;
        dir = path.dirname(dir);
    }
    return path.resolve(__dirname, '../..');
})();
const DATA_DIR = process.env.AIDLC_DATA_DIR ? path.resolve(process.env.AIDLC_DATA_DIR) : path.join(APP_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'viewer.db');
const JSON_FILE = path.join(DATA_DIR, 'viewer.json');
let DatabaseSync = null;
try {
    // El módulo emite un ExperimentalWarning en cada arranque; se silencia solo esa.
    const orig = process.emitWarning;
    process.emitWarning = function (warning, ...args) {
        const msg = String((warning && warning.message) || warning || '');
        if (/SQLite is an experimental feature/i.test(msg))
            return;
        return orig.call(process, warning, ...args);
    };
    try {
        ({ DatabaseSync } = require('node:sqlite'));
    }
    finally {
        process.emitWarning = orig;
    }
}
catch {
    DatabaseSync = null;
}
function createSqliteStore(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const sdb = new DatabaseSync(file);
    try {
        sdb.exec('PRAGMA journal_mode = WAL;');
    }
    catch {
        /* ignore */
    }
    sdb.exec(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
    const getStmt = sdb.prepare('SELECT value FROM settings WHERE key = ?');
    const setStmt = sdb.prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ' +
        'ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at');
    const delStmt = sdb.prepare('DELETE FROM settings WHERE key = ?');
    const keysStmt = sdb.prepare('SELECT key FROM settings');
    return {
        backend: 'sqlite',
        get(key) {
            const row = getStmt.get(key);
            return row ? row.value : null;
        },
        set(key, value) {
            setStmt.run(key, String(value), new Date().toISOString());
        },
        del(key) {
            delStmt.run(key);
        },
        keys() {
            return keysStmt.all().map((r) => r.key);
        },
    };
}
function createJsonStore(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let data = {};
    try {
        data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) || {};
    }
    catch {
        data = {};
    }
    const flush = () => {
        const tmp = file + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
        fs.renameSync(tmp, file);
    };
    return {
        backend: 'json',
        get(key) {
            return Object.prototype.hasOwnProperty.call(data, key) ? String(data[key]) : null;
        },
        set(key, value) {
            data[key] = String(value);
            flush();
        },
        del(key) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                delete data[key];
                flush();
            }
        },
        keys() {
            return Object.keys(data);
        },
    };
}
let store = null;
function getStore() {
    if (store)
        return store;
    if (DatabaseSync) {
        try {
            store = createSqliteStore(DB_FILE);
            return store;
        }
        catch {
            /* si SQLite falla, se usa el almacén JSON */
        }
    }
    store = createJsonStore(JSON_FILE);
    return store;
}
function get(key) {
    return getStore().get(key);
}
function set(key, value) {
    getStore().set(key, value);
}
function del(key) {
    getStore().del(key);
}
function keys() {
    return getStore().keys();
}
function backend() {
    return getStore().backend;
}
function getJSON(key, fallback) {
    const raw = get(key);
    if (raw == null)
        return fallback;
    try {
        return JSON.parse(raw);
    }
    catch {
        return fallback;
    }
}
function setJSON(key, value) {
    set(key, JSON.stringify(value));
}
module.exports = { get, set, del, keys, backend, getJSON, setJSON, DB_FILE, JSON_FILE, DATA_DIR };
