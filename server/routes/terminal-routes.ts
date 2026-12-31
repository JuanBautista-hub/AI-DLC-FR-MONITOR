'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';
const path = require('path');

interface TerminalPort {
  info(): unknown;
  getBuffer(): unknown;
  getFiles(): unknown;
  start(options: unknown): unknown | Promise<unknown>;
  write(data: unknown): unknown;
  resize(cols: unknown, rows: unknown): unknown;
  stop(): unknown | Promise<unknown>;
}

interface LauncherDecision {
  ok: boolean;
  command: string;
}

interface LauncherPolicyPort {
  validateLauncher(value: unknown): LauncherDecision;
}

interface MetricsPort {
  sample(): unknown;
}

interface ContextPort {
  read(): unknown;
}

interface ProblemDefinition {
  type: string;
  title: string;
  detail: string;
}

const PROBLEMS: Record<string, ProblemDefinition> = {
  origin: {
    type: '/problems/origin-not-allowed',
    title: 'Origen no permitido',
    detail: 'La petición no procede del mismo origen que el visor.',
  },
  forbidden: {
    type: '/problems/forbidden',
    title: 'Acceso denegado',
    detail: 'No autorizado para esta operación.',
  },
  invalidRequest: {
    type: '/problems/invalid-request',
    title: 'Solicitud no válida',
    detail: 'El cuerpo de la petición no es un JSON válido o supera el límite permitido.',
  },
  invalidInput: {
    type: '/problems/invalid-request',
    title: 'Solicitud no válida',
    detail: 'El campo data debe ser una cadena de texto.',
  },
  launcherNotAllowed: {
    type: '/problems/launcher-not-allowed',
    title: 'Lanzador no permitido',
    detail: 'No se puede iniciar la sesión: el lanzador seleccionado no está permitido.',
  },
  cwdOutside: {
    type: '/problems/invalid-request',
    title: 'Solicitud no válida',
    detail: 'El directorio de trabajo debe estar dentro del proyecto.',
  },
  conflict: {
    type: '/problems/no-session',
    title: 'Sin sesión activa',
    detail: 'No hay una sesión de terminal activa.',
  },
  ptyUnavailable: {
    type: '/problems/terminal-unavailable',
    title: 'Terminal no disponible',
    detail: 'La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.',
  },
  stopFailed: {
    type: '/problems/internal-error',
    title: 'Error interno',
    detail: 'No se pudo cerrar la sesión de terminal.',
  },
  internal: {
    type: '/problems/internal-error',
    title: 'Error interno',
    detail: 'No se pudo completar la operación.',
  },
};

function degradedMetrics() {
  return { cpuPct: null, ramPct: null, collectedAt: new Date().toISOString(), available: false };
}

function normalizeMetrics(sample) {
  if (!sample || typeof sample !== 'object') return degradedMetrics();
  return {
    cpuPct: typeof sample.cpuPct === 'number' ? sample.cpuPct : null,
    ramPct: typeof sample.ramPct === 'number' ? sample.ramPct : null,
    collectedAt: typeof sample.collectedAt === 'string' ? sample.collectedAt : new Date().toISOString(),
    available: sample.available === true,
  };
}

function degradedContext() {
  return {
    context: { intent: '', phase: null, stage: null, status: null, contextState: 'unreadable' },
    gates: [],
    gateState: 'unreadable',
  };
}

function normalizeContext(result) {
  if (!result || typeof result !== 'object') return degradedContext();
  const context = result.context && typeof result.context === 'object' ? result.context : {};
  const gates = Array.isArray(result.gates) ? result.gates : [];
  const gateState = ['ok', 'manual', 'unreadable'].includes(result.gateState) ? result.gateState : 'manual';
  return {
    context: {
      intent: typeof context.intent === 'string' || context.intent === null ? context.intent : '',
      phase: typeof context.phase === 'string' ? context.phase : null,
      stage: typeof context.stage === 'string' ? context.stage : null,
      status: typeof context.status === 'string' ? context.status : null,
      contextState: ['ok', 'no-intent', 'unreadable'].includes(context.contextState)
        ? context.contextState
        : 'unreadable',
    },
    gates,
    gateState,
  };
}

function resolveCwd(value, projectRoot) {
  const base = typeof projectRoot === 'string' && projectRoot.trim() ? path.resolve(projectRoot) : '';
  if (value === undefined || value === null || value === '') return base || undefined;
  if (typeof value !== 'string') return null;
  if (!base) return path.resolve(value);
  const resolved = path.resolve(base, value);
  const relative = path.relative(base, resolved);
  if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) return resolved;
  return null;
}

