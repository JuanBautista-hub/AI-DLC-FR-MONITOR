import {
  adaptIntentDetail,
  adaptIntentList,
  detailViewStatus,
  eventTriggersRefresh,
  filterIntents,
  listViewStatus,
  normalizeStageStatus,
  parseProblem,
  type RawIntentDetail,
  type RawOverview,
} from './intent-view.models';

describe('intent-view models', () => {
  describe('adaptIntentList', () => {
    it('adapta la lista del API a view models con estado real', () => {
      const overview: RawOverview = {
        intents: [
          {
            dirName: '261204-adopcion-aidlc',
            slug: 'adopcion-aidlc',
            title: 'Adopcion aidlc',
            status: 'running',
            active: true,
            current: 'code-generation',
            scope: 'workshop',
            progress: { done: 5, total: 10 },
          },
        ],
      };

      const result = adaptIntentList(overview);

      expect(result.length).toBe(1);
      expect(result[0].id).toBe('261204-adopcion-aidlc');
      expect(result[0].current).toBe('code-generation');
      expect(result[0].active).toBeTrue();
      expect(result[0].available).toBeTrue();
      expect(result[0].progress).toEqual({ done: 5, total: 10, percent: 50 });
    });

    it('calcula el porcentaje cuando el API no lo envía', () => {
      const result = adaptIntentList({ intents: [{ dirName: 'a', slug: 'a', progress: { done: 1, total: 4 } }] });
      expect(result[0].progress.percent).toBe(25);
    });

    it('respeta el porcentaje del API cuando existe', () => {
      const result = adaptIntentList({
        intents: [{ dirName: 'a', slug: 'a', progress: { done: 1, total: 4, percent: 30 } }],
      });
      expect(result[0].progress.percent).toBe(30);
    });

    it('deriva un título legible cuando el API no lo envía', () => {
      const result = adaptIntentList({ intents: [{ dirName: '261204-adopcion-aidlc', slug: 'adopcion-aidlc' }] });
      expect(result[0].title).toBe('Adopcion aidlc');
    });

    it('marca un intent ilegible como no disponible sin perder su identidad', () => {
      const result = adaptIntentList({
        intents: [
          { dirName: '261204-roto', slug: 'roto', unreadable: true },
          { dirName: '261204-ok', slug: 'ok' },
        ],
      });
      expect(result[0].available).toBeFalse();
      expect(result[0].id).toBe('261204-roto');
      expect(result[1].available).toBeTrue();
    });

    it('tolera una respuesta vacía o nula', () => {
      expect(adaptIntentList(null)).toEqual([]);
      expect(adaptIntentList(undefined)).toEqual([]);
      expect(adaptIntentList({})).toEqual([]);
    });
  });

  describe('listViewStatus', () => {
    it('devuelve empty sin intents', () => {
      expect(listViewStatus([])).toBe('empty');
    });

    it('devuelve partial si algún intent no está disponible', () => {
      const list = adaptIntentList({
        intents: [{ dirName: '261204-roto', unreadable: true }, { dirName: '261204-ok' }],
      });
      expect(listViewStatus(list)).toBe('partial');
    });

    it('devuelve success con intents disponibles', () => {
      const list = adaptIntentList({ intents: [{ dirName: '261204-ok' }] });
      expect(listViewStatus(list)).toBe('success');
    });
  });

  describe('filterIntents', () => {
    const list = adaptIntentList({
      intents: [
        { dirName: '261204-adopcion-aidlc', title: 'Adopcion aidlc', scope: 'workshop' },
        { dirName: '261205-otro', title: 'Otro intent', scope: 'feature' },
      ],
    });

    it('recorta espacios y filtra sin distinguir mayúsculas', () => {
      expect(filterIntents(list, '  ADOPCION  ').map((i) => i.id)).toEqual(['261204-adopcion-aidlc']);
    });

    it('devuelve todos los intents con una consulta vacía', () => {
      expect(filterIntents(list, '   ').length).toBe(2);
    });

    it('busca también por scope', () => {
      expect(filterIntents(list, 'feature').map((i) => i.id)).toEqual(['261205-otro']);
    });
  });

  describe('adaptIntentDetail', () => {
    const raw: RawIntentDetail = {
      dirName: '261204-adopcion-aidlc',
      slug: 'adopcion-aidlc',
      title: 'Adopcion aidlc',
      current: 'code-generation',
      phaseProgress: { inception: 'Complete', construction: 'Active' },
      stages: {
        construction: [
          { name: 'domain-design', status: 'running' },
          { name: 'code-generation', status: 'declared' },
        ],
        inception: [{ name: 'requirements-analysis', status: 'completed' }],
      },
      progress: { done: 2, total: 3 },
      live: {
        stage: 'domain-design',
        phase: 'construction',
        stateCurrent: 'code-generation',
        mismatch: true,
      },
    };

    it('aplana las etapas y ordena las fases canónicamente', () => {
      const detail = adaptIntentDetail(raw);
      expect(detail.phases.map((p) => p.phase)).toEqual(['inception', 'construction']);
      expect(detail.stages.length).toBe(3);
    });

    it('hace que gane el audit sobre el estado declarado', () => {
      const detail = adaptIntentDetail(raw);
      expect(detail.activeStage).toBe('domain-design');
      expect(detail.mismatch).toBeTrue();
      const declared = detail.stages.find((s) => s.name === 'code-generation');
      expect(declared?.active).toBeFalse();
      expect(declared?.status).toBe('declared');
    });

    it('marca la etapa activa y la etapa en vivo', () => {
      const detail = adaptIntentDetail(raw);
      const active = detail.stages.find((s) => s.name === 'domain-design');
      expect(active?.active).toBeTrue();
      expect(active?.live).toBeTrue();
    });

    it('no presenta como activa ni en vivo la última etapa de un workflow cerrado', () => {
      const detail = adaptIntentDetail({
        ...raw,
        workflowOpen: false,
        stages: { construction: [{ name: 'domain-design', status: 'completed' }] },
      });
      expect(detail.activeStage).toBe('');
      expect(detail.stages[0].active).toBeFalse();
      expect(detail.stages[0].live).toBeFalse();
      expect(detail.live.stage).toBe('domain-design');
    });

    it('mantiene la etapa en vivo cuando el workflow está abierto', () => {
      const detail = adaptIntentDetail({ ...raw, workflowOpen: true });
      expect(detail.activeStage).toBe('domain-design');
      expect(detail.stages.find((stage) => stage.name === 'domain-design')?.live).toBeTrue();
    });

    it('usa la etapa actual cuando el audit no informa etapa', () => {
      const detail = adaptIntentDetail({ ...raw, live: { mismatch: false } });
      expect(detail.activeStage).toBe('code-generation');
      const active = detail.stages.find((s) => s.name === 'code-generation');
      expect(active?.active).toBeTrue();
    });

    it('normaliza estados desconocidos sin romper', () => {
      const detail = adaptIntentDetail({ stages: { construction: [{ name: 'x', status: 'raro' }] } });
      expect(detail.stages[0].status).toBe('unknown');
    });

    it('marca un detalle ilegible como no disponible', () => {
      const detail = adaptIntentDetail(null);
      expect(detail.available).toBeFalse();
      expect(detail.stages).toEqual([]);
      expect(detail.activeStage).toBe('');
    });

    it('un intent sin etapas sigue disponible', () => {
      const detail = adaptIntentDetail({ dirName: 'x', stages: {} });
      expect(detail.available).toBeTrue();
      expect(detail.stages).toEqual([]);
    });
  });

  describe('detailViewStatus', () => {
    it('devuelve empty sin etapas', () => {
      expect(detailViewStatus(adaptIntentDetail({ dirName: 'x', stages: {} }))).toBe('empty');
    });

    it('devuelve partial con etapas desconocidas', () => {
      expect(detailViewStatus(adaptIntentDetail({ stages: { construction: [{ name: 'x', status: 'raro' }] } }))).toBe(
        'partial',
      );
    });

    it('devuelve partial cuando el detalle no está disponible', () => {
      expect(detailViewStatus(adaptIntentDetail(null))).toBe('partial');
    });

    it('devuelve success con etapas conocidas', () => {
      expect(
        detailViewStatus(adaptIntentDetail({ stages: { construction: [{ name: 'x', status: 'running' }] } })),
      ).toBe('success');
    });
  });

  describe('normalizeStageStatus', () => {
    it('conserva los estados conocidos y etiqueta el resto', () => {
      expect(normalizeStageStatus('completed')).toBe('completed');
      expect(normalizeStageStatus('running')).toBe('running');
      expect(normalizeStageStatus(undefined)).toBe('pending');
      expect(normalizeStageStatus('desconocido')).toBe('unknown');
    });
  });

  describe('eventTriggersRefresh', () => {
    it('refresca con change y sync', () => {
      expect(eventTriggersRefresh({ type: 'change' })).toBeTrue();
      expect(eventTriggersRefresh({ type: 'sync' })).toBeTrue();
    });

    it('ignora eventos que no afectan a la lista de intents', () => {
      expect(eventTriggersRefresh({ type: 'approval' })).toBeFalse();
      expect(eventTriggersRefresh({ type: 'notify' })).toBeFalse();
      expect(eventTriggersRefresh(null)).toBeFalse();
      expect(eventTriggersRefresh(undefined)).toBeFalse();
    });
  });

  describe('parseProblem', () => {
    it('lee un error RFC 9457', () => {
      const problem = parseProblem(
        { type: 'about:blank', title: 'Fallo del servidor', status: 500, detail: 'No se pudo leer el workspace' },
        500,
      );
      expect(problem.title).toBe('Fallo del servidor');
      expect(problem.status).toBe(500);
      expect(problem.detail).toBe('No se pudo leer el workspace');
    });

    it('tolera el formato legado { error }', () => {
      const problem = parseProblem({ error: 'no encontrado' }, 404);
      expect(problem.title).toBe('no encontrado');
      expect(problem.status).toBe(404);
    });

    it('usa un mensaje claro cuando no hay cuerpo', () => {
      const problem = parseProblem(null, 0);
      expect(problem.status).toBe(0);
      expect(problem.title).toContain('No se pudo conectar');
    });
  });
});

describe('unidades y bolts en el detalle', () => {
  it('adapta las unidades con su Bolt, estado y etapa activa', () => {
    const detail = adaptIntentDetail({
      dirName: 'x',
      live: { unit: 'u1-alpha', stage: 'code-generation' },
      units: [
        {
          id: 'u1',
          dir: 'u1-alpha',
          kind: 'service',
          complexity: 'M',
          bolt: 'Bolt 1',
          status: 'running',
          percent: 40,
          stages: [
            { name: 'functional-design', files: 2, done: true },
            { name: 'code-generation', files: 1, done: false },
          ],
        },
      ],
    });

    expect(detail.units.length).toBe(1);
    expect(detail.units[0].id).toBe('U1');
    expect(detail.units[0].bolt).toBe('Bolt 1');
    expect(detail.units[0].currentStage).toBe('code-generation');
    expect(detail.units[0].stages[1].active).toBeTrue();
  });

  it('tolera unidades ausentes o nulas', () => {
    expect(adaptIntentDetail({ dirName: 'x' }).units).toEqual([]);
    expect(adaptIntentDetail({ dirName: 'x', units: [null] }).units).toEqual([]);
  });
});
