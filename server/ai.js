'use strict';
// Módulo de IA: configuración de proveedor/clave (solo en servidor) y análisis con
// streaming de documentos seleccionados del espacio AI-DLC.
const path = require('path');
const fs = require('fs');
const { config } = require('./config');
const db = require('./db');
const { resolveSafe, statSafe } = require('./lib/fs-utils');

const LEGACY_STATE_FILE = path.join(config.appDir, '.viewer-ai.json');

// Proveedores soportados. `style` decide el formato de la API; `needsKey` permite
// usar endpoints locales (Ollama) o compatibles sin clave.
const PROVIDERS = {
  openai: {
    label: 'OpenAI',
    style: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
  },
  gemini: {
    label: 'Google Gemini',
    style: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-flash-latest',
    models: ['gemini-flash-latest', 'gemini-3.8-flash'],
  },
  anthropic: {
    label: 'Anthropic (Claude)',
    style: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-5-sonnet-latest',
    models: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'],
  },
  deepseek: {
    label: 'DeepSeek',
    style: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  minimax: {
    label: 'MiniMax',
    style: 'openai',
    baseUrl: 'https://api.minimax.io/v1',
    model: 'MiniMax-M4',
    models: ['MiniMax-M4', 'MiniMax-M3.1-Flash', 'MiniMax-M3'],
  },
  groq: {
    label: 'Groq',
    style: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  },
  openrouter: {
    label: 'OpenRouter',
    style: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet'],
  },
  ollama: {
    label: 'Ollama (local)',
    style: 'openai',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'llama3.1',
    models: ['llama3.1', 'qwen2.5'],
    needsKey: false,
  },
  custom: {
    label: 'Personalizado (OpenAI compatible)',
    style: 'openai',
    baseUrl: '',
    model: '',
    models: [],
    needsKey: false,
  },
};

// Tipos de archivo que se pueden enviar como contexto (además de los de la UI).
const AI_TEXT_EXT = new Set([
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

const MAX_FILES = 40;
const MAX_FILE_CHARS = 60000;
const MAX_TOTAL_CHARS = 200000;
const MAX_HISTORY_TURNS = 40;
const MAX_HISTORY_CHARS = 100000;

function normalizeHistory(value) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > MAX_HISTORY_TURNS)
    throw httpError('historial de conversación inválido', 400);
  let total = 0;
  return value.map((turn) => {
    if (
      !turn ||
      !['user', 'assistant'].includes(turn.role) ||
      typeof turn.content !== 'string' ||
      !turn.content.trim()
    ) {
      throw httpError('historial de conversación inválido', 400);
    }
    total += turn.content.length;
    if (total > MAX_HISTORY_CHARS) throw httpError('historial de conversación demasiado grande', 400);
    return { role: turn.role, content: turn.content.slice(0, MAX_HISTORY_CHARS) };
  });
}

const DEFAULT_SYSTEM =
  'Eres un asistente experto en análisis de documentación de proyectos de software. ' +
  'Responde siempre en español, con Markdown claro y bien estructurado. Cita los archivos relevantes cuando sea útil ' +
  'y distingue claramente entre hechos presentes en los documentos e inferencias.';

function httpError(message, status) {
  const e = new Error(message);
  e.status = status;
  return e;
}

// Limpia espacios, saltos de línea y comillas que se cuelan al pegar una clave.
function cleanKey(value) {
  return String(value == null ? '' : value)
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(/\s+/g, '');
}

// Modelos retirados por el proveedor que se migran al modelo por defecto actual.
const LEGACY_MODELS = {
  gemini: { 'gemini-2.0-flash': PROVIDERS.gemini.model },
};

// Importa una sola vez la configuración antigua en archivo plano a la base de datos.
let legacyMigrated = false;
function migrateLegacy() {
  if (legacyMigrated) return null;
  legacyMigrated = true;
  try {
    const parsed = JSON.parse(fs.readFileSync(LEGACY_STATE_FILE, 'utf8').replace(/^\uFEFF/, ''));
    if (parsed && typeof parsed === 'object') {
      db.setJSON('ai.config', parsed);
      try {
        fs.renameSync(LEGACY_STATE_FILE, LEGACY_STATE_FILE + '.imported');
      } catch {
        /* ignore */
      }
      return parsed;
    }
  } catch {
    /* no hay configuración antigua */
  }
  return null;
}

// Normaliza el estado y migra la clave plana antigua a un mapa por proveedor, de
// modo que al cambiar de proveedor nunca se reutilice la clave de otro.
function normalizeState(raw) {
  const state = raw && typeof raw === 'object' ? { ...raw } : {};
  if (!state.keys || typeof state.keys !== 'object') state.keys = {};
  if (typeof state.apiKey === 'string' && state.apiKey) {
    const owner = state.keyProvider || state.provider;
    if (owner && !state.keys[owner]) state.keys[owner] = cleanKey(state.apiKey);
  }
  delete state.apiKey;
  delete state.keyProvider;
  return state;
}

function load() {
  let data = db.getJSON('ai.config', null);
  if (!data) data = migrateLegacy();
  if (!data || typeof data !== 'object') return {};
  const dirty = !!(data.apiKey || data.keyProvider);
  data = normalizeState(data);
  const legacy = LEGACY_MODELS[data.provider];
  if (legacy && data.model) {
    const bare = String(data.model).replace(/^models\//, '');
    if (legacy[bare]) data.model = legacy[bare];
  }
  if (dirty) {
    try {
      save(data);
    } catch {
      /* ignore */
    }
  }
  return data;
}

function save(state) {
  db.setJSON('ai.config', normalizeState(state));
}

function publicConfig() {
  const s = load();
  const provider = s.provider || 'openai';
  return {
    provider,
    model: s.model || '',
    baseUrl: s.baseUrl || '',
    hasKey: !!(s.keys && s.keys[provider]),
    providers: Object.entries(PROVIDERS).map(([id, d]) => ({
      id,
      label: d.label,
      style: d.style,
      baseUrl: d.baseUrl,
      model: d.model,
      models: d.models,
      needsKey: d.needsKey !== false,
    })),
  };
}

// Guarda proveedor/modelo/baseUrl y, opcionalmente, la clave de ese proveedor.
// Las claves se guardan por proveedor y nunca se devuelven al navegador.
function saveConfig(body) {
  const provider = String(body.provider || '').trim();
  if (!PROVIDERS[provider]) throw httpError('proveedor inválido', 400);
  const state = load();
  state.provider = provider;
  state.model = String(body.model || '').trim();
  state.baseUrl = String(body.baseUrl || '').trim();
  state.keys = state.keys || {};
  if (body.clearKey) delete state.keys[provider];
  else if (typeof body.apiKey === 'string' && body.apiKey.trim()) state.keys[provider] = cleanKey(body.apiKey);
  save(state);
  return publicConfig();
}

function resolveProvider(body) {
  const state = load();
  const providerId = String(body.provider || state.provider || 'openai').trim();
  const def = PROVIDERS[providerId];
  if (!def) throw httpError('proveedor inválido', 400);

  const same = providerId === state.provider;
  const stored = (state.keys && state.keys[providerId]) || '';
  const apiKey = typeof body.apiKey === 'string' && body.apiKey.trim() ? cleanKey(body.apiKey) : stored;
  const model = String(body.model || (same ? state.model : '') || def.model || '').trim();
  const baseUrl = String(body.baseUrl || (same ? state.baseUrl : '') || def.baseUrl || '')
    .trim()
    .replace(/\/+$/, '');

  if (!model) throw httpError('modelo requerido', 400);
  if (!baseUrl) throw httpError('URL base requerida', 400);
  if (def.needsKey !== false && !apiKey)
    throw httpError(`falta la API key de ${def.label}; guárdala en la pestaña IA`, 400);
  return { providerId, def, model, baseUrl, apiKey };
}

// Lee los documentos seleccionados (relativos a la raíz AI-DLC) y arma el contexto.
function readSelection(paths) {
  if (!Array.isArray(paths) || !paths.length) throw httpError('selecciona al menos un documento', 400);
  if (paths.length > MAX_FILES) throw httpError(`máximo ${MAX_FILES} documentos por análisis`, 400);

  const files = [];
  let total = 0;
  for (const rel of paths) {
    if (typeof rel !== 'string' || !rel.trim()) continue;
    if (/(^|[\\/])\.env(?:\.|$)/i.test(rel)) throw httpError('archivo .env no permitido', 400);
    const full = resolveSafe(rel);
    if (!full) throw httpError('ruta no permitida: ' + rel, 400);
    const st = statSafe(full);
    if (!st || !st.isFile()) throw httpError('documento no encontrado: ' + rel, 400);
    const ext = path.extname(full).toLowerCase();
    if (!AI_TEXT_EXT.has(ext)) continue;

    let content = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
    let truncated = false;
    if (content.length > MAX_FILE_CHARS) {
      content = content.slice(0, MAX_FILE_CHARS);
      truncated = true;
    }
    const remaining = MAX_TOTAL_CHARS - total;
    if (remaining <= 0) break;
    if (content.length > remaining) {
      content = content.slice(0, remaining);
      truncated = true;
    }
    total += content.length;
    files.push({ rel: rel.split('\\').join('/'), ext: ext.replace(/^\./, '') || 'text', content, truncated });
  }
  if (!files.length) throw httpError('los documentos seleccionados no son de texto analizable', 400);
  return files;
}

function buildUserPrompt(files, prompt) {
  const parts = files.map((f) => {
    const note = f.truncated ? '\n\n[...contenido truncado...]' : '';
    return `### Archivo: ${f.rel}\n\n\`\`\`${f.ext}\n${f.content}${note}\n\`\`\``;
  });
  return `Analiza los siguientes documentos del proyecto.\n\n${parts.join('\n\n')}\n\n---\n\nPetición del usuario:\n${prompt}`;
}

// Parser SSE genérico: entrega cada bloque `data:` como string.
async function readSSE(body, onData) {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  const drain = (flush) => {
    let idx;
    while ((idx = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const lines = chunk.split(/\r?\n/).filter((l) => l.startsWith('data:'));
      if (!lines.length) continue;
      onData(lines.map((l) => l.slice(5).replace(/^ /, '')).join('\n'));
    }
    if (flush && buf.trim()) {
      const lines = buf.split(/\r?\n/).filter((l) => l.startsWith('data:'));
      if (lines.length) onData(lines.map((l) => l.slice(5).replace(/^ /, '')).join('\n'));
      buf = '';
    }
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    drain(false);
  }
  buf += dec.decode();
  drain(true);
}

// Traduce errores HTTP del proveedor a mensajes claros (especialmente claves inválidas).
function providerError(status, text, label) {
  let detail = String(text || '').slice(0, 500);
  try {
    const j = JSON.parse(text);
    const msg = j && ((j.error && j.error.message) || j.message);
    if (msg) detail = String(msg);
  } catch {
    /* respuesta no JSON */
  }
  const authError = /API_KEY_INVALID|API key not valid|invalid api key|unauthorized|invalid credential/i.test(
    String(text),
  );
  if (authError || status === 401) {
    const name = label || 'Proveedor';
    return new Error(
      /gemini|google/i.test(name)
        ? `${name}: la API key no es válida o no tiene habilitada la Generative Language API. Usa una clave de Google AI Studio (empieza por «AIza»), asegúrate de que la API esté activada y vuelve a guardarla en la pestaña IA.`
        : `${name}: la API key no es válida o no tiene permisos (HTTP ${status}). Vuelve a guardarla en la pestaña IA.`,
    );
  }
  if (status === 402) {
    const name = label || 'Proveedor';
    const hint = /gemini|google/i.test(name)
      ? 'La suscripción de la app Gemini no cubre la API: añade créditos de prepago o facturación en Google AI Studio / Google Cloud para el proyecto de la API key.'
      : `Recarga saldo o activa la facturación en el panel de ${name} para la cuenta de la API key.`;
    return new Error(`${name}: la API no tiene créditos o facturación activa (HTTP 402). ${hint}`);
  }
  if (status === 403)
    return new Error(`${label || 'Proveedor'}: acceso denegado (HTTP 403). Revisa la clave y los permisos del modelo.`);
  if (status === 429)
    return new Error(
      `${label || 'Proveedor'}: límite de peticiones alcanzado (HTTP 429). Espera un momento y vuelve a intentar.`,
    );
  if (status >= 500)
    return new Error(
      `${label || 'Proveedor'}: servicio temporalmente no disponible (HTTP ${status}) tras varios reintentos. Prueba de nuevo en unos minutos o cambia de modelo. Detalle: ${detail}`,
    );
  return new Error(`${label || 'Proveedor'} (HTTP ${status}): ${detail}`);
}

// Errores transitorios (saturación/cuota) que conviene reintentar automáticamente.
const TRANSIENT_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRY_ATTEMPTS = 4;

function abortError() {
  const e = new Error('análisis cancelado');
  e.name = 'AbortError';
  return e;
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      cleanup();
      reject(abortError());
    };
    const cleanup = () => {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

// Ejecuta la petición y reintenta con espera exponencial (respeta Retry-After).
async function fetchWithRetry(call, { signal, label, emit } = {}) {
  for (let attempt = 1; ; attempt++) {
    let resp;
    try {
      resp = await call();
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      if (attempt >= RETRY_ATTEMPTS) throw e;
      const waitMs = Math.min(1000 * 2 ** (attempt - 1), 8000);
      if (emit)
        emit({
          type: 'retry',
          attempt,
          waitMs,
          text: `${label}: fallo de red; reintento ${attempt}/${RETRY_ATTEMPTS - 1}.`,
        });
      await delay(waitMs, signal);
      continue;
    }
    if (!TRANSIENT_STATUS.has(resp.status) || attempt >= RETRY_ATTEMPTS) return resp;
    const baseWait = resp.status === 503 ? 3000 : 1000;
    let waitMs = Math.min(baseWait * 2 ** (attempt - 1), 15000);
    const after = Number(resp.headers.get('retry-after'));
    if (Number.isFinite(after) && after > 0) waitMs = Math.min(after * 1000, 15000);
    if (emit) {
      const reason = resp.status === 429 ? 'cuota/límite alcanzado' : 'servicio saturado';
      emit({
        type: 'retry',
        attempt,
        status: resp.status,
        waitMs,
        text: `${label}: ${reason} (HTTP ${resp.status}); reintento ${attempt}/${RETRY_ATTEMPTS - 1} en ${Math.round(waitMs / 1000)}s.`,
      });
    }
    try {
      if (resp.body) await resp.body.cancel();
    } catch {
      /* ignore */
    }
    await delay(waitMs, signal);
  }
}

async function streamOpenAI({ baseUrl, apiKey, model, system, user, history = [], emit, signal, label }) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = 'Bearer ' + apiKey;
  const resp = await fetchWithRetry(
    () =>
      fetch(baseUrl + '/chat/completions', {
        method: 'POST',
        signal,
        headers,
        body: JSON.stringify({
          model,
          stream: true,
          temperature: 0.2,
          messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: user }],
        }),
      }),
    { signal, label, emit },
  );
  if (!resp.ok) throw providerError(resp.status, await resp.text(), label);
  await readSSE(resp.body, (data) => {
    if (data.trim() === '[DONE]') return;
    let j;
    try {
      j = JSON.parse(data);
    } catch {
      return;
    }
    if (j.error) throw new Error(j.error.message || JSON.stringify(j.error));
    const choice = j.choices && j.choices[0];
    const text = choice && choice.delta && choice.delta.content;
    if (typeof text === 'string' && text) emit({ type: 'delta', text });
    if (j.usage) emit({ type: 'usage', usage: j.usage });
  });
}

function geminiSuggestedModel(text, current) {
  const after = String(text).match(/use\s+models\/([A-Za-z0-9._-]+)/i);
  if (after && after[1] !== current) return after[1];
  const all = [...String(text).matchAll(/models\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]).filter((n) => n !== current);
  return all.length ? all[all.length - 1] : '';
}

async function streamGemini({ baseUrl, apiKey, model, system, user, history = [], emit, signal, label }) {
  const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [
      ...history.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      })),
      { role: 'user', parts: [{ text: user }] },
    ],
    generationConfig: { temperature: 0.2 },
  });
  const call = (name) =>
    fetch(`${baseUrl}/models/${encodeURIComponent(name)}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      signal,
      headers,
      body: payload,
    });

  let name = String(model).replace(/^models\//, '');
  let resp = await fetchWithRetry(() => call(name), { signal, label, emit });
  // Si Google retiró el modelo, reintenta con el que la propia API recomienda.
  if (resp.status === 404) {
    const text = await resp.text();
    const suggested = geminiSuggestedModel(text, name);
    if (!suggested) throw providerError(404, text, label);
    name = suggested;
    emit({
      type: 'notice',
      text: `El modelo «${String(model).replace(/^models\//, '')}» ya no está disponible; usando «${name}».`,
      model: name,
    });
    try {
      const st = load();
      if (st.provider === 'gemini') {
        st.model = name;
        save(st);
      }
    } catch {
      /* ignore */
    }
    resp = await fetchWithRetry(() => call(name), { signal, label, emit });
  }
  if (!resp.ok) throw providerError(resp.status, await resp.text(), label);
  await readSSE(resp.body, (data) => {
    if (!data || data.trim() === '[DONE]') return;
    let j;
    try {
      j = JSON.parse(data);
    } catch {
      return;
    }
    if (j.error) throw new Error(j.error.message || JSON.stringify(j.error));
    const cand = j.candidates && j.candidates[0];
    if (cand && cand.content && Array.isArray(cand.content.parts)) {
      const text = cand.content.parts.map((part) => part.text || '').join('');
      if (text) emit({ type: 'delta', text });
    }
    if (j.usageMetadata) emit({ type: 'usage', usage: j.usageMetadata });
  });
}

