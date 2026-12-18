import { adaptIntentDetail } from '../../intents/models/intent-view.models';
import {
  DISABLE_CONFIRMATION_MESSAGE,
  PRE_CONSTRUCTION_LABELS,
  activeReminderKeys,
  adaptDesignArtifacts,
  adaptRemindersState,
  defaultConfiguration,
  isBannerVisible,
  isConstructionState,
  parseProblem,
  promptFor,
  type Applicability,
  type ReminderConfiguration,
} from './pre-construction.models';

describe('Pre-Construction models', () => {
  function configWith(overrides: {
    database?: Partial<ReminderConfiguration['database']>;
    uiMockups?: Partial<ReminderConfiguration['uiMockups']>;
  }): ReminderConfiguration {
    const base = defaultConfiguration();
    return {
      ...base,
      database: { ...base.database, ...(overrides.database ?? {}) },
      uiMockups: { ...base.uiMockups, ...(overrides.uiMockups ?? {}) },
    };
  }

  function applicability(database: Applicability['database'], uiMockups: Applicability['uiMockups']): Applicability {
    return { database, uiMockups };
  }

  it('expone las etiquetas exactas y el mensaje de confirmación de proyecto', () => {
    expect(PRE_CONSTRUCTION_LABELS.optionalSuggested).toBe('Opcional / Sugerido');
    expect(PRE_CONSTRUCTION_LABELS.copyPrompt).toBe('Copiar prompt para la IA');
    expect(PRE_CONSTRUCTION_LABELS.continueToConstruction).toBe('Continuar a Construction');
    expect(PRE_CONSTRUCTION_LABELS.disableReminder).toBe('No volver a recordar en este intent');
    expect(DISABLE_CONFIRMATION_MESSAGE).toContain('todo el proyecto');
  });

  it('aplica los valores por defecto de la configuración de proyecto', () => {
    const configuration = defaultConfiguration();
    expect(configuration.scope).toBe('project');
    expect(configuration.database).toEqual({
      enabled: true,
      mode: 'optional',
      artifact: 'database-schema.md',
      format: 'mermaid-er',
      status: 'pending',
    });
    expect(configuration.uiMockups).toEqual({
      enabled: true,
      mode: 'optional',
      tool: 'penpot',
      artifact: 'ui-mockups.md',
      externalUrl: '',
      status: 'pending',
    });
  });

  it('adapta RemindersState normalizando campos ausentes o inválidos', () => {
    const state = adaptRemindersState({
      intent: '261217-demo',
      configuration: {
        database: { enabled: false, format: 'otro', status: 'inventado' },
        uiMockups: { tool: 'sketch', externalUrl: 4, status: 'approved' },
      },
      applicability: { database: 'applies', uiMockups: 'not-applicable' },
      prompts: { database: 'Prompt DB', uiMockups: 'Prompt UI' },
    });
    expect(state.intent).toBe('261217-demo');
    expect(state.configuration.database.enabled).toBe(false);
    expect(state.configuration.database.format).toBe('mermaid-er');
    expect(state.configuration.database.status).toBe('pending');
    expect(state.configuration.uiMockups.tool).toBe('penpot');
    expect(state.configuration.uiMockups.externalUrl).toBe('');
    expect(state.configuration.uiMockups.status).toBe('approved');
    expect(state.applicability).toEqual({ database: 'applies', uiMockups: 'not-applicable' });
    expect(state.prompts.database).toBe('Prompt DB');
  });

  it('normaliza errores RFC 9457 y tolera el formato legado', () => {
    const problem = parseProblem(
      {
        type: '/problems/forbidden',
        title: 'Acceso denegado',
        status: 403,
        detail: 'Falta el token',
        instance: '/api/pre-construction/reminders',
      },
      403,
    );
    expect(problem).toEqual({
      type: '/problems/forbidden',
      title: 'Acceso denegado',
      status: 403,
      detail: 'Falta el token',
      instance: '/api/pre-construction/reminders',
    });

    const legacy = parseProblem({ error: 'no encontrado' }, 404);
    expect(legacy.status).toBe(404);
    expect(legacy.title).toBe('no encontrado');
    expect(legacy.type).toBe('about:blank');

    const empty = parseProblem(null, 0);
    expect(empty.status).toBe(0);
    expect(empty.title.length).toBeGreaterThan(0);
  });

  it('calcula recordatorios activos y visibilidad del banner (BR2.7)', () => {
    const configuration = defaultConfiguration();
    const both = applicability('applies', 'applies');
    expect(activeReminderKeys(configuration, both)).toEqual(['database', 'uiMockups']);
    expect(isBannerVisible(configuration, both, true)).toBe(true);
    expect(isBannerVisible(configuration, both, false)).toBe(false);

    const disabled = configWith({ database: { enabled: false }, uiMockups: { status: 'approved' } });
    expect(activeReminderKeys(disabled, both)).toEqual([]);
    expect(isBannerVisible(disabled, both, true)).toBe(false);

    const skipped = configWith({ database: { status: 'skipped' }, uiMockups: { status: 'pending' } });
    expect(activeReminderKeys(skipped, applicability('not-applicable', 'applies'))).toEqual(['uiMockups']);
  });

  it('detecta el estado Construction del intent para la transición', () => {
    const inception = adaptIntentDetail({
      current: 'requirements-analysis',
      phaseProgress: { inception: 'Active', construction: 'Pending' },
      stages: {
        inception: [{ name: 'requirements-analysis', status: 'running' }],
        construction: [{ name: 'code-generation', status: 'pending' }],
      },
      live: { stage: 'requirements-analysis', phase: 'inception' },
    });
    const construction = adaptIntentDetail({
      current: 'code-generation',
      phaseProgress: { inception: 'Verified', construction: 'Active' },
      stages: {
        inception: [{ name: 'requirements-analysis', status: 'completed' }],
        construction: [{ name: 'code-generation', status: 'running' }],
      },
      live: { stage: 'code-generation', phase: 'construction' },
    });
    expect(isConstructionState(inception)).toBe(false);
    expect(isConstructionState(construction)).toBe(true);
    expect(isConstructionState(null)).toBe(false);
  });

  it('obtiene el prompt por recordatorio y adapta DesignArtifacts', () => {
    const prompts = { database: 'Prompt DB', uiMockups: 'Prompt UI' };
    expect(promptFor(prompts, 'database')).toBe('Prompt DB');
    expect(promptFor(prompts, 'uiMockups')).toBe('Prompt UI');

    const artifacts = adaptDesignArtifacts({ intent: '261217-demo', database: { exists: true, content: '# ERD' } });
    expect(artifacts.intent).toBe('261217-demo');
    expect(artifacts.database.kind).toBe('database-schema');
    expect(artifacts.database.exists).toBe(true);
    expect(artifacts.database.content).toBe('# ERD');
    expect(artifacts.database.path).toBe('inception/pre-construction/database-schema.md');
    expect(artifacts.uiMockups.exists).toBe(false);
    expect(artifacts.uiMockups.kind).toBe('ui-mockups');
    expect(artifacts.uiMockups.content).toBeNull();
  });
});
