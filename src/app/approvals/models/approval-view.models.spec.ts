import {
  adaptApproval,
  adaptApprovalHistory,
  adaptApprovalList,
  approvalHistoryStatus,
  approvalListStatus,
  hasDocument,
  type RawApproval,
} from './approval-view.models';

function pendingRaw(): RawApproval {
  return {
    id: 'a1',
    title: 'Aprobación del plan',
    stage: 'code-generation',
    status: 'pending',
    createdAt: '2026-12-05T09:00:00.000Z',
    documents: [{ path: 'aidlc/spaces/default/intents/x/plan.md' }],
  };
}

function decidedRaw(decision: string): RawApproval {
  return {
    id: 'h1',
    title: 'Aprobación de la etapa',
    stage: 'code-generation',
    status: decision,
    decidedAt: '2026-12-05T10:00:00.000Z',
    documents: [],
  };
}

/** Decisión ya resuelta que además declara de qué trabajo viene (C3 ampliado). */
function decidedRawWithOrigin(intent: string, workspace: string): RawApproval {
  return {
    ...decidedRaw('approved'),
    id: `h-${intent}`,
    intent,
    workspace,
  };
}

describe('approval-view.models', () => {
  describe('adaptApproval', () => {
    it('adapta la aprobación de AI-DLC al view model C3', () => {
      const approval = adaptApproval(pendingRaw());

      expect(approval.id).toBe('a1');
      expect(approval.title).toBe('Aprobación del plan');
      expect(approval.stage).toBe('code-generation');
      expect(approval.documentPath).toBe('aidlc/spaces/default/intents/x/plan.md');
      expect(approval.decision).toBe('');
      expect(approval.date).toBe('');
    });

    it('deja el documento vacío cuando la aprobación no trae documento', () => {
      const approval = adaptApproval({ ...pendingRaw(), documents: [] });

      expect(approval.documentPath).toBe('');
      expect(hasDocument(approval)).toBeFalse();
    });

    it('tolera una aprobación ausente o sin campos', () => {
      const approval = adaptApproval(null);

      expect(approval.id).toBe('');
      expect(approval.title).toBe('');
      expect(approval.stage).toBe('');
      expect(approval.documentPath).toBe('');
      expect(approval.decision).toBe('');
      expect(approval.date).toBe('');
    });

    it('mapea la decisión y la fecha de una aprobación resuelta', () => {
      const approval = adaptApproval(decidedRaw('approved'));

      expect(approval.decision).toBe('approved');
      expect(approval.date).toBe('2026-12-05T10:00:00.000Z');
      expect(adaptApproval(decidedRaw('rejected')).decision).toBe('rejected');
    });

    it('conserva todos los documentos y opciones de una aprobación', () => {
      const approval = adaptApproval({
        ...pendingRaw(),
        choices: ['Approve', 'Request Changes'],
        documents: [
          { name: 'plan.md', label: 'Plan', path: 'aidlc/plan.md' },
          { name: 'questions.md', label: 'Preguntas', path: 'aidlc/questions.md' },
        ],
      });
      const extended = approval as unknown as { documents: Array<{ path: string; label: string }>; choices: string[] };
      expect(extended.documents.map((document) => document.path)).toEqual(['aidlc/plan.md', 'aidlc/questions.md']);
      expect(extended.documents.map((document) => document.label)).toEqual(['Plan', 'Preguntas']);
      expect(extended.choices).toEqual(['Approve', 'Request Changes']);
    });

    it('ignora un estado que no es una decisión', () => {
      expect(adaptApproval(decidedRaw('cancelled')).decision).toBe('');
    });

    it('mapea el intent y el workspace de origen de la fila', () => {
      const approval = adaptApproval(decidedRawWithOrigin('261204-adopcion-aidlc', 'C:\\proyectos\\visor\\aidlc'));

      expect(approval.intent).toBe('261204-adopcion-aidlc');
      expect(approval.workspace).toBe('C:\\proyectos\\visor\\aidlc');
    });

    it('deja el origen vacío cuando la fila no lo declara', () => {
      const approval = adaptApproval(decidedRaw('approved'));

      expect(approval.intent).toBe('');
      expect(approval.workspace).toBe('');
    });

    it('tolera un origen que no es texto', () => {
      const approval = adaptApproval({
        ...decidedRaw('approved'),
        intent: 42 as unknown as string,
        workspace: null as unknown as string,
      });

      expect(approval.intent).toBe('');
      expect(approval.workspace).toBe('');
    });
  });

  describe('adaptApprovalList', () => {
    it('adapta la lista y omite las entradas nulas', () => {
      const list = adaptApprovalList({ approvals: [pendingRaw(), null, decidedRaw('approved')] });

      expect(list.length).toBe(2);
      expect(list[0].id).toBe('a1');
      expect(list[1].decision).toBe('approved');
    });

    it('devuelve una lista vacía si la respuesta no trae aprobaciones', () => {
      expect(adaptApprovalList(null).length).toBe(0);
      expect(adaptApprovalList({ approvals: null }).length).toBe(0);
    });
  });

  describe('adaptApprovalHistory', () => {
    it('devuelve el tramo cargado y el total de decisiones', () => {
      const history = adaptApprovalHistory({ approvals: [decidedRaw('approved')], total: 5 });

      expect(history.approvals.length).toBe(1);
      expect(history.total).toBe(5);
    });

    it('usa el tramo cargado como total cuando el backend no lo informa', () => {
      const history = adaptApprovalHistory({ approvals: [decidedRaw('approved')] });

      expect(history.total).toBe(1);
    });

    it('conserva el origen de cada fila del historial', () => {
      const history = adaptApprovalHistory({
        approvals: [
          decidedRawWithOrigin('261204-adopcion-aidlc', 'C:\\proyectos\\visor\\aidlc'),
          decidedRawWithOrigin('261205-otro-intent', 'C:\\proyectos\\visor\\aidlc'),
        ],
        total: 2,
      });

      expect(history.approvals[0].intent).toBe('261204-adopcion-aidlc');
      expect(history.approvals[1].intent).toBe('261205-otro-intent');
      expect(history.approvals[1].workspace).toBe('C:\\proyectos\\visor\\aidlc');
    });
  });

  describe('approvalListStatus', () => {
    it('informa de una lista vacía', () => {
      expect(approvalListStatus([])).toBe('empty');
    });

    it('informa de éxito cuando todas las aprobaciones traen documento', () => {
      const list = adaptApprovalList({ approvals: [pendingRaw()] });

      expect(approvalListStatus(list)).toBe('success');
    });

    it('informa de estado parcial cuando alguna aprobación no trae documento', () => {
      const list = adaptApprovalList({ approvals: [pendingRaw(), { ...pendingRaw(), id: 'a2', documents: [] }] });

      expect(approvalListStatus(list)).toBe('partial');
    });
  });

  describe('approvalHistoryStatus', () => {
    it('informa de un historial vacío', () => {
      expect(approvalHistoryStatus({ approvals: [], total: 0 })).toBe('empty');
    });

    it('informa de éxito cuando el tramo cargado cubre el total', () => {
      const history = adaptApprovalHistory({ approvals: [decidedRaw('approved')], total: 1 });

      expect(approvalHistoryStatus(history)).toBe('success');
    });

    it('informa de estado parcial cuando queda tramo por cargar', () => {
      const history = adaptApprovalHistory({ approvals: [decidedRaw('approved')], total: 5 });

      expect(approvalHistoryStatus(history)).toBe('partial');
    });
  });

  describe('hasDocument', () => {
    it('distingue la aprobación con documento de la que no lo tiene', () => {
      expect(hasDocument(adaptApproval(pendingRaw()))).toBeTrue();
      expect(hasDocument(adaptApproval({ ...pendingRaw(), documents: [] }))).toBeFalse();
    });
  });
});