async function streamAnthropic({ baseUrl, apiKey, model, system, user, history = [], emit, signal, label }) {
  const resp = await fetchWithRetry(
    () =>
      fetch(baseUrl + '/messages', {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          system,
          stream: true,
          messages: [
            ...history.map((turn) => ({ role: turn.role, content: turn.content })),
            { role: 'user', content: user },
          ],
        }),
      }),
    { signal, label, emit },
  );
  if (!resp.ok) throw providerError(resp.status, await resp.text(), label);
  await readSSE(resp.body, (data) => {
    let j;
    try {
      j = JSON.parse(data);
    } catch {
      return;
    }
    if (j.type === 'error') throw new Error((j.error && j.error.message) || 'error del proveedor');
    if (j.type === 'content_block_delta' && j.delta && typeof j.delta.text === 'string') {
      emit({ type: 'delta', text: j.delta.text });
    }
    if (j.type === 'message_delta' && j.usage) emit({ type: 'usage', usage: j.usage });
  });
}

// Lista los modelos que la clave actual puede usar (según el proveedor).
async function listModels() {
  const state = load();
  const provider = state.provider || 'openai';
  const def = PROVIDERS[provider];
  if (!def) throw httpError('proveedor inválido', 400);
  const apiKey = (state.keys && state.keys[provider]) || '';
  const baseUrl = String(state.baseUrl || def.baseUrl || '')
    .trim()
    .replace(/\/+$/, '');
  if (!baseUrl) throw httpError('URL base requerida', 400);
  if (def.needsKey !== false && !apiKey)
    throw httpError(`falta la API key de ${def.label}; guárdala en la pestaña IA`, 400);

  if (def.style === 'gemini') {
    const resp = await fetch(`${baseUrl}/models?pageSize=1000`, { headers: { 'x-goog-api-key': apiKey } });
    if (!resp.ok) throw providerError(resp.status, await resp.text(), def.label);
    const data = await resp.json();
    const models = (data.models || [])
      .filter(
        (m) => !Array.isArray(m.supportedGenerationMethods) || m.supportedGenerationMethods.includes('generateContent'),
      )
      .map((m) => {
        const id = String(m.name || '').replace(/^models\//, '');
        return { id, label: m.displayName || id, description: m.description || '' };
      })
      .filter((m) => m.id);
    return { provider, models };
  }
  if (def.style === 'anthropic') {
    const resp = await fetch(`${baseUrl}/models?limit=1000`, {
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    });
    if (!resp.ok) throw providerError(resp.status, await resp.text(), def.label);
    const data = await resp.json();
    const models = (data.data || [])
      .map((m) => ({ id: m.id, label: m.display_name || m.id, description: '' }))
      .filter((m) => m.id);
    return { provider, models };
  }
  const resp = await fetch(`${baseUrl}/models`, { headers: apiKey ? { Authorization: 'Bearer ' + apiKey } : {} });
  if (!resp.ok) throw providerError(resp.status, await resp.text(), def.label);
  const data = await resp.json();
  const list = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
  const models = list.map((m) => ({ id: m.id || m.name, label: m.name || m.id, description: '' })).filter((m) => m.id);
  return { provider, models };
}

// Valida antes de abrir el stream; después responde por SSE con delta/done/error.
async function analyze(req, res, body) {
  const { providerId, def, model, baseUrl, apiKey } = resolveProvider(body || {});
  const prompt = String((body && body.prompt) || '').trim();
  if (!prompt) throw httpError('escribe una pregunta o instrucción', 400);
  const history = normalizeHistory(body.history);
  const paths = Array.isArray(body.paths) ? body.paths : [];
  const files = paths.length ? readSelection(paths) : [];
  const system = String(body.system || '').trim() || DEFAULT_SYSTEM;
  const user = files.length ? buildUserPrompt(files, prompt) : prompt;

  const controller = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      try {
        controller.abort();
      } catch {
        /* ignore */
      }
    }
  };
  res.on('close', onClose);
  const timeout = setTimeout(() => {
    try {
      controller.abort();
    } catch {
      /* ignore */
    }
  }, 180000);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const emit = (obj) => {
    try {
      res.write(`data: ${JSON.stringify(obj)}\n\n`);
    } catch {
      /* cliente desconectado */
    }
  };

  emit({ type: 'start', provider: providerId, model, files: files.map((f) => f.rel) });
  try {
    const args = { baseUrl, apiKey, model, system, user, history, emit, signal: controller.signal, label: def.label };
    if (def.style === 'anthropic') await streamAnthropic(args);
    else if (def.style === 'gemini') await streamGemini(args);
    else await streamOpenAI(args);
    emit({ type: 'done' });
  } catch (e) {
    if (e && e.name === 'AbortError') emit({ type: 'aborted' });
    else emit({ type: 'error', error: String((e && e.message) || e) });
  } finally {
    clearTimeout(timeout);
    res.removeListener('close', onClose);
    try {
      res.end();
    } catch {
      /* ignore */
    }
  }
}

module.exports = {
  PROVIDERS,
  publicConfig,
  saveConfig,
  analyze,
  listModels,
  normalizeHistory,
  buildUserPrompt,
  readSelection,
};
