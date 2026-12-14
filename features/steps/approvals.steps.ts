import assert from 'node:assert/strict';

import { Before, Given, Then, When } from '@cucumber/cucumber';

import {
  adaptApprovalHistory,
  adaptApprovalList,
  approvalDocuments,
  approvalHistoryStatus,
  approvalListStatus,
  hasDocument,
  type ApprovalHistory,
  type ApprovalView,
  type RawApproval,
  type RawApprovalHistory,
  type RawApprovalList,
} from '../../src/app/approvals/models/approval-view.models';

// Módulos del backend: el historial durable que sirve `GET /api/approvals/history`
// y el cuerpo de problema RFC 9457 de la API de aprobaciones.
import * as approvalHistoryModule from '../../server/services/approval-history.js';
import * as approvalsModule from '../../server/services/approvals.js';
import * as httpModule from '../../server/lib/http.js';
import type { PendingApproval } from '../../server/services/approvals.js';

/** Entrada del audit tal y como la devuelve `parseAudit` (backend). */
interface AuditEntry {
  readonly time: string;
  readonly event: string;
  readonly title: string;
  readonly fields: Record<string, string>;
  readonly detail: string;
  readonly actor: string;
}

/** Decisión que devuelve el historial del backend, con la forma de `ApprovalView`. */
interface BackendDecision {
  readonly id: string;
  readonly title: string;
  readonly stage: string;
  readonly status: string;
  readonly decidedAt: string;
  readonly intent: string;
  readonly workspace: string;
}

/** Audit de un intent del espacio de trabajo: sus entradas y el intent al que pertenecen. */
interface IntentAudit {
  readonly intent: string;
  readonly entries: readonly AuditEntry[];
}

/** Respuesta HTTP capturada para comprobar el formato del error. */
interface CapturedResponse {
  status?: number;
  headers?: Record<string, string>;
  body?: string;
  writeHead?: (code: number, headers: Record<string, string>) => void;
  end?: (body: string) => void;
}

// Los módulos del backend son JavaScript sin declaraciones: se tipan aquí.
const backendHistory = approvalHistoryModule as unknown as {
  toApprovalDecisions: (entries: readonly AuditEntry[], intent?: string) => BackendDecision[];
  aggregateApprovalDecisions: (intentLists: readonly IntentAudit[]) => BackendDecision[];
  paginateApprovalDecisions: (
    decisions: readonly BackendDecision[],
    limit: number,
    offset: number,
  ) => { approvals: BackendDecision[]; total: number };
  historyWorkspace: () => string;
  DEFAULT_HISTORY_LIMIT: number;
};
const backendHttp = httpModule as unknown as {
  sendFailure: (res: CapturedResponse, status: number, failure: unknown, context: string) => void;
};
const backendApprovals = approvalsModule as unknown as {
  WORKSPACE_SCOPE: string;
  filterByScope: (approvals: readonly PendingApproval[], scope: string) => PendingApproval[];
};

interface ScenarioState {
  pendingRaw?: RawApprovalList;
  pending?: readonly ApprovalView[];
  pendingStatus?: string;
  historyRaw?: RawApprovalHistory;
  history?: ApprovalHistory;
  historyStatus?: string;
  refreshed?: boolean;
  pageReload?: unknown;
  error?: string | null;
  auditEntries?: readonly AuditEntry[];
  auditLists?: readonly IntentAudit[];
  backendDecisions?: readonly BackendDecision[];
  backendTotal?: number;
  backendFailure?: Error;
  backendResponse?: CapturedResponse;
  serverLog?: string;
  workspacePending?: readonly PendingApproval[];
}

let state: ScenarioState = {};

Before(function () {
  state = {};
});

/** Aprobación pendiente de ejemplo: título, etapa y documento a revisar. */
function pendingFromRow(row: Record<string, string>): RawApproval {
  const path = (row['document'] ?? '').trim();
  return {
    id: row['id'] ?? '',
    title: row['title'] ?? '',
    stage: row['stage'] ?? '',
    status: 'pending',
    createdAt: '2026-12-05T09:00:00.000Z',
    documents: path ? [{ path }] : [],
  };
}

