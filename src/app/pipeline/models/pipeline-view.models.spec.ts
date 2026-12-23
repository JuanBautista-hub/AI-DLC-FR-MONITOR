import { adaptStageFiles, type StageView, type UnitView } from '../../intents/models/intent-view.models';
import {
  artifactsViewStatus,
  countUnitsByStatus,
  formatSize,
  groupStagesByPhase,
  groupUnitsByBolt,
  isStageActive,
  phaseLabel,
  pipelineViewStatus,
  stageDisplayName,
  stageStatusLabel,
} from './pipeline-view.models';

function stage(name: string, phase: string, status: StageView['status'], active = false): StageView {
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

  it('humaniza los nombres de etapa', () => {
    expect(stageDisplayName('code-generation')).toBe('Code Generation');
    expect(stageDisplayName('nfr-requirements')).toBe('NFR Requirements');
    expect(stageDisplayName('')).toBe('');
  });

  it('agrupa unidades por Bolt en orden natural y calcula su avance', () => {
    function unit(id: string, dir: string, bolt: string, status: UnitView['status']): UnitView {
      return {
        id,
        dir,
        name: dir,
        kind: 'service',
        complexity: 'M',
        deploy: '',
        responsibilities: '',
        bolt,
        status,
        percent: status === 'completed' ? 100 : 50,
        stages: [
          { name: 'functional-design', files: 1, done: true, active: false },
          { name: 'code-generation', files: 0, done: status === 'completed', active: false },
        ],
        currentStage: 'code-generation',
      };
    }
    const units = [
      unit('U2', 'u2-beta', 'Bolt 2', 'pending'),
      unit('U1', 'u1-alpha', 'Bolt 1', 'running'),
      unit('U3', 'u3-gamma', 'Bolt 1', 'completed'),
    ];

    const groups = groupUnitsByBolt(units);
    expect(groups.map((group) => group.name)).toEqual(['Bolt 1', 'Bolt 2']);
    expect(groups[0].units.map((item) => item.id)).toEqual(['U1', 'U3']);
    expect(groups[0].status).toBe('running');
    expect(groups[0].doneStages).toBe(3);
    expect(groups[0].totalStages).toBe(4);
    expect(groups[0].percent).toBe(75);
    expect(groups[1].status).toBe('pending');
    expect(countUnitsByStatus(units)).toEqual({ pending: 1, running: 1, completed: 1 });
  });
});
