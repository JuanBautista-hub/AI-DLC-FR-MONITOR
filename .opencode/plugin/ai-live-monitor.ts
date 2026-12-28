// ai-live-monitor.ts — puente opcional entre opencode y el visor AI-DLC.
// Envía en tiempo real al visor (POST /api/live/ingest) cada paso ejecutado,
// el contenido que el agente escribe y el texto/plan de la sesión, para que la
// vista "IA en vivo" lo muestre sin recargar. Si el visor está apagado los
// envíos fallan en silencio y nunca bloquean las herramientas del agente.

const VIEWER_URL = (process.env.AIDLC_VIEWER_URL || 'http://127.0.0.1:5600').replace(/\/+$/, '');
const INGEST_URL = `${VIEWER_URL}/api/live/ingest`;

const MAX_CONTENT = 280000;
const MAX_RAW = 180000;
const MAX_OUTPUT = 24000;
const MAX_ASSISTANT_TEXT = 200000;

function limit(value: unknown, max: number): string {
  const text = typeof value === 'string' ? value : value == null ? '' : String(value);
  return text.length > max ? text.slice(0, max) + '\n… [truncado]' : text;
}

function capForKey(key: string, value: string): number {
  if (key === 'content') return MAX_CONTENT;
  if (key === 'patchText' || key === 'patch') return 200000;
  if (key === 'command') return 8000;
  if (/output/i.test(key)) return MAX_OUTPUT;
  return 16000;
}

function sanitize(value: unknown, depth = 0): unknown {
  if (Array.isArray(value)) {
    return depth >= 3 ? `[${value.length} elementos]` : value.slice(0, 60).map((item) => sanitize(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    if (depth >= 4) return '[objeto]';
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = typeof item === 'string' ? limit(item, capForKey(key, item)) : sanitize(item, depth + 1);
    }
    return out;
  }
  return value;
}

function sanitizeToolState(state: unknown, tool = ''): Record<string, unknown> {
  const source = state && typeof state === 'object' ? (state as Record<string, unknown>) : {};
  const status = typeof source.status === 'string' ? source.status : '';
  const out: Record<string, unknown> = { status };
  const input =
    source.input && typeof source.input === 'object' ? (source.input as Record<string, unknown>) : undefined;
  if (input) out.input = sanitize(input);
  const hasTarget =
    !!input &&
    ['filePath', 'file_path', 'path', 'patchText', 'patch', 'content', 'command', 'url'].some((key) => key in input);
  const editingTool = tool === 'write' || tool === 'edit' || tool === 'apply_patch' || tool === 'patch';
  const hasEditPayload =
    !!input &&
    ['content', 'newString', 'oldString', 'patchText', 'patch'].some(
      (key) => typeof input[key] === 'string' && String(input[key]).length > 0,
    );
  // Mientras la herramienta de escritura está pendiente, el JSON crudo trae el
  // contenido parcial aunque `input` ya nombre el archivo: se reenvía para
  // mostrar el texto creciendo en tiempo real.
  const wantsRaw =
    typeof source.raw === 'string' &&
    source.raw !== '' &&
    (!hasTarget || (editingTool && status === 'pending' && !hasEditPayload));
  if (wantsRaw) out.raw = limit(source.raw, MAX_RAW);
  if (typeof source.output === 'string') out.output = limit(source.output, MAX_OUTPUT);
  if (typeof source.title === 'string') out.title = limit(source.title, 300);
  if (typeof source.error === 'string') out.error = limit(source.error, 2000);
  return out;
}

function send(payload: Record<string, unknown>): void {
  try {
    const body = JSON.stringify(payload);
    const init: RequestInit = { method: 'POST', headers: { 'content-type': 'application/json' }, body };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      init.signal = AbortSignal.timeout(1500);
    }
    void fetch(INGEST_URL, init).catch(() => {
      /* el visor no está levantado */
    });
  } catch {
    /* nunca romper la herramienta del agente */
  }
}

type Post = (payload: Record<string, unknown>) => void;