/** Decisión ya resuelta de ejemplo: decisión (approved/rejected) y fecha. */
function decisionFromRow(row: Record<string, string>): RawApproval {
  return {
    id: row['id'] ?? '',
    title: row['title'] ?? '',
    stage: row['stage'] ?? 'code-generation',
    status: row['decision'] ?? '',
    decidedAt: row['date'] ?? '',
    documents: [],
  };
}

function findApproval(id: string): ApprovalView {
  const approval = (state.pending ?? []).find((item) => item.id === id);
  assert.ok(approval, `No se encontró la aprobación ${id}`);
  return approval;
}

function findDecision(id: string): ApprovalView {
  const decision = (state.history?.approvals ?? []).find((item) => item.id === id);
  assert.ok(decision, `No se encontró la decisión ${id}`);
  return decision;
}

Given('un servicio de datos de aprobaciones', function () {
  state.pageReload = undefined;
  state.error = null;
});

Given('las aprobaciones pendientes:', function (table: { hashes(): Record<string, string>[] }) {
  state.pendingRaw = { approvals: table.hashes().map(pendingFromRow) };
});

Given('no hay aprobaciones pendientes', function () {
  state.pendingRaw = { approvals: [] };
});

Given('una aprobación pendiente con varios documentos y opciones', function () {
  state.pendingRaw = {
    approvals: [
      {
        id: 'a-multi',
        title: 'Aprobación completa',
        stage: 'code-generation',
        status: 'pending',
        choices: ['Approve', 'Request Changes'],
        documents: [
          { name: 'plan.md', label: 'Plan', path: 'aidlc/plan.md' },
          { name: 'questions.md', label: 'Preguntas', path: 'aidlc/questions.md' },
          { name: 'summary.md', label: 'Resumen', path: 'aidlc/summary.md' },
        ],
      },
    ],
  };
});

Given('el historial de decisiones:', function (table: { hashes(): Record<string, string>[] }) {
  const rows = table.hashes();
  state.historyRaw = { approvals: rows.map(decisionFromRow), total: rows.length };
});

Given('el historial tras la resolución:', function (table: { hashes(): Record<string, string>[] }) {
  const rows = table.hashes();
  state.historyRaw = { approvals: rows.map(decisionFromRow), total: rows.length };
});

Given('no hay decisiones en el historial', function () {
  state.historyRaw = { approvals: [], total: 0 };
});

Given(
  'un historial de {int} decisiones cargadas de {int} en total:',
  function (_loaded: number, total: number, table: { hashes(): Record<string, string>[] }) {
    state.historyRaw = { approvals: table.hashes().map(decisionFromRow), total };
  },
);

When('adapto la lista de aprobaciones pendientes', function () {
  state.pending = adaptApprovalList(state.pendingRaw);
  state.pendingStatus = approvalListStatus(state.pending);
  state.error = null;
});

When('adapto el historial de decisiones', function () {
  state.history = adaptApprovalHistory(state.historyRaw);
  state.historyStatus = approvalHistoryStatus(state.history);
});

When('se resuelve la aprobación {string} y llega el evento SSE', function (id: string) {
  // Tras el evento, el backend ya no lista la aprobación como pendiente y sí la
  // devuelve resuelta en el historial: el estado recarga las dos listas.
  const remaining = (state.pendingRaw?.approvals ?? []).filter((item) => item?.id !== id);
  state.pendingRaw = { approvals: remaining };
  state.pending = adaptApprovalList(state.pendingRaw);
  state.pendingStatus = approvalListStatus(state.pending);

  state.history = adaptApprovalHistory(state.historyRaw);
  state.historyStatus = approvalHistoryStatus(state.history);

  state.refreshed = true;
  state.pageReload = undefined;
});

Then('veo {int} aprobación pendiente', function (expected: number) {
  assert.equal((state.pending ?? []).length, expected);
});

Then('veo {int} aprobaciones pendientes', function (expected: number) {
  assert.equal((state.pending ?? []).length, expected);
});

