import {
  TERMINAL_COPY,
  adaptAgentState,
  adaptTerminalFile,
  adaptTerminalSessionInfo,
  classifyTerminalError,
  type TerminalErrorType,
  type TerminalProblem,
} from './terminal-api.models';

describe('terminal-api.models', () => {
  it('adapta un AgentState completo del contrato C1', () => {
    const state = adaptAgentState({
      info: { available: true, running: true, cwd: 'C:/p', pid: 12, cols: 80, rows: 24, command: 'opencode' },
      buffer: 'hola',
      files: [{ path: 'docs/a.md', name: 'a.md' }],
      metrics: { cpuPct: 37, ramPct: 62, collectedAt: '2026-01-01T00:00:00Z', available: true },
      context: {
        intent: 'int-1',
        phase: 'CONSTRUCTION',
        stage: 'code-generation',
        status: 'Running',
        contextState: 'ok',
      },
      gates: [{ id: 'delivery-planning', stage: 'delivery-planning', artifactPath: 'a/b.md', artifactExists: true }],
      gateState: 'ok',
    });
    expect(state.info.available).toBeTrue();
    expect(state.info.running).toBeTrue();
    expect(state.info.pid).toBe(12);
    expect(state.buffer).toBe('hola');
    expect(state.files).toEqual([{ path: 'docs/a.md', name: 'a.md' }]);
    expect(state.metrics?.ramPct).toBe(62);
    expect(state.context.contextState).toBe('ok');
    expect(state.gates.length).toBe(1);
    expect(state.gateState).toBe('ok');
  });

  it('adapta valores ausentes o inválidos con defaults seguros', () => {
    const state = adaptAgentState({});
    expect(state.info.available).toBeFalse();
    expect(state.info.running).toBeFalse();
    expect(state.info.cols).toBe(100);
    expect(state.info.rows).toBe(30);
    expect(state.info.pid).toBeNull();
    expect(state.info.ptyError).toBeNull();
    expect(state.buffer).toBe('');
    expect(state.files).toEqual([]);
    expect(state.metrics).toBeNull();
    expect(state.context.contextState).toBe('unreadable');
    expect(state.gates).toEqual([]);
    expect(state.gateState).toBe('manual');

    expect(adaptAgentState(null)).toEqual(adaptAgentState({}));
    expect(adaptTerminalSessionInfo({ available: 'sí', running: 1, cols: 'x' }).available).toBeFalse();
    expect(adaptTerminalFile({ path: 'a.md' })).toEqual({ path: 'a.md', name: 'a.md' });
    expect(adaptTerminalFile({ path: 123 })).toBeNull();
  });

  it('clasifica fallos de red como connection con el copy exacto', () => {
    const problem = classifyTerminalError({ status: 0 }, 'state');
    expect(problem.type).toBe('connection');
    expect(problem.message).toBe(TERMINAL_COPY.connection);
    expect(classifyTerminalError(new Error('sin red'), 'start').type).toBe('connection');
  });

  it('clasifica como allowlist solo el 400 de start con type launcher-not-allowed', () => {
    const withDetail = classifyTerminalError(
      {
        status: 400,
        error: {
          type: '/problems/launcher-not-allowed',
          title: 'Lanzador no permitido',
          status: 400,
          detail: TERMINAL_COPY.allowlist,
          instance: '/api/agent/start',
        },
      },
      'start',
    );
    expect(withDetail).toEqual({ type: 'allowlist', message: TERMINAL_COPY.allowlist, status: 400 });

    const withoutDetail = classifyTerminalError(
      { status: 400, error: { type: '/problems/launcher-not-allowed' } },
      'start',
    );
    expect(withoutDetail).toEqual({ type: 'allowlist', message: TERMINAL_COPY.allowlist, status: 400 });
  });

  it('clasifica los 400 de start que no son de allowlist como unknown sin botón de lanzador', () => {
    const invalid = classifyTerminalError(
      {
        status: 400,
        error: {
          type: '/problems/invalid-request',
          title: 'Solicitud no válida',
          status: 400,
          detail: 'El cuerpo de la petición no es un JSON válido o supera el límite permitido.',
          instance: '/api/agent/start',
        },
      },
      'start',
    );
    expect(invalid.type).toBe('unknown');
    expect(invalid.message).toBe('El cuerpo de la petición no es un JSON válido o supera el límite permitido.');

    const cwd = classifyTerminalError(
      {
        status: 400,
        error: {
          type: '/problems/invalid-request',
          title: 'Solicitud no válida',
          detail: 'El directorio de trabajo debe estar dentro del proyecto.',
        },
      },
      'start',
    );
    expect(cwd.type).toBe('unknown');
    expect(cwd.message).toBe('El directorio de trabajo debe estar dentro del proyecto.');

    const withoutType = classifyTerminalError({ status: 400, error: {} }, 'start');
    expect(withoutType.type).toBe('unknown');
    expect(withoutType.message).toBe(TERMINAL_COPY.unknown);
  });

  it('clasifica 501 y 5xx de start como session-start sin exponer cuerpos crudos', () => {
    const pty = classifyTerminalError({ status: 501, error: { detail: TERMINAL_COPY.sessionStart } }, 'start');
    expect(pty.type).toBe('session-start');
    expect(pty.message).toBe(TERMINAL_COPY.sessionStart);

    const crash = classifyTerminalError({ status: 500, error: { detail: '<html>Error crudo</html>' } }, 'start');
    expect(crash.type).toBe('session-start');
    expect(crash.message).toBe(TERMINAL_COPY.sessionStart);

    const empty = classifyTerminalError({ status: 502, error: null }, 'start');
    expect(empty.type).toBe('session-start');
    expect(empty.message).toBe(TERMINAL_COPY.sessionStart);
  });

  it('admite los tipos aditivos state-load y metrics-load sin cambiar la clasificación base', () => {
    const stateLoad: TerminalProblem = {
      type: 'state-load',
      message: 'No se pudo cargar el estado de la terminal.',
      status: 500,
    };
    const metricsLoad: TerminalProblem = {
      type: 'metrics-load',
      message: 'No se pudieron leer las métricas de CPU y RAM.',
      status: 200,
    };
    expect(stateLoad.type).toBe('state-load');
    expect(metricsLoad.type).toBe('metrics-load');
    const baseTypes: TerminalErrorType[] = ['allowlist', 'connection', 'session-start', 'unknown'];
    expect(baseTypes.length).toBe(4);
    expect(classifyTerminalError({ status: 500, error: { detail: 'x' } }, 'state').type).toBe('unknown');
  });

  it('normaliza {error} legado y usa el copy genérico para errores desconocidos o cuerpos crudos', () => {
    const legacy = classifyTerminalError({ status: 400, error: { error: 'Mensaje legado claro' } }, 'state');
    expect(legacy.type).toBe('unknown');
    expect(legacy.message).toBe('Mensaje legado claro');

    const raw = classifyTerminalError({ status: 500, error: '{"json":"crudo"}' }, 'files');
    expect(raw.type).toBe('unknown');
    expect(raw.message).toBe(TERMINAL_COPY.unknown);

    const stack = classifyTerminalError({ status: 500, error: { detail: 'Error: boom\n    at foo.ts:1' } }, 'files');
    expect(stack.message).toBe(TERMINAL_COPY.unknown);
    expect(stack.message).not.toContain('foo.ts');
  });
});
