#!/usr/bin/env node
// Puente genérico de hooks -> visor "IA en vivo".
// Sirve para cualquier CLI/IA con hooks: lee el JSON del hook por stdin (forma
// estándar: hook_event_name, session_id, cwd, tool_name, tool_input, ...) o un
// evento ya normalizado, y lo publica en POST /api/live/ingest. También acepta
// `--send '<json>'` o `--send-file <ruta>` para integraciones manuales.
// NUNCA escribe en stdout (los hooks pueden interpretarlo) y nunca falla el
// comando del agente: los errores solo se registran en stderr con AIDLC_LIVE_DEBUG=1.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_URL = 'http://127.0.0.1:5600';
const MAX_CONTENT = 280000;
const MAX_PATCH = 200000;
const MAX_OUTPUT = 24000;
const MAX_ASSISTANT = 200000;

const TOOL_ALIASES = {
  write: 'write',
  edit: 'edit',
  multiedit: 'edit',
  notebookedit: 'edit',
  applypatch: 'apply_patch',
  patch: 'apply_patch',
  bash: 'bash',
  shell: 'bash',
  execcommand: 'bash',
  read: 'read',
  readfile: 'read',
  grep: 'grep',
  glob: 'glob',
  ls: 'list',
  list: 'list',
  task: 'task',
  agent: 'task',
  subagent: 'task',
  todowrite: 'todowrite',
  webfetch: 'webfetch',
  websearch: 'websearch',
};

function debug(message) {
  if (process.env.AIDLC_LIVE_DEBUG === '1') {
    try {
      process.stderr.write(`[live-hook] ${message}\n`);
    } catch {
      /* ignore */
    }
  }
}

function limit(value, max) {
  const text = typeof value === 'string' ? value : value == null ? '' : String(value);
  return text.length > max ? text.slice(0, max) + '\n… [truncado]' : text;
}

function keyLimit(key) {
  if (key === 'content') return MAX_CONTENT;
  if (/patch/i.test(key)) return MAX_PATCH;
  if (/command/i.test(key)) return 16000;
  return 8000;
}