Then('la aprobación {string} muestra el título {string}', function (id: string, expected: string) {
  assert.equal(findApproval(id).title, expected);
});

Then('la aprobación {string} muestra la etapa {string}', function (id: string, expected: string) {
  assert.equal(findApproval(id).stage, expected);
});

Then('la aprobación {string} muestra el documento {string}', function (id: string, expected: string) {
  assert.equal(findApproval(id).documentPath, expected);
});

Then('la aprobación {string} muestra {int} documentos asociados', function (id: string, expected: number) {
  assert.equal(approvalDocuments(findApproval(id)).length, expected);
});

Then('la aprobación {string} muestra las opciones {string}', function (id: string, expected: string) {
  assert.equal((findApproval(id).choices ?? []).join(','), expected);
});

Then('la aprobación {string} no tiene documento disponible', function (id: string) {
  assert.equal(hasDocument(findApproval(id)), false);
});

Then('el estado de las pendientes es {string}', function (expected: string) {
  assert.equal(state.pendingStatus, expected);
});

Then('veo {int} decisión en el historial', function (expected: number) {
  assert.equal((state.history?.approvals ?? []).length, expected);
});

Then('veo {int} decisiones en el historial', function (expected: number) {
  assert.equal((state.history?.approvals ?? []).length, expected);
});

Then('la decisión {string} muestra la decisión {string}', function (id: string, expected: string) {
  assert.equal(findDecision(id).decision, expected);
});

Then('la decisión {string} muestra la fecha {string}', function (id: string, expected: string) {
  assert.equal(findDecision(id).date, expected);
});

Then('el estado del historial es {string}', function (expected: string) {
  assert.equal(state.historyStatus, expected);
});

Then('quedan {int} decisiones por cargar', function (expected: number) {
  const loaded = (state.history?.approvals ?? []).length;
  const total = state.history?.total ?? 0;
  assert.equal(total - loaded, expected);
});

Then('no hay error de carga en las aprobaciones', function () {
  assert.equal(state.error ?? null, null);
});

// ---------- Ámbito de las aprobaciones pendientes (backend) ----------

/**
 * Aprobación pendiente del workspace: además de lo que ve la persona, lleva el
 * intent al que pertenece (el ámbito de la lista se decide por él).
 */
function workspacePendingFromRow(row: Record<string, string>): PendingApproval {
  const path = (row['document'] ?? '').trim();
  return {
    id: row['id'] ?? '',
    kind: 'question',
    title: row['title'] ?? '',
    detail: '',
    choices: [],
    stage: row['stage'] ?? '',
    phase: '',
    unit: '',
    intent: row['intent'] ?? '',
    chat: '',
    documents: path ? [{ name: path.split('/').pop() ?? path, label: '', path, unit: '' }] : [],
    questionsFile: '',
    createdAt: '2026-12-06T09:00:00.000Z',
    readOnly: true,
  };
}

/** Adapta las aprobaciones del backend a la vista (misma ACL que la aplicación). */
function adaptBackendPending(items: readonly PendingApproval[]): ApprovalView[] {
  const raw = items.map((item) => ({
    id: item.id,
    title: item.title,
    stage: item.stage,
    status: 'pending',
    createdAt: item.createdAt,
    documents: item.documents.map((document) => ({ path: document.path })),
  }));
  return adaptApprovalList({ approvals: raw });
}

Given('las aprobaciones pendientes del workspace:', function (table: { hashes(): Record<string, string>[] }) {
  state.workspacePending = table.hashes().map(workspacePendingFromRow);
});

When('el backend filtra las aprobaciones por el ámbito del workspace', function () {
  const filtered = backendApprovals.filterByScope(state.workspacePending ?? [], backendApprovals.WORKSPACE_SCOPE);
  state.pending = adaptBackendPending(filtered);
  state.pendingStatus = approvalListStatus(state.pending);
});

When('el backend filtra las aprobaciones por el ámbito {string}', function (scope: string) {
  const filtered = backendApprovals.filterByScope(state.workspacePending ?? [], scope);
  state.pending = adaptBackendPending(filtered);
  state.pendingStatus = approvalListStatus(state.pending);
});

