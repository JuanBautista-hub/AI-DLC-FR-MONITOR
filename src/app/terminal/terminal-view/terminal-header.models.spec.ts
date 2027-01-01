import type { AidlcContext, GatePending, SystemMetricSample } from './terminal-api.models';
import {
  ARTIFACT_NAVIGATION_PATH,
  ARTIFACT_RETURN_TO,
  QUICK_COMMAND_BAR_COMMANDS,
  TERMINAL_HEADER_COPY,
  artifactQueryParams,
  buildGateChipLabel,
  buildNoticeText,
  classifyWidthClass,
  contextLines,
  effectiveGateId,
  gateGroupState,
  gateTooltip,
  isArtifactPathAllowed,
  isRequestChangesSubmitted,
  metricsChipState,
  normalizeArtifactPath,
  noticeVisible,
  quickCommandAriaLabel,
  quickCommandsState,
  reviewArtifactState,
  stateLoadProblem,
} from './terminal-header.models';

function gate(id: string, overrides: Partial<GatePending> = {}): GatePending {
  return {
    id,
    stage: id,
    artifactPath: `aidlc/spaces/default/intents/261230-demo/construction/${id}/${id}.md`,
    artifactExists: true,
    ...overrides,
  };
}

const okContext: AidlcContext = {
  intent: 'int-1',
  phase: 'CONSTRUCTION',
  stage: 'code-generation',
  status: 'Running',
  contextState: 'ok',
};

const okMetrics: SystemMetricSample = {
  cpuPct: 37,
  ramPct: 62,
  collectedAt: '2026-01-01T00:00:00Z',
  available: true,
};