function sanitize(value, depth = 0) {
  if (Array.isArray(value)) {
    return depth >= 3 ? `[${value.length} elementos]` : value.slice(0, 60).map((item) => sanitize(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    if (depth >= 4) return '[objeto]';
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = typeof item === 'string' ? limit(item, keyLimit(key)) : sanitize(item, depth + 1);
    }
    return out;
  }
  return value;
}

function prepareInput(tool, input) {
  const source = input && typeof input === 'object' ? input : {};
  if (
    tool === 'edit' &&
    Array.isArray(source.edits) &&
    source.oldString === undefined &&
    source.old_string === undefined
  ) {
    const edits = source.edits.filter((item) => item && typeof item === 'object');
    const oldString = edits.map((item) => String(item.old_string ?? item.oldString ?? '')).join('\n');
    const newString = edits.map((item) => String(item.new_string ?? item.newString ?? '')).join('\n');
    return sanitize({ ...source, oldString, newString });
  }
  return sanitize(source);
}

function normalizeTool(name) {
  const raw = String(name || '').trim();
  const key = raw.toLowerCase().replace(/[\s_-]/g, '');
  return TOOL_ALIASES[key] || raw.toLowerCase() || 'tool';
}

function detectAgent() {
  const env = process.env;
  if (env.AIDLC_LIVE_AGENT) return env.AIDLC_LIVE_AGENT;
  if (env.CLAUDECODE || env.CLAUDE_CODE_ENTRYPOINT || env.CLAUDE_PROJECT_DIR) return 'claude-code';
  if (env.CODEX_HOME || env.CODEX_SANDBOX || env.CODEX_MANAGED_BY_NPM) return 'codex';
  if (env.KIRO_HOME || env.KIRO_SESSION) return 'kiro';
  if (env.GEMINI_CLI || env.GEMINI_HOME) return 'gemini-cli';
  if (env.AIDLC_HARNESS_NAME) return String(env.AIDLC_HARNESS_NAME);
  return 'cli';
}

function callIdFor(payload, tool, input) {
  const explicit = payload.tool_use_id || payload.toolUseId || payload.call_id || payload.callId || payload.callID;
  if (explicit) return String(explicit);
  const key = `${payload.session_id || ''}|${tool}|${JSON.stringify(input || {})}`;
  return 'hook-' + createHash('sha1').update(key).digest('hex').slice(0, 14);
}

function toolResult(response) {
  let status = 'done';
  let error = '';
  let text = '';
  if (typeof response === 'string') {
    text = response;
  } else if (Array.isArray(response)) {
    text = response
      .map((block) => (block && typeof block.text === 'string' ? block.text : ''))
      .filter(Boolean)
      .join('\n');
    if (!text) {
      try {
        text = JSON.stringify(response);
      } catch {
        text = '';
      }
    }
  } else if (response && typeof response === 'object') {
    if (response.is_error === true || response.isError === true || response.interrupted === true || response.error) {
      status = 'error';
      error = typeof response.error === 'string' ? response.error : 'La herramienta terminó con error';
    }
    const exit = response.exitCode ?? response.exit_code ?? response.code;
    if (typeof exit === 'number' && exit !== 0) {
      status = 'error';
      error = error || `Código de salida ${exit}`;
    }
    const pieces = [];
    for (const key of ['stdout', 'stderr', 'output', 'text']) {
      if (typeof response[key] === 'string' && response[key]) pieces.push(response[key]);
    }
    if (typeof response.content === 'string') pieces.push(response.content);
    if (Array.isArray(response.content)) {
      for (const block of response.content) {
        if (block && typeof block.text === 'string') pieces.push(block.text);
      }
    }
    text = pieces.join('\n').trim();
    if (!text) {
      try {
        text = JSON.stringify(response);
      } catch {
        text = '';
      }
    }
  } else if (response !== undefined && response !== null) {
    text = String(response);
  }
  return { status, output: limit(text, MAX_OUTPUT), error: error ? limit(error, 2000) : '' };
}

function normalizeTodos(todos) {
  if (!Array.isArray(todos)) return [];
  return todos.slice(0, 60).map((item) => {
    const todo = item && typeof item === 'object' ? item : {};
    return {
      content: limit(todo.content == null ? '' : todo.content, 400),
      status: String(todo.status || 'pending'),
      priority: todo.priority ? String(todo.priority) : '',
    };
  });
}

// ---- Lectura opcional del transcript JSONL (texto del asistente) ----
function transcriptStatePath(transcript) {
  const hash = createHash('sha1').update(transcript).digest('hex').slice(0, 16);
  return join(tmpdir(), `aidlc-live-transcript-${hash}.json`);
}

function assistantBlocks(entry) {
  if (!entry || entry.type !== 'assistant') return [];
  const message = entry.message && typeof entry.message === 'object' ? entry.message : {};
  const content = message.content;
  const messageId = String(message.id || entry.uuid || entry.id || '');
  const blocks = [];
  if (typeof content === 'string') {
    if (content.trim()) blocks.push({ messageId, index: 0, text: content });
    return blocks;
  }
  if (!Array.isArray(content)) return [];
  content.forEach((part, index) => {
    if (!part || part.type !== 'text') return;
    const text = typeof part.text === 'string' ? part.text : '';
    if (text.trim()) blocks.push({ messageId, index, text });
  });
  return blocks;
}

function flushTranscript(transcriptPath, sessionId, agent, root, lineBase) {
  const events = [];
  try {
    if (typeof transcriptPath !== 'string' || !transcriptPath || !existsSync(transcriptPath)) return events;
    const statePath = transcriptStatePath(transcriptPath);
    let state = { offset: 0 };
    try {
      const saved = JSON.parse(readFileSync(statePath, 'utf8'));
      if (saved && typeof saved.offset === 'number') state = saved;
    } catch {
      /* sin cursor previo */
    }
    const size = statSync(transcriptPath).size;
    if (size < state.offset) state.offset = 0;
    if (size <= state.offset) return events;
    let chunk = '';
    const fd = openSync(transcriptPath, 'r');
    try {
      const length = size - state.offset;
      const buffer = Buffer.alloc(length);
      const read = readSync(fd, buffer, 0, length, state.offset);
      chunk = buffer.subarray(0, read).toString('utf8');
    } finally {
      closeSync(fd);
    }
    const lastBreak = chunk.lastIndexOf('\n');
    if (lastBreak < 0) return events;
    const complete = chunk.slice(0, lastBreak + 1);
    state.offset += Buffer.byteLength(complete, 'utf8');
    try {
      writeFileSync(statePath, JSON.stringify(state));
    } catch {
      /* el cursor es best-effort */
    }
    const endOffset = state.offset;
    let lineIndex = lineBase || 0;
    for (const line of complete.split('\n')) {
      if (!line.trim()) continue;
      lineIndex++;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      for (const block of assistantBlocks(entry)) {
        events.push({
          type: 'assistant',
          sessionId,
          agent,
          ...(root ? { root } : {}),
          messageId: block.messageId || `transcript-${endOffset}-${lineIndex}`,
          partId: `transcript-${block.index}`,
          text: limit(block.text, MAX_ASSISTANT),
          done: true,
        });
      }
    }
  } catch (error) {
    debug(`transcript: ${String(error?.message || error)}`);
  }
  return events;
}

function translateHook(payload, defaultAgent) {
  const name = String(payload.hook_event_name || '');
  const sessionId = String(payload.session_id || payload.sessionId || '');
  const agent = String(payload.agent || payload.agent_type || defaultAgent || 'cli');
  const root = typeof payload.cwd === 'string' ? payload.cwd : '';
  const base = { sessionId, agent, ...(root ? { root } : {}) };
  const transcript = typeof payload.transcript_path === 'string' ? payload.transcript_path : '';
  const tool = normalizeTool(payload.tool_name || payload.toolName || payload.tool || '');
  const rawInput = payload.tool_input || payload.toolInput || payload.args || {};
  const input = prepareInput(tool, rawInput);
  const callId = callIdFor(payload, tool, rawInput);
  const events = [];

  if (name === 'UserPromptSubmit') {
    const text =
      typeof payload.prompt === 'string' ? payload.prompt : typeof payload.text === 'string' ? payload.text : '';
    if (text.trim()) events.push({ type: 'user', ...base, text: limit(text, 8000) });
    events.push(...flushTranscript(transcript, sessionId, agent, root, 0));
    return events;
  }
  if (name === 'PreToolUse') {
    events.push(...flushTranscript(transcript, sessionId, agent, root, 0));
    events.push({ type: 'tool.before', ...base, callId, tool, args: input });
    if (tool === 'todowrite' && Array.isArray(rawInput.todos)) {
      events.push({ type: 'todo', ...base, todos: normalizeTodos(rawInput.todos) });
    }
    return events;
  }
  if (name === 'PostToolUse') {
    events.push(...flushTranscript(transcript, sessionId, agent, root, 0));
    const result = toolResult(payload.tool_response ?? payload.toolResponse ?? payload.result);
    events.push({
      type: 'tool.after',
      ...base,
      callId,
      tool,
      args: input,
      status: result.status,
      output: result.output,
      ...(result.error ? { error: result.error } : {}),
    });
    return events;
  }
  if (name === 'Stop' || name === 'SessionEnd' || name === 'SessionEnded') {
    events.push(...flushTranscript(transcript, sessionId, agent, root, 0));
    events.push({ type: 'session', ...base, status: 'idle' });
    return events;
  }
  // SessionStart, Notification, SubagentStop, PreCompact, etc.: sin evento directo.
  return events;
}

async function readStdin() {
  return new Promise((resolve) => {
    try {
      if (process.stdin.isTTY) return resolve('');
    } catch {
      return resolve('');
    }
    let data = '';
    const finish = () => resolve(data);
    const timer = setTimeout(finish, 5000);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2000000) data = data.slice(0, 2000000);
    });
    process.stdin.on('end', () => {
      clearTimeout(timer);
      finish();
    });
    process.stdin.on('error', () => {
      clearTimeout(timer);
      finish();
    });
  });
}

