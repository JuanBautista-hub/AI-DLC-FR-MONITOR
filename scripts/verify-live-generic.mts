// Verificación del soporte GENÉRICO de "IA en vivo":
//  - hooks estilo Claude Code traducidos por scripts/live-hook.mjs (cualquier CLI)
//  - eventos crudos por stdin / --send (protocolo HTTP directo)
//  - respaldo universal por cambios en disco (observador del proyecto)
// Uso: npx tsx scripts/verify-live-generic.mts
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5613;
const BASE = `http://127.0.0.1:${PORT}`;
const PROJECT = mkdtempSync(join(tmpdir(), 'aidlc-live-generic-'));
mkdirSync(join(PROJECT, 'aidlc', 'spaces', 'default', 'intents'), { recursive: true });
writeFileSync(join(PROJECT, 'aidlc', 'active-space'), 'default');
delete process.env.AIDLC_NO_WATCH;
delete process.env.AIDLC_NO_LIVE_FS;
delete process.env.AIDLC_LIVE_AGENT;
process.env.PORT = String(PORT);
process.env.PROJECT_ROOT = PROJECT;
process.env.AIDLC_VIEWER_URL = BASE;

const require = createRequire(import.meta.url);
const app = require('../dist/server/app.js');
const HOOK = join(process.cwd(), 'scripts', 'live-hook.mjs');

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(path: string): Promise<any> {
  const response = await fetch(BASE + path);
  if (!response.ok) throw new Error(`${path} -> HTTP ${response.status}`);
  return response.json();
}

async function waitFor<T>(label: string, check: () => Promise<T | false>, timeoutMs = 5000): Promise<T> {
  const started = Date.now();
  let last: unknown = null;
  while (Date.now() - started < timeoutMs) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      last = error;
    }
    await sleep(80);
  }
  throw new Error(`timeout esperando ${label}${last ? ` (${String((last as Error).message || last)})` : ''}`);
}

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(`FALLO: ${message}`);
  console.log(`OK  ${message}`);
}

function runHook(payload: Record<string, unknown>): void {
  const result = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env: { ...process.env, AIDLC_VIEWER_URL: BASE, AIDLC_LIVE_AGENT: 'claude-code' },
  });
  if (result.status !== 0) throw new Error(`live-hook terminó con código ${result.status}: ${result.stderr}`);
  if (result.stdout) throw new Error(`live-hook no debe escribir en stdout: ${result.stdout}`);
}

async function clear(): Promise<void> {
  await fetch(`${BASE}/api/live/clear`, { method: 'POST' });
}

