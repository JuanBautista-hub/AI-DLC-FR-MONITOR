'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.listModels = exports.analyzeStream = exports.saveConfig = exports.publicConfig = void 0;
exports.createAiService = createAiService;
// Módulo de IA: orquesta configuración/secretos, contexto y proveedores.
// La configuración privada se persiste aquí; el contexto y los proveedores con
// sus reintentos viven en módulos separados (ai-context.ts, ai-providers.ts).
const path = require('path');
const ai_providers_1 = require("./ai-providers");
const ai_context_1 = require("./ai-context");
const { config } = require('../infra/config');
const db = require('../infra/db');
const { resolveSafe, statSafe } = require('../lib/fs-utils');
// Modelos retirados por el proveedor que se migran al modelo por defecto actual.
const LEGACY_MODELS = {
    gemini: { 'gemini-2.0-flash': ai_providers_1.PROVIDERS.gemini.model },
};
// Limpia espacios, saltos de línea y comillas que se cuelan al pegar una clave.
function cleanKey(value) {
    return String(value == null ? '' : value)
        .trim()
        .replace(/^["']+|["']+$/g, '')
        .replace(/\s+/g, '');
}
function createAiService(deps) {
    const { settings: db, transport: { fetch }, } = deps;
    let legacyMigrated = false;
    function migrateLegacy() {
        if (legacyMigrated)
            return null;
        legacyMigrated = true;
        try {
            const parsed = JSON.parse(deps.legacy.read().replace(/^\uFEFF/, ''));
            if (parsed && typeof parsed === 'object') {
                db.setJSON('ai.config', parsed);
                try {
                    deps.legacy.archive();
                }
                catch {
                    /* ignore */
                }
                return parsed;
            }
        }
        catch {
            /* no hay configuración antigua */
        }
        return null;
    }
    function normalizeState(raw) {
        const state = raw && typeof raw === 'object' ? { ...raw } : {};
        if (!state.keys || typeof state.keys !== 'object')
            state.keys = {};
        if (typeof state.apiKey === 'string' && state.apiKey) {
            const owner = state.keyProvider || state.provider;
            if (owner && !state.keys[owner])
                state.keys[owner] = cleanKey(state.apiKey);
        }
        delete state.apiKey;
        delete state.keyProvider;
        return state;
    }
    function save(state) {
        db.setJSON('ai.config', normalizeState(state));
    }
    function load() {
        let data = db.getJSON('ai.config', null);
        if (!data)
            data = migrateLegacy();
        if (!data || typeof data !== 'object')
            return {};
        const dirty = !!(data.apiKey || data.keyProvider);
        data = normalizeState(data);
        const legacy = LEGACY_MODELS[data.provider];
        if (legacy && data.model) {
            const bare = String(data.model).replace(/^models\//, '');
            if (legacy[bare])
                data.model = legacy[bare];
        }
        if (dirty) {
            try {
                save(data);
            }
            catch {
                /* ignore */
            }
        }
        return data;
    }
    const context = (0, ai_context_1.createContext)({ documents: deps.documents });
    const providers = (0, ai_providers_1.createProviderGateway)({ fetch, getState: load, saveState: save, cleanKey });
    function publicConfig() {
        const s = load();
        const provider = s.provider || 'openai';
        return {
            provider,
            model: s.model || '',
            baseUrl: s.baseUrl || '',
            hasKey: !!(s.keys && s.keys[provider]),
            providers: Object.entries(ai_providers_1.PROVIDERS).map(([id, d]) => ({
                id,
                label: d.label,
                style: d.style,
                baseUrl: d.baseUrl,
                model: d.model,
                models: d.models,
                needsKey: !('needsKey' in d) || d.needsKey !== false,
            })),
        };
    }
    function saveConfig(body) {
        const provider = String(body.provider || '').trim();
        if (!ai_providers_1.PROVIDERS[provider])
            throw (0, ai_context_1.httpError)('proveedor inválido', 400);
        const state = load();
        state.provider = provider;
        state.model = String(body.model || '').trim();
        state.baseUrl = String(body.baseUrl || '').trim();
        state.keys = state.keys || {};
        if (body.clearKey)
            delete state.keys[provider];
        else if (typeof body.apiKey === 'string' && body.apiKey.trim())
            state.keys[provider] = cleanKey(body.apiKey);
        save(state);
        return publicConfig();
    }
    async function analyzeStream(body, { signal, onEvent }) {
        const { providerId, def, model, baseUrl, apiKey } = providers.resolveProvider(body || {});
        const prompt = String((body && body.prompt) || '').trim();
        if (!prompt)
            throw (0, ai_context_1.httpError)('escribe una pregunta o instrucción', 400);
        const history = context.normalizeHistory(body.history);
        const paths = Array.isArray(body.paths) ? body.paths : [];
        const files = paths.length ? context.readSelection(paths) : [];
        const system = String(body.system || '').trim() || ai_context_1.DEFAULT_SYSTEM;
        const user = files.length ? context.buildUserPrompt(files, prompt) : prompt;
        onEvent({ type: 'start', provider: providerId, model, files: files.map((f) => f.rel) });
        try {
            const args = { baseUrl, apiKey, model, system, user, history, emit: onEvent, signal, label: def.label, def };
            await providers.stream(args);
            onEvent({ type: 'done' });
        }
        catch (e) {
            if (e && e.name === 'AbortError')
                onEvent({ type: 'aborted' });
            else {
                console.error('[ia] fallo del proveedor:', String((e && e.message) || e));
                onEvent({ type: 'error', error: 'No se pudo completar la solicitud al proveedor.' });
            }
        }
    }
    return {
        PROVIDERS: ai_providers_1.PROVIDERS,
        publicConfig,
        saveConfig,
        analyzeStream,
        listModels: providers.listModels,
        normalizeHistory: context.normalizeHistory,
        buildUserPrompt: context.buildUserPrompt,
        readSelection: context.readSelection,
    };
}
const fs = require('node:fs');
const legacyFile = path.join(config.appDir, '.viewer-ai.json');
const aiService = createAiService({
    settings: db,
    transport: { fetch: (input, init) => globalThis.fetch(input, init) },
    documents: { resolveSafe, statSafe, readText: (file) => fs.readFileSync(file, 'utf8') },
    legacy: {
        read: () => fs.readFileSync(legacyFile, 'utf8'),
        archive: () => fs.renameSync(legacyFile, legacyFile + '.imported'),
    },
});
module.exports = Object.assign({ createAiService }, aiService);
exports.publicConfig = aiService.publicConfig, exports.saveConfig = aiService.saveConfig, exports.analyzeStream = aiService.analyzeStream, exports.listModels = aiService.listModels;