export function createTerminalHandler(deps: {
  config: { token: string; projectRoot?: string; root?: string };
  http: Pick<HttpPort, 'send' | 'sendProblem' | 'sameOrigin' | 'trustedLocal' | 'readBody'> &
    Partial<Pick<HttpPort, 'PROBLEMS' | 'sendFailure'>>;
  terminal: TerminalPort;
  policy?: LauncherPolicyPort;
  metrics?: MetricsPort;
  context?: ContextPort;
}) {
  const { config, terminal: agent } = deps;
  const { send, sendProblem, sameOrigin, trustedLocal, readBody } = deps.http;
  let policy = deps.policy;
  let metrics = deps.metrics;
  let context = deps.context;

  function launcherPolicy(): LauncherPolicyPort {
    if (!policy) policy = require('../services/terminal-launcher-policy');
    return policy;
  }

  function metricsProvider(): MetricsPort {
    if (!metrics) metrics = require('../services/terminal-metrics').createSystemMetricsProvider();
    return metrics;
  }

  function contextProvider(): ContextPort {
    if (!context) {
      context = require('../services/terminal-context').createTerminalContextProvider({
        root: config.root,
        projectRoot: config.projectRoot,
      });
    }
    return context;
  }

  function canWrite(req: IncomingMessage) {
    return trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token);
  }

  function problem(res: ServerResponse, status: number, definition: ProblemDefinition, instance: string) {
    return sendProblem(res, status, { ...definition, instance });
  }

  function logFailure(contextLabel: string, error) {
    const message = String((error && error.message) || error || 'fallo desconocido');
    console.error(`[terminal] ${contextLabel}:`, message);
  }

  function readState(res: ServerResponse, instance: string) {
    try {
      let metricsSample;
      try {
        metricsSample = normalizeMetrics(metricsProvider().sample());
      } catch (error) {
        logFailure('métricas degradadas', error);
        metricsSample = degradedMetrics();
      }
      let contextResult;
      try {
        contextResult = normalizeContext(contextProvider().read());
      } catch (error) {
        logFailure('contexto degradado', error);
        contextResult = degradedContext();
      }
      send(res, 200, {
        info: agent.info(),
        buffer: agent.getBuffer(),
        files: agent.getFiles(),
        metrics: metricsSample,
        context: contextResult.context,
        gates: contextResult.gates,
        gateState: contextResult.gateState,
      });
    } catch (error) {
      logFailure('estado de terminal', error);
      problem(res, 500, PROBLEMS.internal, instance);
    }
  }

  async function handleWrite(req: IncomingMessage, res: ServerResponse, instance: string): Promise<void> {
    if (instance === '/api/agent/stop') {
      try {
        send(res, 200, { ok: true, info: await agent.stop() });
      } catch (error) {
        logFailure('detener sesión', error);
        problem(res, 500, PROBLEMS.stopFailed, instance);
      }
      return;
    }
    const limit =
      instance === '/api/agent/input' ? 256 * 1024 : instance === '/api/agent/resize' ? 4 * 1024 : 64 * 1024;
    let raw: string;
    try {
      raw = await readBody(req, limit);
    } catch {
      problem(res, 400, PROBLEMS.invalidRequest, instance);
      return;
    }
    let payload;
    if (!raw || !raw.trim()) {
      if (instance === '/api/agent/start') payload = {};
      else {
        problem(res, 400, PROBLEMS.invalidRequest, instance);
        return;
      }
    } else {
      try {
        payload = JSON.parse(raw);
      } catch {
        problem(res, 400, PROBLEMS.invalidRequest, instance);
        return;
      }
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      problem(res, 400, PROBLEMS.invalidRequest, instance);
      return;
    }

    if (instance === '/api/agent/start') {
      const decision = launcherPolicy().validateLauncher(payload.command);
      if (!decision.ok) {
        problem(res, 400, PROBLEMS.launcherNotAllowed, instance);
        return;
      }
      const cwd = resolveCwd(payload.cwd, config.projectRoot);
      if (cwd === null) {
        problem(res, 400, PROBLEMS.cwdOutside, instance);
        return;
      }
      try {
        const info = await agent.start({ ...payload, command: decision.command, cwd });
        send(res, 200, { ok: true, info });
      } catch (error) {
        mapServiceError(res, error, instance);
      }
      return;
    }

    if (instance === '/api/agent/input') {
      if (typeof payload.data !== 'string') {
        problem(res, 400, PROBLEMS.invalidInput, instance);
        return;
      }
      try {
        agent.write(payload.data);
        send(res, 200, { ok: true });
      } catch (error) {
        mapServiceError(res, error, instance);
      }
      return;
    }

    try {
      send(res, 200, { info: agent.resize(payload.cols, payload.rows) });
    } catch (error) {
      mapServiceError(res, error, instance);
    }
  }

  function mapServiceError(res: ServerResponse, error, instance: string) {
    const status = error && typeof error.status === 'number' ? error.status : 500;
    if (status === 501) {
      problem(res, 501, PROBLEMS.ptyUnavailable, instance);
      return;
    }
    if (status === 409) {
      problem(res, 409, PROBLEMS.conflict, instance);
      return;
    }
    if (status === 400) {
      const message = String((error && error.message) || '');
      problem(
        res,
        400,
        /lanzador|command|permit/i.test(message) ? PROBLEMS.launcherNotAllowed : PROBLEMS.invalidRequest,
        instance,
      );
      return;
    }
    logFailure('operación de terminal', error);
    problem(res, 500, PROBLEMS.internal, instance);
  }

  return async function handleTerminal(req: IncomingMessage, res: ServerResponse, instance: string): Promise<boolean> {
    const reads = ['/api/agent', '/api/agent/files'];
    const writes = ['/api/agent/start', '/api/agent/input', '/api/agent/resize', '/api/agent/stop'];
    if (req.method === 'GET' && reads.includes(instance)) {
      if (!sameOrigin(req)) {
        problem(res, 403, PROBLEMS.origin, instance);
        return true;
      }
      if (instance === '/api/agent/files') send(res, 200, { files: agent.getFiles() });
      else readState(res, instance);
      return true;
    }
    if (req.method !== 'POST' || !writes.includes(instance)) return false;
    if (!canWrite(req)) {
      problem(res, 403, PROBLEMS.forbidden, instance);
      return true;
    }
    try {
      await handleWrite(req, res, instance);
    } catch (error) {
      logFailure('ruta de terminal', error);
      problem(res, 500, PROBLEMS.internal, instance);
    }
    return true;
  };
}
