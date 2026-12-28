// Verificación de factibilidad del puente "IA en vivo":
// arranca el visor en un puerto de prueba, carga el plugin real de opencode
// (.opencode/plugin/ai-live-monitor.ts) y simula sus hooks con los mismos
// eventos que emite opencode. Comprueba la instantánea (/api/live) y el flujo SSE.
// Uso: npx tsx scripts/verify-live-bridge.mts
import http from 'node:http';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5611;
const BASE = `http://127.0.0.1:${PORT}`;
const PROJECT = mkdtempSync(join(tmpdir(), 'aidlc-live-bridge-'));
mkdirSync(join(PROJECT, 'aidlc', 'spaces', 'default', 'intents'), { recursive: true });
writeFileSync(join(PROJECT, 'aidlc', 'active-space'), 'default');
delete process.env.AIDLC_NO_WATCH;
process.env.PORT = String(PORT);
process.env.PROJECT_ROOT = PROJECT;
process.env.AIDLC_VIEWER_URL = BASE;

const require = createRequire(import.meta.url);
const app = require('../dist/server/app.js');

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(path: string): Promise<any> {
  const response = await fetch(BASE + path);
  if (!response.ok) throw new Error(`${path} -> HTTP ${response.status}`);
  return response.json();
}

async function waitFor<T>(label: string, check: () => Promise<T | false>, timeoutMs = 4000): Promise<T> {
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

async function main() {
  const server = app.start();
  if (!server.listening) await once(server, 'listening');
  console.log(`visor de prueba en ${BASE}`);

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
          /* frame parcial ignorado */
        }
      }
    });
  });
  sseRequest.on('error', () => {
    /* se cierra al final */
  });

  await waitFor('snapshot SSE', () =>
    Promise.resolve(sseEvents.some((event) => event.type === 'snapshot') ? true : false),
  );

  // Carga del plugin real tal como lo haría opencode (export default.server(ctx)).
  const pluginModule = await import('../.opencode/plugin/ai-live-monitor.ts');
  const plugin = pluginModule.default;
  assert(plugin && plugin.id === 'ai-live-monitor', 'el plugin exporta id "ai-live-monitor"');
  assert(typeof plugin.server === 'function', 'el plugin expone server(ctx) para opencode 1.x');
  const hooks: Record<string, (...args: any[]) => Promise<void>> = await plugin.server({ directory: PROJECT });
  assert(typeof hooks['tool.execute.before'] === 'function', 'hook tool.execute.before disponible');
  assert(typeof hooks['tool.execute.after'] === 'function', 'hook tool.execute.after disponible');
  assert(typeof hooks['chat.message'] === 'function', 'hook chat.message disponible');
  assert(typeof hooks.event === 'function', 'hook event disponible');

  const sessionId = 'sesion-verificacion';
  const filePath = 'src/verificacion-live.ts';
  const fullContent = 'linea 1\nlinea 2\nlinea 3';

  // 1. Mensaje del usuario + sesión ocupada
  await hooks['chat.message'](
    { sessionID: sessionId, agent: 'opencode' },
    { parts: [{ type: 'text', text: 'Crea el archivo de verificación' }] },
  );
  await hooks.event({
    event: { type: 'session.status', properties: { sessionID: sessionId, status: { type: 'busy' } } },
  });

  // 2. Argumentos de herramienta en streaming (part pending con JSON parcial)
  await hooks.event({
    event: {
      type: 'message.part.updated',
      properties: {
        part: {
          id: 'part-tool-1',
          messageID: 'msg-tool-1',
          sessionID: sessionId,
          type: 'tool',
          callID: 'call-write-1',
          tool: 'write',
          state: {
            status: 'pending',
            input: { filePath },
            raw: JSON.stringify({ filePath, content: 'linea 1\nlinea 2' }),
          },
        },
      },
    },
  });

  const partial = await waitFor('escritura parcial visible', async () => {
    const state = await getJson('/api/live');
    const step = state.steps.find((item: any) => item.id === 'call-write-1');
    return step && step.status === 'running' && step.content === 'linea 1\nlinea 2' ? step : false;
  });
  assert(
    partial.operation === 'write' && partial.path === filePath,
    'detecta operación y ruta desde el streaming parcial',
  );
  assert(partial.label === 'Escribir archivo', 'etiqueta en español para la herramienta write');

  // 3. La herramienta arranca con el contenido completo y termina
  await hooks['tool.execute.before'](
    { tool: 'write', sessionID: sessionId, callID: 'call-write-1' },
    { args: { filePath, content: fullContent } },
  );
  await hooks['tool.execute.after'](
    { tool: 'write', sessionID: sessionId, callID: 'call-write-1', args: { filePath, content: fullContent } },
    { title: filePath, output: 'Archivo escrito' },
  );

  const finished = await waitFor('escritura completada', async () => {
    const state = await getJson('/api/live');
    const step = state.steps.find((item: any) => item.id === 'call-write-1');
    return step && step.status === 'done' && step.content === fullContent ? step : false;
  });
  assert(typeof finished.durationMs === 'number', 'calcula la duración del paso al terminar');
  assert(finished.output === 'Archivo escrito', 'propaga la salida de tool.execute.after');

  // 4. Texto del asistente (part text + delta + cierre)
  const textPart = {
    id: 'part-text-1',
    messageID: 'msg-text-1',
    sessionID: sessionId,
    type: 'text',
    text: 'Hola',
  };
  await hooks.event({ event: { type: 'message.part.updated', properties: { part: textPart } } });
  await hooks.event({
    event: {
      type: 'message.part.delta',
      properties: {
        sessionID: sessionId,
        messageID: 'msg-text-1',
        partID: 'part-text-1',
        field: 'text',
        delta: ' mundo',
      },
    },
  });
  await hooks.event({
    event: {
      type: 'message.part.updated',
      properties: { part: { ...textPart, text: 'Hola mundo', time: { start: 1, end: 2 } } },
    },
  });

  // 5. Plan (todos) y fin de sesión
  await hooks.event({
    event: {
      type: 'todo.updated',
      properties: {
        sessionID: sessionId,
        todos: [
          { content: 'Crear archivo', status: 'completed', priority: 'high' },
          { content: 'Verificar', status: 'in_progress', priority: 'medium' },
        ],
      },
    },
  });
  await hooks.event({ event: { type: 'session.idle', properties: { sessionID: sessionId } } });

  const state = await waitFor('estado final consolidado', async () => {
    const current = await getJson('/api/live');
    const assistant = current.assistant.find((item: any) => item.id === 'msg-text-1:part-text-1');
    return assistant && assistant.text === 'Hola mundo' && !assistant.streaming && !current.session.active
      ? current
      : false;
  });
  assert(state.session.agent === 'opencode', 'registra el agente de la sesión');
  assert(state.session.status === 'idle', 'la sesión vuelve a idle al recibir session.idle');
  assert(state.todos.length === 2 && state.todos[0].status === 'completed', 'normaliza el plan de la IA');
  assert(
    state.files.some((file: any) => file.path === filePath),
    'la instantánea resume los archivos tocados',
  );

  // 6. Flujo SSE incremental
  const types = new Set(sseEvents.map((event) => event.type));
  for (const type of ['snapshot', 'step', 'assistant', 'todos', 'session']) {
    assert(types.has(type), `SSE emite eventos de tipo "${type}"`);
  }
  const stepEvents = sseEvents.filter((event) => event.type === 'step' && event.step.id === 'call-write-1');
  assert(stepEvents.length >= 3, `SSE envía actualizaciones incrementales del paso (${stepEvents.length})`);

  // 7. El visor sigue limpio tras clear
  await fetch(`${BASE}/api/live/clear`, { method: 'POST' });
  await waitFor('limpieza', async () => {
    const current = await getJson('/api/live');
    return current.steps.length === 0 ? true : false;
  });
  assert(true, 'POST /api/live/clear reinicia el estado');

  sseRequest.destroy();
  console.log('\nFACTIBLE: el puente plugin -> ingesta -> SSE -> estado funciona de extremo a extremo.');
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
