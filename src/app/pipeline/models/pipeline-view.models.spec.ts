import { adaptStageFiles, type StageView } from '../../intents/models/intent-view.models';
import {
  artifactsViewStatus,
  formatSize,
  groupStagesByPhase,
  isStageActive,
  phaseLabel,
  pipelineViewStatus,
  stageStatusLabel,
} from './pipeline-view.models';

function stage(
  name: string,
  phase: string,
  status: StageView['status'],
  active = false,
): StageView {
  return {
    id: `${phase}:${name}`,
    name,
    phase,
    status,
    active,
    live: false,
    artifacts: [],
    action: 'EXECUTE',
  };
}

describe('pipeline-view.models', () => {
  it('etiqueta todos los estados de etapa en español', () => {
    expect(stageStatusLabel('pending')).toBe('Pendiente');
    expect(stageStatusLabel('running')).toBe('En curso');
    expect(stageStatusLabel('completed')).toBe('Completada');
    expect(stageStatusLabel('skipped')).toBe('Omitida');
    expect(stageStatusLabel('awaiting')).toBe('En espera');
    expect(stageStatusLabel('revising')).toBe('Revisando');
    expect(stageStatusLabel('declared')).toBe('Declarada');
    expect(stageStatusLabel('unknown')).toBe('Desconocida');
  });

  it('traduce las fases y deja intactas las desconocidas', () => {
    expect(phaseLabel('construction')).toBe('Construcción');
    expect(phaseLabel('custom-phase')).toBe('custom-phase');
  });

  it('agrupa por fase en orden canónico y excluye omitidas del total', () => {
    const groups = groupStagesByPhase([
      stage('code-generation', 'construction', 'running', true),
      stage('requirements-analysis', 'inception', 'completed'),
      stage('old-stage', 'inception', 'skipped'),
    ]);

    expect(groups.map((group) => group.phase)).toEqual(['inception', 'construction']);
    const inception = groups[0];
    expect(inception.total).toBe(1);
    expect(inception.done).toBe(1);
    expect(inception.active).toBeFalse();
    expect(groups[1].active).toBeTrue();
  });

  it('agrupa fases desconocidas al final', () => {
    const groups = groupStagesByPhase([
      stage('raro', 'custom', 'pending'),
      stage('requirements-analysis', 'inception', 'completed'),
    ]);
    expect(groups.map((group) => group.phase)).toEqual(['inception', 'custom']);
  });

  it('deriva el estado del pipeline', () => {
    expect(pipelineViewStatus([])).toBe('empty');
    expect(pipelineViewStatus([stage('a', 'inception', 'unknown')])).toBe('partial');
    expect(pipelineViewStatus([stage('a', 'inception', 'completed')])).toBe('success');
  });

  it('deriva el estado de los artefactos', () => {
    expect(artifactsViewStatus([])).toBe('empty');

    const readable = adaptStageFiles({
      files: [{ name: 'a.md', path: 'aidlc/a.md', size: 10 }],
    });
    expect(artifactsViewStatus(readable)).toBe('success');
    expect(artifactsViewStatus([{ ...readable[0], readable: false }])).toBe('partial');
  });

  it('detecta la etapa activa por marca o por nombre', () => {
    expect(isStageActive(stage('a', 'inception', 'running', true), '')).toBeTrue();
    expect(isStageActive(stage('a', 'inception', 'running'), 'a')).toBeTrue();
    expect(isStageActive(stage('a', 'inception', 'running'), 'b')).toBeFalse();
  });

  it('formatea tamaños legibles', () => {
    expect(formatSize(0)).toBe('—');
    expect(formatSize(512)).toBe('512 B');
    expect(formatSize(2048)).toBe('2.0 KB');
    expect(formatSize(Number.NaN)).toBe('—');
  });
});
