'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_HISTORY_LIMIT = void 0;
exports.toApprovalDecisions = toApprovalDecisions;
exports.aggregateApprovalDecisions = aggregateApprovalDecisions;
exports.mergeDecisions = mergeDecisions;
exports.paginateApprovalDecisions = paginateApprovalDecisions;
exports.listApprovalHistory = listApprovalHistory;
exports.historyWorkspace = historyWorkspace;
// Historial durable de decisiones de aprobación.
//
// La fuente es el audit del motor, no el store en memoria: `store.syncExternal`
// borra del `Map` las aprobaciones que ya no están pendientes, así que el store
// no puede conservar lo ya decidido (el historial quedaba siempre vacío). El
// audit, en cambio, registra la decisión que se pide a la persona
// (`DECISION_RECORDED`) y la respuesta con la que queda resuelta
// (`QUESTION_ANSWERED`), y ambos sobreviven a la sincronización.
//
// Alcance: el historial abarca **todo el espacio de trabajo**, no solo el intent
// activo (NFR Requirements Q1 = A: «sin filtrar por intent»): se lee el audit de
// cada intent del espacio y se pagina el conjunto agregado.
//
// Paginación: se pagina sobre las **decisiones**, no sobre las entradas del
// audit. El audit se lee entero —el motor escribe mucho ruido (guardas,
// sensores, artefactos)— y el recorte por entradas escondía decisiones y
// hacía que `total` fuera un número parcial en vez del real.
//
// Origen de cada fila: cada decisión declara el **intent** del que viene y el
// **workspace** (la raíz AI-DLC, `config.root`). Sin eso, dos filas de trabajos
// distintos eran indistinguibles en el panel (C3 ampliado en el loop-back 4).
//
// Las decisiones de puerta del motor (`GATE_APPROVED` / `GATE_REJECTED`) también
// entran en el historial: son las que llevan la decisión explícita de la persona
// y su fecha, que es lo que pide AC3.2.1. Las reaperturas de etapa que escribió
// el motor (`Reopen: jump`, `Reopen: redo`) quedan fuera: no son decisiones de
// la persona. `Reopen: change`, en cambio, es la petición de cambios de la
// persona: esa sí entra, como rechazo.
const crypto = require('crypto');
const { config } = require('../infra/config');
const { path, listDir, statSafe } = require('../lib/fs-utils');
const { spaceDir, parseAudit } = require('./aidlc');
const { listIntentNames } = require('./approvals');
// Eventos del audit que forman una decisión registrada:
//  - `DECISION_RECORDED`: el motor deja registrada la decisión que pide a la
//    persona (el texto de la pregunta y sus opciones).
//  - `QUESTION_ANSWERED`: la persona contesta y la decisión queda resuelta.
//  - `GATE_APPROVED` / `GATE_REJECTED`: la persona aprueba o rechaza la puerta
//    de una etapa (o de una unidad). Llevan su propia decisión y su fecha.
//  - `PLAN_APPROVAL_RECORDED`: la persona aprobó el plan de una etapa.
//  - `SUMMARY_CONFIRMATION_RECORDED`: la persona confirmó el resumen de una etapa.
const DECISION_EVENT = 'DECISION_RECORDED';
const ANSWERED_EVENT = 'QUESTION_ANSWERED';
const GATE_APPROVED_EVENT = 'GATE_APPROVED';
const GATE_REJECTED_EVENT = 'GATE_REJECTED';
const PLAN_APPROVAL_EVENT = 'PLAN_APPROVAL_RECORDED';
const SUMMARY_CONFIRMATION_EVENT = 'SUMMARY_CONFIRMATION_RECORDED';
// El audit se lee **entero**: el recorte por entradas de audit descartaba
// decisiones reales y hacía que `total` fuera parcial. La paginación se aplica
// después, sobre el conjunto de decisiones (NFR4.2).
const FULL_AUDIT_LIMIT = Number.MAX_SAFE_INTEGER;
// Tramo por defecto del historial (NFR4.2): las 100 decisiones más recientes.
const DEFAULT_HISTORY_LIMIT = config.approvalHistoryLimit;
exports.DEFAULT_HISTORY_LIMIT = DEFAULT_HISTORY_LIMIT;
// Marcadores de rechazo en la respuesta registrada: si la persona pide cambios,
// la decisión es «rechazada»; en cualquier otro caso la decisión está
// «aprobada». Los marcadores se comparan en minúsculas.
const REJECTION_MARKERS = [
    'request change', // «Request changes» / «Request change»
    'changes requested',
    'reject', // «reject» / «rejected»
    'rechaz', // «rechazar» / «rechazada»
    'no aprobado',
];
// Valores de `Reopen` con los que el motor reabre una etapa **por su cuenta**:
// `jump` (`/aidlc --stage <etapa>`) y `redo` (reentrada). El tercer valor,
// `change`, es la **petición de cambios de la persona**: no es una reapertura
// del motor sino una decisión suya, y por eso sí entra en el historial (como
// rechazo). Es la misma regla que aplica el motor en `rejectionIsFreshAttempt()`
// (`.aidlc/tools/aidlc-lib.ts`).
const ENGINE_REOPEN_VALUES = new Set(['jump', 'redo']);
// Decisiones ya traducidas de cada intent, con la firma del audit que las
// originó: si el audit no cambia, no se vuelve a leer ni a traducir.
const decisionCache = new Map();
// Valor de un campo del audit (`parseAudit` deja los pares "**Campo**: valor"
// en `fields`).
function fieldOf(fields, name) {
    const value = fields ? fields[name] : '';
    return typeof value === 'string' ? value.trim() : '';
}
// Etapa del flujo donde se decidió.
function stageOf(fields) {
    return fieldOf(fields, 'Stage');
}
// Unidad del flujo donde se decidió (la construcción aprueba por unidad).
function unitOf(fields) {
    return fieldOf(fields, 'Unit');
}
// Título de la decisión: el texto de la pregunta que registró el motor.
function titleOf(fields) {
    return fieldOf(fields, 'Decision');
}
// Respuesta de la persona a la decisión.
function answerOf(fields) {
    return fieldOf(fields, 'Details') || fieldOf(fields, 'Person Reply');
}
// ¿La respuesta pide cambios? Entonces la decisión es «rechazada».
function isRejection(answer) {
    const text = String(answer || '').toLowerCase();
    return REJECTION_MARKERS.some((marker) => text.includes(marker));
}
// ¿La pregunta registrada es la de una puerta (la de un checkpoint de
// construcción o la de una aprobación de plan)? El audit las marca con su
// `Checkpoint`, con su `Question Type` o con sus opciones («Approve» /
// «Request Changes»). Las preguntas ordinarias no llevan nada de eso.
function isGateQuestion(fields) {
    const questionType = fieldOf(fields, 'Question Type').toLowerCase();
    if (questionType === 'gate' || questionType === 'unit-checkpoint')
        return true;
    const options = fieldOf(fields, 'Options').toLowerCase();
    return options.includes('approve');
}
// ¿La puerta la reabrió el motor por su cuenta (`Reopen: jump` o `Reopen:
// redo`)? Entonces no es una decisión de la persona, sino una reapertura de
// etapa escrita por el motor: no entra en el historial, que solo muestra
// decisiones reales (AC3.2.1). Se decide por el **valor** del campo, no por su
// presencia: `Reopen: change` es la petición de cambios de la persona y sí
// entra.
function isEngineReopen(fields) {
    return ENGINE_REOPEN_VALUES.has(fieldOf(fields, 'Reopen').toLowerCase());
}
// Título de una decisión de puerta: la etapa que se aprobó o se rechazó. La
// unidad se añade cuando el audit la registra, para que las filas del historial
// agregado del workspace se distingan entre sí.
function gateTitle(fields) {
    const stage = stageOf(fields);
    const unit = unitOf(fields);
    const base = stage ? `Aprobación de etapa: ${stage}` : 'Aprobación del motor';
    return unit ? `${base} · ${unit}` : base;
}
// Título de una decisión de plan: la etapa (y la unidad) del plan aprobado.
function planTitle(fields) {
    const stage = stageOf(fields);
    const unit = unitOf(fields);
    const base = stage ? `Aprobación del plan: ${stage}` : 'Aprobación del plan';
    return unit ? `${base} · ${unit}` : base;
}
// Título de una confirmación de resumen: la etapa (y la unidad) del resumen.
function summaryTitle(fields) {
    const stage = stageOf(fields);
    const unit = unitOf(fields);
    const base = stage ? `Confirmación del resumen: ${stage}` : 'Confirmación del resumen';
    return unit ? `${base} · ${unit}` : base;
}
// Título de reserva cuando el audit no guardó el texto de la pregunta.
function fallbackTitle(stage) {
    return stage ? `Decisión de la etapa ${stage}` : 'Decisión registrada';
}
// Identificador estable de la decisión: mismo contenido, mismo identificador.
// El intent entra en el hash para que dos decisiones iguales de trabajos
// distintos no se confundan entre sí al agregar.
function decisionId(decidedAt, stage, title, intent) {
    const hash = crypto
        .createHash('sha256')
        .update(`${decidedAt}|${intent || ''}|${stage}|${title}`, 'utf8')
        .digest('hex')
        .slice(0, 12);
    return `aidlc-decision-${hash}`;
}
// Fila de una decisión resuelta: la forma que consume la vista (C3). El
// documento va vacío: el historial registra decisiones, no documentos. La fila
// declara su origen (el intent del que viene y el workspace), para que las
// decisiones de trabajos distintos se distingan en el panel.
function makeDecision(decidedAt, stage, title, status, intent) {
    return {
        id: decisionId(decidedAt, stage, title, intent),
        title,
        stage,
        status,
        decidedAt,
        documents: [],
        intent: intent || '',
        workspace: historyWorkspace(),
    };
}
// Workspace de las decisiones: la raíz AI-DLC que está leyendo el visor.
function historyWorkspace() {
    return config.root;
}
// La última decisión pedida de la misma etapa (y de la misma unidad, cuando la
// hay): es la pregunta que estaba abierta cuando la persona respondió. Se
// consume: cada decisión pendiente se empareja con una sola respuesta.
function takeQuestion(pending, stage, unit) {
    for (let index = pending.length - 1; index >= 0; index--) {
        const question = pending[index];
        if (question.stage !== stage)
            continue;
        if (unit && question.unit && question.unit !== unit)
            continue;
        return pending.splice(index, 1)[0];
    }
    return null;
}
// Descarta de las preguntas pendientes la que este evento cierra. Si se
// quedara, una respuesta posterior de la misma etapa la emparejaría y crearía
// una fila duplicada de la misma decisión.
function dropPendingQuestion(pending, stage, unit, matches) {
    for (let index = pending.length - 1; index >= 0; index--) {
        const question = pending[index];
        if (question.stage !== stage)
            continue;
        if (unit && question.unit && question.unit !== unit)
            continue;
        if (!matches(question))
            continue;
        pending.splice(index, 1);
        return;
    }
}
// Traduce las entradas del audit a las decisiones del historial, de la más
// reciente a la más antigua. Función pura: no lee el disco, solo traduce las
// entradas que le dan. El `intent` es el trabajo al que pertenece el audit:
// cada fila lo declara para que se distinga de las de otros trabajos.
//
// Cada `QUESTION_ANSWERED` resuelve la última `DECISION_RECORDED` de la misma
// etapa y unidad (la pregunta que estaba abierta): de ahí saca el título. Una
// `DECISION_RECORDED` sin respuesta NO entra en el historial: sigue pendiente.
//
// Cada `GATE_APPROVED` / `GATE_REJECTED` es la decisión de puerta del motor:
// lleva su veredicto (aprobada/rechazada) y su fecha.
//  - Si la pregunta de esa puerta ya estaba emparejada con su respuesta
//    (`DECISION_RECORDED` + `QUESTION_ANSWERED`), la decisión ya está en el
//    historial: no se añade una fila nueva, sino que la fila existente pasa a
//    llevar el veredicto y la fecha de la puerta.
//  - Si no, la puerta es una decisión nueva y añade su propia fila, con el
//    título de la etapa y la fecha de la puerta.
//
// `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` son decisiones
// **autónomas** de la persona: cada una crea su propia fila, con su etapa, su
// título y su fecha. El flujo de plan approval que pregunta el motor no
// registra `DECISION_RECORDED`, así que no hay pregunta previa que emparejar.
function toApprovalDecisions(entries, intent = '') {
    if (!Array.isArray(entries))
        return [];
    const pending = [];
    const decisions = [];
    // Última pregunta de puerta registrada de cada etapa y unidad: la que la
    // puerta cierra.
    const gateQuestions = new Map();
    for (const entry of entries) {
        if (!entry || typeof entry !== 'object')
            continue;
        const fields = entry.fields || {};
        const time = String(entry.time || '');
        if (entry.event === DECISION_EVENT) {
            const stage = stageOf(fields);
            const unit = unitOf(fields);
            const gate = isGateQuestion(fields);
            const question = {
                stage,
                unit,
                title: titleOf(fields),
                gateTitle: gate ? gateTitle(fields) : '',
                questionType: fieldOf(fields, 'Question Type').toLowerCase(),
                checkpoint: fieldOf(fields, 'Checkpoint'),
                rowIndex: -1,
            };
            pending.push(question);
            if (gate)
                gateQuestions.set(`${stage}|${unit}`, question);
            continue;
        }
        if (entry.event === ANSWERED_EVENT) {
            const stage = stageOf(fields);
            const unit = unitOf(fields);
            const question = takeQuestion(pending, stage, unit);
            const title = (question && (question.title || question.gateTitle)) || fallbackTitle(stage);
            if (question)
                question.rowIndex = decisions.length;
            decisions.push(makeDecision(time, stage, title, isRejection(answerOf(fields)) ? 'rejected' : 'approved', intent));
            continue;
        }
        if (entry.event === PLAN_APPROVAL_EVENT || entry.event === SUMMARY_CONFIRMATION_EVENT) {
            const stage = stageOf(fields);
            const unit = unitOf(fields);
            // La pregunta que este evento cierra se descarta: si se quedara pendiente,
            // una respuesta posterior de la misma etapa la emparejaría y crearía una
            // fila duplicada de la misma decisión.
            if (entry.event === PLAN_APPROVAL_EVENT) {
                dropPendingQuestion(pending, stage, unit, (question) => question.checkpoint.toLowerCase() === 'plan-approval');
            }
            else {
                dropPendingQuestion(pending, stage, unit, (question) => question.questionType === 'summary-confirmation');
            }
            const title = entry.event === PLAN_APPROVAL_EVENT ? planTitle(fields) : summaryTitle(fields);
            const status = isRejection(answerOf(fields)) ? 'rejected' : 'approved';
            decisions.push(makeDecision(time, stage, title, status, intent));
            continue;
        }
        if (entry.event === GATE_APPROVED_EVENT || entry.event === GATE_REJECTED_EVENT) {
            // Una reapertura de etapa escrita por el motor (`Reopen: jump` o
            // `Reopen: redo`) no es una decisión de la persona: queda fuera del
            // historial. `Reopen: change` es la petición de cambios de la persona y
            // sí entra, como rechazo.
            if (isEngineReopen(fields))
                continue;
            const stage = stageOf(fields);
            const unit = unitOf(fields);
            const status = entry.event === GATE_APPROVED_EVENT ? 'approved' : 'rejected';
            const question = gateQuestions.get(`${stage}|${unit}`);
            if (question && question.rowIndex >= 0) {
                // La decisión ya está emparejada por `DECISION_RECORDED` +
                // `QUESTION_ANSWERED`: no se duplica. La puerta aporta su veredicto y su
                // fecha; el texto de la pregunta sigue siendo el título de la fila.
                const title = question.title || question.gateTitle || gateTitle(fields);
                decisions[question.rowIndex] = makeDecision(time, stage, title, status, intent);
                continue;
            }
            // La puerta no tiene una pregunta respondida que la represente: es una
            // decisión nueva, con su propia fecha.
            decisions.push(makeDecision(time, stage, gateTitle(fields), status, intent));
            continue;
        }
    }
    return decisions.sort((a, b) => String(b.decidedAt).localeCompare(String(a.decidedAt)));
}
// Une las decisiones de varios intents: descarta las repetidas (mismo
// identificador) y las ordena de la más reciente a la más antigua. Función pura:
// no lee el disco, solo une las decisiones que le dan.
function mergeDecisions(decisionLists) {
    const lists = Array.isArray(decisionLists) ? decisionLists : [];
    const seen = new Set();
    const decisions = [];
    for (const list of lists) {
        for (const decision of list || []) {
            if (!decision || seen.has(decision.id))
                continue;
            seen.add(decision.id);
            decisions.push(decision);
        }
    }
    return decisions.sort((a, b) => String(b.decidedAt).localeCompare(String(a.decidedAt)));
}
// Agrega el historial de todos los intents del espacio de trabajo: cada
// elemento es el audit de un intent (`{ intent, entries }`). Las decisiones se
// unen, se descartan las repetidas (mismo identificador) y se ordenan de la
// más reciente a la más antigua. Función pura: no lee el disco, solo traduce las
// entradas que le dan.
function aggregateApprovalDecisions(intentLists) {
    const lists = Array.isArray(intentLists) ? intentLists : [];
    const perIntent = lists.map((list) => {
        const intent = String((list && list.intent) || '');
        const entries = list && Array.isArray(list.entries) ? list.entries : [];
        return toApprovalDecisions(entries, intent);
    });
    return mergeDecisions(perIntent);
}
// Aplica `limit`/`offset` al historial completo: devuelve el tramo pedido y el
// total de decisiones (para saber cuántas quedan por cargar).
function paginateApprovalDecisions(decisions, limit, offset) {
    const list = Array.isArray(decisions) ? decisions : [];
    const size = Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : list.length;
    const start = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
    return { approvals: list.slice(start, start + size), total: list.length };
}
// Firma del audit de un intent: nombre, mtime y tamaño de cada shard. Si la
// firma no cambia, las decisiones cacheadas siguen siendo válidas.
function auditSignature(intentPath) {
    const dir = path.join(intentPath, 'audit');
    const parts = [];
    for (const entry of listDir(dir)) {
        if (!entry.isFile() || !entry.name.endsWith('.md'))
            continue;
        const stat = statSafe(path.join(dir, entry.name));
        parts.push(`${entry.name}:${stat ? stat.mtimeMs : 0}:${stat ? stat.size : 0}`);
    }
    parts.sort();
    return parts.join('|');
}
// Decisiones de un intent: se lee su audit **entero** y se traduce a decisiones.
// El resultado se cachea por intent y se invalida en cuanto cambia el audit
// (firma de sus shards), de modo que el coste de la página no crezca con el
// tamaño del audit ni con el número de peticiones.
function decisionsOfIntent(intentPath, intent) {
    const signature = auditSignature(intentPath);
    const cached = decisionCache.get(intent);
    if (cached && cached.signature === signature)
        return cached.decisions;
    const entries = parseAudit(intentPath, FULL_AUDIT_LIMIT);
    const decisions = toApprovalDecisions(entries, intent);
    decisionCache.set(intent, { signature, decisions });
    return decisions;
}
// Historial del espacio de trabajo: lee el audit completo de **todos** los
// intents y devuelve el tramo pedido del conjunto de decisiones.
function listApprovalHistory(limit = DEFAULT_HISTORY_LIMIT, offset = 0) {
    const { dir } = spaceDir();
    const perIntent = listIntentNames().map((intent) => decisionsOfIntent(path.join(dir, 'intents', intent), intent));
    return paginateApprovalDecisions(mergeDecisions(perIntent), limit, offset);
}
module.exports = {
    toApprovalDecisions,
    aggregateApprovalDecisions,
    mergeDecisions,
    paginateApprovalDecisions,
    listApprovalHistory,
    historyWorkspace,
    DEFAULT_HISTORY_LIMIT,
};