async function main() {
  const server = app.start();
  if (!server.listening) await once(server, 'listening');
  console.log(`visor de prueba en ${BASE} (proyecto ${PROJECT})`);

  const sseEvents: any[] = [];
  const sseRequest = http.get(`${BASE}/api/live/stream`, (res) => {
    res.setEncoding('utf8');
    let buffer = '';
    res.on('data', (chunk: string) => {
      buffer += chunk;
      const frames = buffer.split('\n\n');
      buffer = frames.pop() || '';
      for (const frame of frames) {
        const line = frame.split('\n').find((part) => part.startsWith('data:'));
        if (!line) continue;
        try {
          sseEvents.push(JSON.parse(line.slice(5).trim()));
        } catch {
          /* frame parcial */
        }
      }
    });
  });
  sseRequest.on('error', () => {
    /* se cierra al final */
  });
  await waitFor('snapshot SSE', () => Promise.resolve(sseEvents.some((event) => event.type === 'snapshot')));

  // ---------- 1. Hooks genéricos (forma estándar de Claude Code / Kiro / Codex) ----------
  const session = 'hook-sesion';
  runHook({ hook_event_name: 'UserPromptSubmit', session_id: session, cwd: PROJECT, prompt: 'Agrega una nota' });

  const noteAbs = join(PROJECT, 'nota-live.txt');
  runHook({
    hook_event_name: 'PreToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Write',
    tool_use_id: 'hook-write-1',
    tool_input: { file_path: noteAbs, content: 'hola\nmundo' },
  });
  const running = await waitFor('paso de escritura en curso', async () => {
    const state = await getJson('/api/live');
    const step = state.steps.find((item: any) => item.id === 'hook-write-1');
    return step && step.status === 'running' && step.content === 'hola\nmundo' ? step : false;
  });
  assert(running.path === 'nota-live.txt' && running.operation === 'write', 'hook Write → write en ruta relativa');
  assert(running.label === 'Escribir archivo', 'etiqueta en español para Write');

  runHook({
    hook_event_name: 'PostToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Write',
    tool_use_id: 'hook-write-1',
    tool_input: { file_path: noteAbs, content: 'hola\nmundo' },
    tool_response: 'Archivo escrito',
  });

  runHook({
    hook_event_name: 'PreToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Edit',
    tool_use_id: 'hook-edit-1',
    tool_input: { file_path: noteAbs, old_string: 'hola', new_string: 'hola mundo' },
  });
  runHook({
    hook_event_name: 'PostToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Edit',
    tool_use_id: 'hook-edit-1',
    tool_input: { file_path: noteAbs, old_string: 'hola', new_string: 'hola mundo' },
    tool_response: 'Editado',
  });

  runHook({
    hook_event_name: 'PreToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Bash',
    tool_use_id: 'hook-bash-1',
    tool_input: { command: 'echo hola' },
  });
  runHook({
    hook_event_name: 'PostToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Bash',
    tool_use_id: 'hook-bash-1',
    tool_input: { command: 'echo hola' },
    tool_response: { stdout: 'hola\n', stderr: '', exitCode: 0 },
  });
  runHook({
    hook_event_name: 'PreToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Bash',
    tool_use_id: 'hook-bash-2',
    tool_input: { command: 'false' },
  });
  runHook({
    hook_event_name: 'PostToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Bash',
    tool_use_id: 'hook-bash-2',
    tool_input: { command: 'false' },
    tool_response: { stdout: '', stderr: 'falló', exitCode: 1 },
  });

  runHook({
    hook_event_name: 'PreToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'TodoWrite',
    tool_use_id: 'hook-todo-1',
    tool_input: {
      todos: [
        { content: 'Paso uno', status: 'completed', priority: 'high' },
        { content: 'Paso dos', status: 'in_progress', priority: 'medium' },
      ],
    },
  });
  runHook({
    hook_event_name: 'PostToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'TodoWrite',
    tool_use_id: 'hook-todo-1',
    tool_input: {
      todos: [
        { content: 'Paso uno', status: 'completed', priority: 'high' },
        { content: 'Paso dos', status: 'in_progress', priority: 'medium' },
      ],
    },
    tool_response: 'Plan actualizado',
  });

  // Texto del asistente desde transcript JSONL (best-effort genérico).
  const transcript = join(PROJECT, 'transcript.jsonl');
  writeFileSync(
    transcript,
    JSON.stringify({
      type: 'assistant',
      message: { id: 'msg_tx', role: 'assistant', content: [{ type: 'text', text: 'Hola desde transcript' }] },
    }) + '\n',
  );
  runHook({
    hook_event_name: 'UserPromptSubmit',
    session_id: session,
    cwd: PROJECT,
    prompt: 'Segunda instrucción',
    transcript_path: transcript,
  });

  runHook({ hook_event_name: 'Stop', session_id: session, cwd: PROJECT });

  const state = await waitFor('estado consolidado de hooks', async () => {
    const current = await getJson('/api/live');
    const edit = current.steps.find((item: any) => item.id === 'hook-edit-1');
    const text = current.assistant.find((item: any) => item.messageId === 'msg_tx');
    return edit && edit.status === 'done' && text && !current.session.active ? current : false;
  });
  const write = state.steps.find((item: any) => item.id === 'hook-write-1');
  const edit = state.steps.find((item: any) => item.id === 'hook-edit-1');
  const bash = state.steps.find((item: any) => item.id === 'hook-bash-1');
  const bashError = state.steps.find((item: any) => item.id === 'hook-bash-2');
  assert(write.status === 'done' && write.output === 'Archivo escrito', 'PostToolUse cierra el paso y propaga salida');
  assert(edit.operation === 'edit' && edit.oldString === 'hola' && edit.newString === 'hola mundo', 'Edit genera diff');
  assert(
    bash.operation === 'command' && bash.command === 'echo hola' && bash.output === 'hola',
    'Bash captura comando y salida',
  );
  assert(bashError.status === 'error', 'salida no cero se marca como error');
  assert(
    state.todos.length === 2 && state.todos[0].status === 'completed' && state.todos[1].status === 'in_progress',
    'TodoWrite actualiza el plan de la IA',
  );
  assert(
    state.assistant.some((item: any) => item.text === 'Hola desde transcript'),
    'transcript JSONL aporta el texto del asistente',
  );
  assert(state.session.agent === 'claude-code', 'detecta/etiqueta el agente');
  assert(state.session.status === 'idle', 'Stop deja la sesión inactiva');
  assert(
    state.steps.some((item: any) => item.kind === 'user' && item.text === 'Agrega una nota'),
    'UserPromptSubmit → instrucción',
  );

  // ---------- 2. Protocolo crudo (stdin normalizado + --send) ----------
  await clear();
  const raw = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      type: 'assistant',
      sessionId: 'raw-sesion',
      agent: 'mi-cli',
      messageId: 'raw-m1',
      partId: 'raw-p1',
      text: 'Respuesta directa',
      done: true,
    }),
    encoding: 'utf8',
    env: { ...process.env, AIDLC_VIEWER_URL: BASE },
  });
  assert(raw.status === 0 && raw.stdout === '', 'evento crudo por stdin sin ruido en stdout');
  const send = spawnSync(
    process.execPath,
    [
      HOOK,
      '--send',
      JSON.stringify({ type: 'user', sessionId: 'raw-sesion', agent: 'mi-cli', text: 'Petición directa' }),
    ],
    { encoding: 'utf8', env: { ...process.env, AIDLC_VIEWER_URL: BASE } },
  );
  assert(send.status === 0 && send.stdout === '', '--send publica eventos normalizados');
  const rawState = await waitFor('eventos crudos', async () => {
    const current = await getJson('/api/live');
    return current.assistant.some((item: any) => item.text === 'Respuesta directa') ? current : false;
  });
  assert(rawState.session.agent === 'mi-cli', 'el protocolo crudo acepta cualquier agente');
  assert(
    rawState.steps.some((item: any) => item.text === 'Petición directa'),
    'el protocolo crudo registra instrucciones',
  );

  // ---------- 3. Respaldo universal: cambios en disco de cualquier IA/CLI/editor ----------
  await clear();
  const watched = join(PROJECT, 'watcher-demo.txt');
  writeFileSync(watched, 'primera version');
  const first = await waitFor('cambio en disco detectado', async () => {
    const current = await getJson('/api/live');
    const step = current.steps.find((item: any) => item.agent === 'fs' && item.path === 'watcher-demo.txt');
    return step && step.operation === 'write' && step.content === 'primera version' ? step : false;
  });
  assert(first.status === 'done' && first.label === 'Archivo escrito en disco', 'el observador de disco crea el paso');
  writeFileSync(watched, 'primera version\nsegunda linea');
  const second = await waitFor('edición en disco detectada', async () => {
    const current = await getJson('/api/live');
    const step = current.steps.find(
      (item: any) => item.agent === 'fs' && item.operation === 'edit' && item.path === 'watcher-demo.txt',
    );
    return step && String(step.newString || '').includes('segunda linea') ? step : false;
  });
  assert(String(second.oldString || '').includes('primera version'), 'la edición en disco genera diff mínimo');

  // Deduplicación: si un hook ya reportó la escritura, el observador no la duplica.
  await clear();
  const dedupeAbs = join(PROJECT, 'dedupe-demo.txt');
  runHook({
    hook_event_name: 'PreToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Write',
    tool_use_id: 'dedupe-1',
    tool_input: { file_path: dedupeAbs, content: 'desde agente' },
  });
  runHook({
    hook_event_name: 'PostToolUse',
    session_id: session,
    cwd: PROJECT,
    tool_name: 'Write',
    tool_use_id: 'dedupe-1',
    tool_input: { file_path: dedupeAbs, content: 'desde agente' },
    tool_response: 'ok',
  });
  writeFileSync(dedupeAbs, 'desde agente');
  await sleep(700);
  const dedupeState = await getJson('/api/live');
  const dedupeSteps = dedupeState.steps.filter((item: any) => item.path === 'dedupe-demo.txt');
  assert(
    dedupeSteps.length === 1 && dedupeSteps[0].agent !== 'fs',
    'el observador no duplica escrituras ya reportadas',
  );

  // ---------- 4. SSE incremental ----------
  const types = new Set(sseEvents.map((event) => event.type));
  for (const type of ['snapshot', 'step', 'assistant', 'todos', 'session']) {
    assert(types.has(type), `SSE emite eventos de tipo "${type}"`);
  }

  sseRequest.destroy();
  console.log('\nFACTIBLE: hooks genéricos, protocolo crudo y observador de disco funcionan de extremo a extremo.');
  server.closeAllConnections?.();
  server.close();
  rmSync(PROJECT, { recursive: true, force: true });
  process.exit(0);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  rmSync(PROJECT, { recursive: true, force: true });
  process.exit(1);
});