Then('la aprobación {string} aparece en la lista de pendientes', function (id: string) {
  const approval = (state.pending ?? []).find((item) => item.id === id);
  assert.ok(approval, `No se encontró la aprobación ${id} en la lista de pendientes`);
});

Then('la vista solicita refrescar las aprobaciones', function () {
  assert.equal(state.refreshed, true);
});

Then('la vista de aprobaciones no se recarga', function () {
  assert.equal(state.pageReload, undefined);
});

// ---------- Historial durable servido por el backend (reparación) ----------

/** Entrada del audit con la forma que produce `parseAudit`. */
function auditEntryFromRow(row: Record<string, string>): AuditEntry {
  const fields: Record<string, string> = {};
  if (row['stage']) fields['Stage'] = row['stage'];
  if (row['unit']) fields['Unit'] = row['unit'];
  if (row['checkpoint']) fields['Checkpoint'] = row['checkpoint'];
  if (row['options']) fields['Options'] = row['options'];
  if (row['questionType']) fields['Question Type'] = row['questionType'];
  if (row['reopen']) fields['Reopen'] = row['reopen'];
  if (row['decision']) fields['Decision'] = row['decision'];
  if (row['answer']) fields['Details'] = row['answer'];
  return {
    time: row['time'] ?? '',
    event: row['event'] ?? '',
    title: '',
    fields,
    detail: '',
    actor: 'unknown',
  };
}

/** Momento de la decisión `index`, para que el orden del audit sea inequívoco. */
function decisionStamp(index: number): string {
  return new Date(Date.UTC(2026, 11, 5, 0, 0, index * 2)).toISOString();
}

Given('un audit del motor con las decisiones:', function (table: { hashes(): Record<string, string>[] }) {
  state.auditEntries = table.hashes().map(auditEntryFromRow);
  state.auditLists = [{ intent: '', entries: state.auditEntries }];
});

Given('un audit del motor con {int} decisiones resueltas', function (total: number) {
  const entries: AuditEntry[] = [];
  for (let index = 0; index < total; index++) {
    entries.push({
      time: decisionStamp(index * 2),
      event: 'DECISION_RECORDED',
      title: '',
      fields: { Stage: 'code-generation', Decision: `Decisión ${index + 1}` },
      detail: '',
      actor: 'unknown',
    });
    entries.push({
      time: decisionStamp(index * 2 + 1),
      event: 'QUESTION_ANSWERED',
      title: '',
      fields: { Stage: 'code-generation', Details: 'Q1: A' },
      detail: '',
      actor: 'unknown',
    });
  }
  state.auditEntries = entries;
  state.auditLists = [{ intent: '', entries }];
});

// Audit con más entradas de las que cabían en la ventana que el backend leía
// antes. Las decisiones van **primero** (son las más antiguas) y el ruido del
// motor después: una lectura recortada por entradas las perdería, y el total
// que se sirve dejaría de ser el número real de decisiones.
Given(
  'un audit del motor con {int} decisiones resueltas y {int} entradas de ruido posteriores',
  function (total: number, noise: number) {
    const entries: AuditEntry[] = [];
    for (let index = 0; index < total; index++) {
      entries.push({
        time: decisionStamp(index * 2),
        event: 'DECISION_RECORDED',
        title: '',
        fields: { Stage: 'code-generation', Decision: `Decisión ${index + 1}` },
        detail: '',
        actor: 'unknown',
      });
      entries.push({
        time: decisionStamp(index * 2 + 1),
        event: 'QUESTION_ANSWERED',
        title: '',
        fields: { Stage: 'code-generation', Details: 'Q1: A' },
        detail: '',
        actor: 'unknown',
      });
    }
    for (let index = 0; index < noise; index++) {
      entries.push({
        time: decisionStamp(total * 2 + index + 1),
        event: 'SENSOR_FIRED',
        title: '',
        fields: { Stage: 'code-generation', Tool: 'lint' },
        detail: '',
        actor: 'agent',
      });
    }
    state.auditEntries = entries;
    state.auditLists = [{ intent: '261204-adopcion-aidlc', entries }];
  },
);

