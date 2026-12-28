'use strict';
export {};
// Proveedores de IA: catálogo, resolución de configuración de transporte,
// reintentos y streaming de eventos normalizados.
import { httpError } from './ai-context';

export const PROVIDERS = {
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

const TRANSIENT_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRY_ATTEMPTS = 4;

function abortError() {
  const e = new Error('análisis cancelado');
  e.name = 'AbortError';
  return e;
}

function delay(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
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

// Algunos modelos razonadores (p. ej. MiniMax-M3) emiten su cadena de
// pensamiento dentro del contenido con etiquetas <think>...</think>, incluso
// partidas entre fragmentos. Se oculta el bloque para mostrar solo la respuesta.
export function createThinkFilter(emit: (event: object) => void) {
  let inThink = false;
  let buffer = '';
  let thought = '';
  const OPEN = /<think(?:\s[^>]*)?>/i;
  const CLOSE = /<\/think\s*>/i;
  const emitText = (text: string) => {
    if (text) emit({ type: 'delta', text });
  };
  const partialSuffix = (text: string, tag: string): number => {
    const lower = text.toLowerCase();
    for (let length = Math.min(tag.length - 1, text.length); length > 0; length--) {
      if (tag.startsWith(lower.slice(lower.length - length))) return length;
    }
    return 0;
  };
  function push(chunk: string) {
    buffer += chunk;
    while (buffer) {
      if (!inThink) {
        const match = OPEN.exec(buffer);
        if (!match) {
          const keep = partialSuffix(buffer, '<think>');
          emitText(buffer.slice(0, buffer.length - keep));
          buffer = buffer.slice(buffer.length - keep);
          return;
        }
        emitText(buffer.slice(0, match.index));
        buffer = buffer.slice(match.index + match[0].length);
        inThink = true;
        thought = '';
      } else {
        const match = CLOSE.exec(buffer);
        if (!match) {
          const keep = partialSuffix(buffer, '</think>');
          thought += buffer.slice(0, buffer.length - keep);
          buffer = buffer.slice(buffer.length - keep);
          return;
        }
        thought += buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        inThink = false;
        thought = '';
      }
    }
  }
  function flush() {
    if (!buffer) return;
    if (inThink) {
      // Bloque sin cierre: se muestra lo acumulado para no devolver una respuesta vacía.
      emitText(thought + buffer);
      thought = '';
      inThink = false;
    } else {
      emitText(buffer);
    }
    buffer = '';
  }
  return { push, flush };
}

export function createProviderGateway(deps: {
  fetch: typeof globalThis.fetch;
  getState(): Record<string, unknown>;
  saveState(state: unknown): void;
  cleanKey(value: unknown): string;
}) {
  const { fetch, getState, saveState, cleanKey } = deps;

  async function fetchWithRetry(
    call: () => Promise<Response>,
    { signal, label, emit }: { signal?: AbortSignal; label?: string; emit?: (event: object) => void } = {},
  ): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
      let resp: Response;
      try {
        resp = await call();
      } catch (e) {
        if (e && (e as Error).name === 'AbortError') throw e;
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
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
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
    const finalText = createThinkFilter(emit);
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
      if (typeof text === 'string' && text) finalText.push(text);
      if (j.usage) emit({ type: 'usage', usage: j.usage });
    });
    finalText.flush();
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
        const st: any = getState();
        if (st.provider === 'gemini') {
          st.model = name;
          saveState(st);
        }
      } catch {
        /* ignore */
      }
      resp = await fetchWithRetry(() => call(name), { signal, label, emit });
    }
    if (!resp.ok) throw providerError(resp.status, await resp.text(), label);
    const finalText = createThinkFilter(emit);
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
        if (text) finalText.push(text);
      }
      if (j.usageMetadata) emit({ type: 'usage', usage: j.usageMetadata });
    });
    finalText.flush();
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
    const finalText = createThinkFilter(emit);
    await readSSE(resp.body, (data) => {
      let j;
      try {
        j = JSON.parse(data);
      } catch {
        return;
      }
      if (j.type === 'error') throw new Error((j.error && j.error.message) || 'error del proveedor');
      if (j.type === 'content_block_delta' && j.delta && typeof j.delta.text === 'string') {
        finalText.push(j.delta.text);
      }
      if (j.type === 'message_delta' && j.usage) emit({ type: 'usage', usage: j.usage });
    });
    finalText.flush();
  }

  async function stream(args) {
    if (args.def.style === 'anthropic') await streamAnthropic(args);
    else if (args.def.style === 'gemini') await streamGemini(args);
    else await streamOpenAI(args);
  }

  function resolveProvider(body) {
    const state: any = getState();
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

  async function listModels() {
    const state: any = getState();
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
          (m) =>
            !Array.isArray(m.supportedGenerationMethods) || m.supportedGenerationMethods.includes('generateContent'),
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
    const resp = await fetch(`${baseUrl}/models`, {
      headers: apiKey ? { Authorization: 'Bearer ' + apiKey } : {},
    });
    if (!resp.ok) throw providerError(resp.status, await resp.text(), def.label);
    const data = await resp.json();
    const list = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
    const models = list
      .map((m) => ({ id: m.id || m.name, label: m.name || m.id, description: '' }))
      .filter((m) => m.id);
    return { provider, models };
  }

  return { PROVIDERS, resolveProvider, stream, listModels, providerError };
}