function forwardEvent(event: unknown, agents: Map<string, string>, post: Post): void {
  if (!event || typeof event !== 'object') return;
  const source = event as { type?: unknown; properties?: Record<string, unknown> };
  const type = String(source.type || '');
  const props = (source.properties && typeof source.properties === 'object' ? source.properties : {}) as Record<
    string,
    any
  >;

  if (type === 'message.part.updated') {
    const part = (props.part && typeof props.part === 'object' ? props.part : {}) as Record<string, any>;
    if (part.type === 'text' && !part.synthetic) {
      post({
        type: 'assistant',
        sessionId: part.sessionID || props.sessionID || '',
        messageId: part.messageID || props.messageID || '',
        partId: part.id || '',
        text: typeof part.text === 'string' ? limit(part.text, MAX_ASSISTANT_TEXT) : undefined,
        delta: typeof props.delta === 'string' ? limit(props.delta, 8000) : undefined,
        done: !!(part.time && part.time.end),
      });
    } else if (part.type === 'tool') {
      const sessionId = String(part.sessionID || props.sessionID || '');
      post({
        type: 'tool.part',
        sessionId,
        callId: part.callID || part.id || '',
        tool: part.tool || '',
        agent: agents.get(sessionId) || '',
        state: sanitizeToolState(part.state, String(part.tool || '')),
      });
    }
    return;
  }

  if (type === 'message.part.delta') {
    if (props.field && props.field !== 'text') return;
    post({
      type: 'assistant',
      sessionId: props.sessionID || '',
      messageId: props.messageID || '',
      partId: props.partID || props.partId || '',
      delta: typeof props.delta === 'string' ? limit(props.delta, 8000) : '',
    });
    return;
  }

  if (type === 'todo.updated') {
    const list = Array.isArray(props.todos) ? props.todos : [];
    post({
      type: 'todo',
      sessionId: props.sessionID || '',
      todos: list.slice(0, 60).map((item: any) => ({
        content: limit(item && item.content, 400),
        status: String((item && item.status) || 'pending'),
        priority: item && item.priority ? String(item.priority) : '',
      })),
    });
    return;
  }

  if (type === 'session.status') {
    const raw = props.status;
    const state = typeof raw === 'string' ? raw : raw && typeof raw === 'object' ? String((raw as any).type || '') : '';
    if (!state) return;
    post({
      type: 'session',
      sessionId: props.sessionID || '',
      status: state === 'idle' ? 'idle' : state === 'error' ? 'error' : 'busy',
    });
    return;
  }

  if (type === 'session.idle') {
    post({ type: 'session', sessionId: props.sessionID || '', status: 'idle' });
    return;
  }

  if (type === 'session.error') {
    const error = props.error;
    const message = (error && (error.name || (error.data && error.data.message))) || 'error';
    post({ type: 'session', sessionId: props.sessionID || '', status: 'error', error: limit(message, 400) });
  }
}

async function createBridge(ctx: { directory?: string }): Promise<Record<string, unknown>> {
  const agents = new Map<string, string>();
  const root = typeof ctx?.directory === 'string' && ctx.directory ? ctx.directory : '';
  const post: Post = (payload) => send(root ? { ...payload, root } : payload);

  return {
    'chat.message': async (
      input: { sessionID: string; agent?: string },
      output: { parts?: Array<{ type?: string; text?: string; synthetic?: boolean }> },
    ) => {
      try {
        if (input?.agent) agents.set(input.sessionID, input.agent);
        const parts = Array.isArray(output?.parts) ? output.parts : [];
        const text = parts
          .filter((part) => part && part.type === 'text' && !part.synthetic)
          .map((part) => String(part.text || ''))
          .join('\n')
          .trim();
        if (!text) return;
        post({
          type: 'user',
          sessionId: input.sessionID,
          agent: input.agent || agents.get(input.sessionID) || '',
          text: limit(text, 8000),
        });
      } catch {
        /* ignore */
      }
    },

    'tool.execute.before': async (
      input: { tool: string; sessionID: string; callID: string; agent?: string },
      output: { args?: Record<string, unknown> },
    ) => {
      try {
        const agent = input.agent || agents.get(input.sessionID) || '';
        if (agent) agents.set(input.sessionID, agent);
        post({
          type: 'tool.before',
          sessionId: input.sessionID,
          callId: input.callID,
          tool: input.tool,
          agent,
          args: sanitize(output?.args || {}),
        });
      } catch {
        /* ignore */
      }
    },

    'tool.execute.after': async (
      input: { tool: string; sessionID: string; callID: string; args?: Record<string, unknown> },
      output?: { title?: string; output?: string },
    ) => {
      try {
        post({
          type: 'tool.after',
          sessionId: input.sessionID,
          callId: input.callID,
          tool: input.tool,
          agent: agents.get(input.sessionID) || '',
          status: 'done',
          title: typeof output?.title === 'string' ? limit(output.title, 300) : '',
          output: typeof output?.output === 'string' ? limit(output.output, MAX_OUTPUT) : '',
          args: sanitize(input.args || {}),
        });
      } catch {
        /* ignore */
      }
    },

    event: async ({ event }: { event: unknown }) => {
      try {
        forwardEvent(event, agents, post);
      } catch {
        /* ignore */
      }
    },
  };
}

export default {
  id: 'ai-live-monitor',
  server: createBridge,
};