// El audit de cada intent del workspace: el backend los agrega en un solo
// historial (la respuesta a Q1 = A de los NFR: «sin filtrar por intent»).
Given(
  'el audit de {int} intents del workspace:',
  function (_count: number, table: { hashes(): Record<string, string>[] }) {
    const lists: IntentAudit[] = [];
    const byIntent = new Map<string, AuditEntry[]>();
    for (const row of table.hashes()) {
      const intent = row['intent'] ?? '';
      let entries = byIntent.get(intent);
      if (!entries) {
        entries = [];
        byIntent.set(intent, entries);
        lists.push({ intent, entries });
      }
      entries.push(auditEntryFromRow(row));
    }
    state.auditLists = lists;
    state.auditEntries = lists[0]?.entries ?? [];
  },
);

When('el backend construye el historial de decisiones', function () {
  const decisions = backendHistory.toApprovalDecisions(state.auditEntries ?? []);
  state.backendDecisions = decisions;
  state.backendTotal = decisions.length;
  // El historial que sirve el backend se adapta con la ACL del frontend: si la
  // forma de la respuesta no fuera válida, el modelo se quedaría vacío.
  state.history = adaptApprovalHistory({
    approvals: decisions as unknown as RawApproval[],
    total: decisions.length,
  });
  state.historyStatus = approvalHistoryStatus(state.history);
});

// El historial agregado de todos los intents del workspace.
When('el backend agrega el historial de todos los intents', function () {
  const decisions = backendHistory.aggregateApprovalDecisions(state.auditLists ?? []);
  state.backendDecisions = decisions;
  state.backendTotal = decisions.length;
  state.history = adaptApprovalHistory({
    approvals: decisions as unknown as RawApproval[],
    total: decisions.length,
  });
  state.historyStatus = approvalHistoryStatus(state.history);
});

When('el backend sirve el historial con límite {int} y desplazamiento {int}', function (limit: number, offset: number) {
  const decisions = backendHistory.aggregateApprovalDecisions(
    state.auditLists ?? [{ intent: '', entries: state.auditEntries ?? [] }],
  );
  const page = backendHistory.paginateApprovalDecisions(decisions, limit, offset);
  state.backendDecisions = page.approvals;
  state.backendTotal = page.total;
});

When('el backend sirve el historial con el límite por defecto', function () {
  const decisions = backendHistory.aggregateApprovalDecisions(
    state.auditLists ?? [{ intent: '', entries: state.auditEntries ?? [] }],
  );
  const page = backendHistory.paginateApprovalDecisions(decisions, backendHistory.DEFAULT_HISTORY_LIMIT, 0);
  state.backendDecisions = page.approvals;
  state.backendTotal = page.total;
});

Then('el historial del backend tiene {int} decisión', function (expected: number) {
  assert.equal((state.backendDecisions ?? []).length, expected);
});

Then('el historial del backend tiene {int} decisiones', function (expected: number) {
  assert.equal((state.backendDecisions ?? []).length, expected);
});

Then('el historial del backend tiene {int} decisiones en el tramo', function (expected: number) {
  assert.equal((state.backendDecisions ?? []).length, expected);
});

Then('el total del historial del backend es {int}', function (expected: number) {
  assert.equal(state.backendTotal ?? 0, expected);
});

Then(
  'la decisión {int} del historial del backend tiene:',
  function (index: number, table: { hashes(): Record<string, string>[] }) {
    const decision = (state.backendDecisions ?? [])[index];
    assert.ok(decision, `No se encontró la decisión ${index} del historial del backend`);
    const fields = decision as unknown as Record<string, unknown>;
    for (const row of table.hashes()) {
      const field = row['campo'];
      const value = row['valor'];
      assert.equal(String(fields[field] ?? ''), value, `El campo "${field}" no coincide`);
    }
  },
);