describe('terminal-header.models', () => {
  it('clasifica el ancho de ventana: 640-1023 compacto y 1024+ amplio', () => {
    expect(classifyWidthClass(640)).toBe('compact');
    expect(classifyWidthClass(768)).toBe('compact');
    expect(classifyWidthClass(1023)).toBe('compact');
    expect(classifyWidthClass(1024)).toBe('wide');
    expect(classifyWidthClass(1200)).toBe('wide');
    expect(classifyWidthClass(500)).toBe('compact');
  });

  it('compone el contexto AI-DLC en carga, ok, sin intent e ilegible', () => {
    expect(contextLines(true, okContext)).toEqual({
      primary: TERMINAL_HEADER_COPY.contextLoading,
      secondary: null,
    });
    expect(contextLines(false, okContext)).toEqual({
      primary: 'Contexto AI-DLC: intent int-1',
      secondary: 'Fase: CONSTRUCTION  Etapa: code-generation',
    });
    expect(contextLines(false, { ...okContext, phase: null, stage: null })).toEqual({
      primary: 'Contexto AI-DLC: intent int-1',
      secondary: 'Fase: n/d  Etapa: n/d',
    });
    expect(contextLines(false, { ...okContext, intent: null })).toEqual({
      primary: 'Contexto AI-DLC: intent n/d',
      secondary: 'Fase: CONSTRUCTION  Etapa: code-generation',
    });
    expect(contextLines(false, { ...okContext, contextState: 'no-intent' })).toEqual({
      primary: 'Sin intent activo',
      secondary: null,
    });
    expect(contextLines(false, { ...okContext, contextState: 'unreadable' })).toEqual({
      primary: 'Contexto no disponible',
      secondary: null,
    });
    expect(contextLines(false, null)).toEqual({ primary: 'Contexto no disponible', secondary: null });
  });

  it('compone el chip CPU/RAM en carga, OK amplio/compacto, parcial y error total', () => {
    const loading = metricsChipState(true, okMetrics, 'wide');
    expect(loading).toEqual({
      status: 'loading',
      text: 'Conectando...',
      ariaLabel: 'Conectando con el servidor local',
      tooltip: null,
      live: true,
    });

    const wide = metricsChipState(false, okMetrics, 'wide');
    expect(wide).toEqual({
      status: 'default',
      text: 'CPU 37%  RAM 62%',
      ariaLabel: 'Estado del sistema: CPU 37%, RAM 62%',
      tooltip: 'CPU 37% · RAM 62%',
      live: false,
    });

    const compact = metricsChipState(false, okMetrics, 'compact');
    expect(compact.text).toBe('CPU 37%');
    expect(compact.ariaLabel).toBe('Estado del sistema: CPU 37%, RAM 62%');
    expect(compact.tooltip).toBe('CPU 37% · RAM 62%');

    const partialCpu = metricsChipState(false, { ...okMetrics, cpuPct: null }, 'wide');
    expect(partialCpu).toEqual({
      status: 'partial',
      text: 'CPU n/d  RAM 62%',
      ariaLabel: 'Estado del sistema: CPU no disponible, RAM 62%',
      tooltip: 'CPU n/d · RAM 62%',
      live: false,
    });
    expect(metricsChipState(false, { ...okMetrics, cpuPct: null }, 'compact').text).toBe('CPU n/d');

    const partialRam = metricsChipState(false, { ...okMetrics, ramPct: null }, 'wide');
    expect(partialRam.text).toBe('CPU 37%  RAM n/d');
    expect(partialRam.ariaLabel).toBe('Estado del sistema: CPU 37%, RAM no disponible');

    for (const metrics of [null, { ...okMetrics, available: false }]) {
      const error = metricsChipState(false, metrics, 'compact');
      expect(error).toEqual({
        status: 'error',
        text: 'CPU/RAM: No disponible',
        ariaLabel: 'Estado del sistema no disponible',
        tooltip: 'No se pudieron leer las métricas de CPU y RAM.',
        live: false,
      });
    }
  });

  it('aplica la precedencia de estados de Gate: sin sesión, ilegible, manual, vacío y chips', () => {
    const gates = [gate('rough-mockups'), gate('requirements')];
    expect(gateGroupState(gates, false, 'manual', true)).toEqual({
      kind: 'none',
      label: 'Gate: sin gates',
      ariaLabel: 'Sin Gates pendientes',
    });
    expect(gateGroupState(gates, true, 'unreadable', false)).toEqual({
      kind: 'error',
      label: 'Gate: error',
      ariaLabel: 'No se pudo leer el estado de Gates (aidlc-state.md).',
    });
    expect(gateGroupState(gates, true, 'manual', true)).toEqual({
      kind: 'manual',
      label: 'Gate no detectado',
      ariaLabel: 'No se pudo detectar un Gate claro; modo manual',
    });
    expect(gateGroupState([], true, 'ok', false)).toEqual({
      kind: 'none',
      label: 'Gate: sin gates',
      ariaLabel: 'Sin Gates pendientes',
    });
    expect(gateGroupState(gates, true, 'ok', false)).toEqual({ kind: 'chips', label: '', ariaLabel: '' });
  });

  it('calcula la selección efectiva de Gate con la selección explícita o el primero por defecto', () => {
    const gates = [gate('rough-mockups'), gate('requirements')];
    expect(effectiveGateId(gates, false, 'ok', 'requirements')).toBeNull();
    expect(effectiveGateId(gates, true, 'manual', 'requirements')).toBeNull();
    expect(effectiveGateId(gates, true, 'unreadable', 'requirements')).toBeNull();
    expect(effectiveGateId([], true, 'ok', 'requirements')).toBeNull();
    expect(effectiveGateId(gates, true, 'ok', null)).toBe('rough-mockups');
    expect(effectiveGateId(gates, true, 'ok', 'requirements')).toBe('requirements');
    expect(effectiveGateId(gates, true, 'ok', 'desaparecido')).toBe('rough-mockups');
  });

  it('construye la etiqueta visible y el tooltip del chip de Gate', () => {
    expect(buildGateChipLabel('rough-mockups')).toBe('Gate: rough-mockups');
    expect(gateTooltip('rough-mockups')).toBe('Gate pendiente: rough-mockups');
  });

  it('decide la habilitación y tooltips exactos de Revisar artefacto', () => {
    const goodGate = gate('requirements');
    expect(reviewArtifactState(goodGate, true, 'ok')).toEqual({
      enabled: true,
      reason: null,
      ariaLabel: 'Revisar artefacto de requirements',
      tooltip: '',
    });

    const noGate = TERMINAL_HEADER_COPY.reviewDisabledNoGate;
    const noArtifact = TERMINAL_HEADER_COPY.reviewDisabledNoArtifact;
    const unreadable = TERMINAL_HEADER_COPY.reviewDisabledUnreadable;

    expect(reviewArtifactState(null, true, 'ok')).toEqual({
      enabled: false,
      reason: 'no-gate',
      ariaLabel: noGate,
      tooltip: noGate,
    });
    expect(reviewArtifactState(goodGate, false, 'ok')).toEqual({
      enabled: false,
      reason: 'no-gate',
      ariaLabel: noGate,
      tooltip: noGate,
    });
    expect(reviewArtifactState(goodGate, true, 'manual')).toEqual({
      enabled: false,
      reason: 'no-gate',
      ariaLabel: noGate,
      tooltip: noGate,
    });
    expect(reviewArtifactState(goodGate, true, 'unreadable')).toEqual({
      enabled: false,
      reason: 'unreadable',
      ariaLabel: unreadable,
      tooltip: unreadable,
    });
    expect(reviewArtifactState(gate('requirements', { artifactPath: null }), true, 'ok')).toEqual({
      enabled: false,
      reason: 'no-artifact',
      ariaLabel: noArtifact,
      tooltip: noArtifact,
    });
    expect(reviewArtifactState(gate('requirements', { artifactPath: '' }), true, 'ok').reason).toBe('no-artifact');
    expect(reviewArtifactState(gate('requirements', { artifactExists: false }), true, 'ok')).toEqual({
      enabled: false,
      reason: 'no-artifact',
      ariaLabel: noArtifact,
      tooltip: noArtifact,
    });
  });

  it('normaliza y confina la ruta del artefacto del proyecto', () => {
    expect(normalizeArtifactPath('  aidlc\\spaces\\x.md  ')).toBe('aidlc/spaces/x.md');
    expect(normalizeArtifactPath(null)).toBe('');
    expect(isArtifactPathAllowed('aidlc\\spaces\\x.md')).toBeTrue();
    expect(isArtifactPathAllowed('aidlc/spaces/x.md')).toBeTrue();
    for (const invalid of [
      '',
      '   ',
      '../secreto.md',
      'aidlc/../secreto.md',
      '/etc/passwd',
      'C:\\Windows\\a.md',
      '.oculto/a.md',
      'a\u0000b.md',
    ]) {
      expect(isArtifactPathAllowed(invalid)).toBeFalse();
    }
    expect(isArtifactPathAllowed(123)).toBeFalse();
  });

  it('construye los parámetros de navegación a /workspace con retorno a /terminal', () => {
    expect(ARTIFACT_NAVIGATION_PATH).toBe('/workspace');
    expect(ARTIFACT_RETURN_TO).toBe('/terminal');
    const query = artifactQueryParams('aidlc\\x.md', okContext, gate('requirements'));
    expect(query).toEqual({
      path: 'aidlc/x.md',
      returnTo: '/terminal',
      intent: 'int-1',
      phase: 'CONSTRUCTION',
      stage: 'requirements',
    });
    expect(artifactQueryParams('aidlc/x.md', null, gate('requirements', { stage: '' }))).toEqual({
      path: 'aidlc/x.md',
      returnTo: '/terminal',
    });
  });

  it('compone el aviso con la precedencia de error, manual, 2+ Gates, 1 Gate y vacío', () => {
    expect(noticeVisible(true, 'unreadable', 0)).toBeTrue();
    expect(noticeVisible(true, 'manual', 0)).toBeTrue();
    expect(noticeVisible(true, 'ok', 1)).toBeTrue();
    expect(noticeVisible(true, 'ok', 2)).toBeTrue();
    expect(noticeVisible(true, 'ok', 0)).toBeFalse();
    expect(noticeVisible(false, 'unreadable', 2)).toBeFalse();

    expect(buildNoticeText(false, 'unreadable', 2)).toBe('');
    expect(buildNoticeText(true, 'ok', 0)).toBe('');
    expect(buildNoticeText(true, 'ok', 1)).toBe('El agente espera tu respuesta: Approve / Request Changes');
    expect(buildNoticeText(true, 'ok', 2)).toBe('El agente espera tu respuesta: 2 Gates pendientes');
    expect(buildNoticeText(true, 'manual', 0)).toBe('Modo manual: responde con los comandos rápidos');
    expect(buildNoticeText(true, 'unreadable', 0)).toBe('No se pudo leer el estado de Gates (aidlc-state.md).');
  });

  it('calcula la habilitación de los comandos rápidos y el tooltip según la causa', () => {
    expect(quickCommandsState(false, true, 'ok', false)).toEqual({
      enabled: false,
      tooltip: 'Inicia una sesión para usar este control.',
    });
    expect(quickCommandsState(false, false, 'unreadable', false)).toEqual({
      enabled: false,
      tooltip: 'Inicia una sesión para usar este control.',
    });
    expect(quickCommandsState(true, false, 'ok', false)).toEqual({
      enabled: false,
      tooltip: 'Disponible cuando haya un Gate pendiente.',
    });
    expect(quickCommandsState(true, true, 'ok', false)).toEqual({ enabled: true, tooltip: null });
    expect(quickCommandsState(true, false, 'manual', true)).toEqual({ enabled: true, tooltip: null });
    expect(quickCommandsState(true, false, 'unreadable', false)).toEqual({ enabled: true, tooltip: null });
  });

  it('expone el catálogo fijo de comandos de la barra con sus etiquetas accesibles', () => {
    expect(QUICK_COMMAND_BAR_COMMANDS.map((command) => command.label)).toEqual([
      'Approve',
      'Request Changes',
      'Looks correct',
      'Continue',
    ]);
    expect(QUICK_COMMAND_BAR_COMMANDS.map((command) => command.mode)).toEqual(['send', 'insert', 'send', 'send']);
    expect(QUICK_COMMAND_BAR_COMMANDS.map((command) => command.text)).toEqual([
      'Approve',
      'Request Changes: ',
      'Looks correct',
      'continue',
    ]);
    expect(QUICK_COMMAND_BAR_COMMANDS.map(quickCommandAriaLabel)).toEqual([
      'Responder: Approve',
      'Insertar prefijo Request Changes en la terminal',
      'Responder: Looks correct',
      'Responder: Continue',
    ]);
  });

  it('detecta el envío de Request Changes solo con texto no blanco tras el prefijo', () => {
    expect(isRequestChangesSubmitted('Request Changes: ')).toBeFalse();
    expect(isRequestChangesSubmitted('Request Changes:    ')).toBeFalse();
    expect(isRequestChangesSubmitted('Request Changes: revisa el plan')).toBeTrue();
    expect(isRequestChangesSubmitted('Approve')).toBeFalse();
    expect(isRequestChangesSubmitted('')).toBeFalse();
  });

  it('construye el problema state-load con el copy exacto y el estado recibido', () => {
    expect(stateLoadProblem(500)).toEqual({
      type: 'state-load',
      message: 'No se pudo cargar el estado de la terminal.',
      status: 500,
    });
    expect(stateLoadProblem(0)).toEqual({
      type: 'state-load',
      message: 'No se pudo cargar el estado de la terminal.',
      status: 0,
    });
  });
});