async function postEvents(events, baseUrl) {
  if (!events.length) return;
  const url = `${String(baseUrl || DEFAULT_URL).replace(/\/+$/, '')}/api/live/ingest`;
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(events.length === 1 ? events[0] : events),
  };
  try {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      init.signal = AbortSignal.timeout(1200);
    }
  } catch {
    /* sin timeout disponible */
  }
  try {
    const response = await fetch(url, init);
    if (!response.ok) debug(`ingesta respondió HTTP ${response.status}`);
  } catch (error) {
    debug(`visor no disponible: ${String(error?.message || error)}`);
  }
}

async function main() {
  const argv = process.argv.slice(2);
  let baseUrl = process.env.AIDLC_VIEWER_URL || DEFAULT_URL;
  let agentOverride = process.env.AIDLC_LIVE_AGENT || '';
  let sendPayload = null;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--url') baseUrl = argv[++index] || baseUrl;
    else if (arg === '--agent') agentOverride = argv[++index] || agentOverride;
    else if (arg === '--send') sendPayload = argv[++index] ?? '';
    else if (arg === '--send-file') {
      try {
        sendPayload = readFileSync(argv[++index], 'utf8');
      } catch {
        sendPayload = '';
      }
    }
  }
  let text = sendPayload === null ? await readStdin() : sendPayload;
  text = String(text || '')
    .replace(/^\uFEFF/, '')
    .trim();
  if (!text) return;
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    debug('JSON inválido en la entrada');
    return;
  }
  let events;
  if (parsed && !Array.isArray(parsed) && typeof parsed.hook_event_name === 'string') {
    events = translateHook(parsed, agentOverride || detectAgent());
  } else if (Array.isArray(parsed)) {
    events = parsed;
  } else if (parsed && typeof parsed.type === 'string') {
    events = [parsed];
  } else {
    debug('entrada no reconocida');
    return;
  }
  await postEvents(
    events.filter((event) => event && typeof event === 'object'),
    baseUrl,
  );
}

main()
  .catch((error) => debug(String(error?.stack || error)))
  .finally(() => process.exit(0));