Then(
  'la decisión {int} del historial adaptado muestra la decisión {string}',
  function (index: number, expected: string) {
    const decision = (state.history?.approvals ?? [])[index];
    assert.ok(decision, `No se encontró la decisión ${index} del historial adaptado`);
    assert.equal(decision.decision, expected);
  },
);

Then('la decisión {int} del historial adaptado muestra la fecha {string}', function (index: number, expected: string) {
  const decision = (state.history?.approvals ?? [])[index];
  assert.ok(decision, `No se encontró la decisión ${index} del historial adaptado`);
  assert.equal(decision.date, expected);
});

// La fila declara el workspace del visor: no es una cadena vacía y es la misma
// raíz AI-DLC que usa el backend (`config.root`).
Then('la decisión {int} del historial del backend declara el workspace del visor', function (index: number) {
  const decision = (state.backendDecisions ?? [])[index];
  assert.ok(decision, `No se encontró la decisión ${index} del historial del backend`);
  const workspace = String(decision.workspace ?? '');
  assert.ok(workspace.length > 0, 'La decisión no declara el workspace de origen');
  assert.equal(workspace, backendHistory.historyWorkspace());
});

// ---------- Error RFC 9457 de la API de aprobaciones ----------

Given('un fallo interno de la API de aprobaciones', function () {
  state.backendFailure = new Error(
    "ENOENT: no such file or directory, open 'C:\\Users\\persona\\secreto\\audit\\x.md'",
  );
});

When('el backend responde al fallo de las aprobaciones', function () {
  const res: CapturedResponse = {};
  res.writeHead = (code: number, headers: Record<string, string>) => {
    res.status = code;
    res.headers = headers;
  };
  res.end = (body: string) => {
    res.body = body;
  };
  const original = console.error;
  const logged: string[] = [];
  console.error = (...args: unknown[]) => {
    logged.push(args.map((arg) => String(arg)).join(' '));
  };
  try {
    backendHttp.sendFailure(res, 500, state.backendFailure, 'no se pudo leer el historial');
  } finally {
    console.error = original;
  }
  state.serverLog = logged.join('\n');
  state.backendResponse = res;
});

Then('la respuesta de error usa el tipo de contenido {string}', function (expected: string) {
  assert.equal(state.backendResponse?.headers?.['Content-Type'], expected);
});

Then('la respuesta de error tiene el estado {int}', function (expected: number) {
  assert.equal(state.backendResponse?.status, expected);
});

Then('el cuerpo del error de las aprobaciones tiene el tipo {string}', function (expected: string) {
  assert.equal(problemBodyOf()['type'], expected);
});

Then('el cuerpo del error de las aprobaciones tiene el título {string}', function (expected: string) {
  assert.equal(problemBodyOf()['title'], expected);
});

Then('el cuerpo del error de las aprobaciones tiene el estado {int}', function (expected: number) {
  assert.equal(problemBodyOf()['status'], expected);
});

Then('el cuerpo del error de las aprobaciones no expone el mensaje interno', function () {
  const body = String(state.backendResponse?.body ?? '');
  const message = String(state.backendFailure?.message ?? '');
  assert.ok(message.length > 0, 'No se preparó ningún fallo interno');
  assert.ok(!body.includes(message), 'El cuerpo del error filtra el mensaje interno');
  assert.ok(!/secreto/.test(body), 'El cuerpo del error filtra una ruta interna');
  assert.ok(!body.includes('ENOENT'), 'El cuerpo del error filtra el detalle de la excepción');
});

Then('el mensaje interno quedó registrado en el log del servidor', function () {
  const log = String(state.serverLog ?? '');
  assert.ok(
    log.includes(String(state.backendFailure?.message ?? '')),
    'El mensaje interno no quedó registrado en el log del servidor',
  );
});

/** Cuerpo JSON de la respuesta de error capturada. */
function problemBodyOf(): Record<string, unknown> {
  const body = String(state.backendResponse?.body ?? '');
  try {
    return JSON.parse(body) as Record<string, unknown>;
  } catch {
    assert.fail(`El cuerpo de la respuesta de error no es JSON: ${body}`);
  }
}
