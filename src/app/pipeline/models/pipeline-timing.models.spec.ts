import {
  calculatePipelineMetrics,
  type PipelineTimingEvent,
} from './pipeline-timing.models';

const stages = [
  { phase: 'construction', name: 'code-generation' },
  { phase: 'construction', name: 'build-and-test' },
];

function event(
  time: string,
  name: string,
  fields: Record<string, string> = {},
): PipelineTimingEvent {
  return { time, event: name, fields };
}

describe('pipeline-timing.models', () => {
  it('calcula tiempos de etapa completada y total desde sus límites explícitos', () => {
    const result = calculatePipelineMetrics(
      [
        event('2026-12-11T10:00:00Z', 'WORKFLOW_STARTED'),
        event('2026-12-11T10:02:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
        event('2026-12-11T10:04:00Z', 'STAGE_COMPLETED', { Phase: 'construction', Stage: 'code-generation' }),
        event('2026-12-11T10:06:00Z', 'WORKFLOW_COMPLETED'),
      ],
      stages,
      '',
      false,
      Date.parse('2026-12-11T10:09:00Z'),
    );

    expect(result.stages['construction:code-generation']).toEqual(
      jasmine.objectContaining({ status: 'complete', elapsedMs: 120_000 }),
    );
    expect(result.workflow).toEqual(
      jasmine.objectContaining({ status: 'complete', elapsedMs: 360_000 }),
    );
  });

  it('usa el reloj local de referencia para la etapa abierta y el workflow abierto', () => {
    const result = calculatePipelineMetrics(
      [
        event('2026-12-11T10:00:00Z', 'WORKFLOW_STARTED'),
        event('2026-12-11T10:02:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
      ],
      stages,
      'construction:code-generation',
      true,
      Date.parse('2026-12-11T10:05:00Z'),
    );

    expect(result.stages['construction:code-generation']).toEqual(
      jasmine.objectContaining({ status: 'running', elapsedMs: 180_000 }),
    );
    expect(result.workflow).toEqual(
      jasmine.objectContaining({ status: 'running', elapsedMs: 300_000 }),
    );
  });

  it('deja sin disponibilidad ejecuciones repetidas que no puede correlacionar', () => {
    const result = calculatePipelineMetrics(
      [
        event('2026-12-11T10:00:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
        event('2026-12-11T10:01:00Z', 'STAGE_COMPLETED', { Phase: 'construction', Stage: 'code-generation' }),
        event('2026-12-11T10:02:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
      ],
      stages,
      'construction:code-generation',
      true,
      Date.parse('2026-12-11T10:03:00Z'),
    );

    expect(result.stages['construction:code-generation']).toEqual(
      jasmine.objectContaining({ status: 'unavailable', elapsedMs: null }),
    );
  });

  it('rechaza timestamps inválidos y límites empatados', () => {
    const invalid = calculatePipelineMetrics(
      [
        event('no-es-fecha', 'WORKFLOW_STARTED'),
        event('2026-12-11T10:00:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
        event('2026-12-11T10:00:00Z', 'STAGE_COMPLETED', { Phase: 'construction', Stage: 'code-generation' }),
      ],
      stages,
      '',
      false,
      Date.parse('2026-12-11T10:05:00Z'),
    );

    expect(invalid.workflow.elapsedMs).toBeNull();
    expect(invalid.stages['construction:code-generation'].elapsedMs).toBeNull();
  });

  it('asocia el último archivo y su contexto a la misma fila sin afirmar que sigue en uso', () => {
    const result = calculatePipelineMetrics(
      [
        event('2026-12-11T10:03:00Z', 'TOOL_USED', {
          Phase: 'ideation',
          Stage: 'scope-definition',
          File: 'older.md',
        }),
        event('2026-12-11T10:04:00Z', 'ARTIFACT_UPDATED', {
          Phase: 'construction',
          Stage: 'code-generation',
          Unit: 'u1-demo',
          File: 'aidlc/spaces/default/intents/demo/output.md',
        }),
      ],
      stages,
      'construction:code-generation',
      true,
      Date.parse('2026-12-11T10:05:00Z'),
    );

    expect(result.latestFile).toEqual({
      path: 'aidlc/spaces/default/intents/demo/output.md',
      time: '2026-12-11T10:04:00Z',
      phase: 'construction',
      stage: 'code-generation',
      unit: 'u1-demo',
    });
    expect(result.activeFile).toBeNull();
  });
});
