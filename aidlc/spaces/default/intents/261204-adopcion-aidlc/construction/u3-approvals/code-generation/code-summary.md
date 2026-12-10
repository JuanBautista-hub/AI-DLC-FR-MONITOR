# Code Summary — U3 (u3-approvals)

Vista de aprobaciones Angular: aprobaciones pendientes con su documento e historial de decisiones paginado (US3.1, US3.2), con el **historial durable** (derivado del audit del motor), el **formato de error RFC 9457** de la API de aprobaciones, el **historial completo del espacio de trabajo** (decisiones de puerta del motor incluidas), el **mismo alcance para las pendientes** (todo el espacio de trabajo, sin filtrar por el intent activo) y, desde la cuarta reparación, el historial **paginado sobre decisiones** (con el `total` real), las decisiones de **plan y de resumen**, el filtro de reaperturas **por el valor de `Reopen`** y el **origen de cada fila** (`intent` y `workspace`).

> Documento de cinco intentos: los pasos 1–12 (construcción de la vista), los pasos 13–17 (reparación autorizada en el loop-back 1 de Build and Test, 2026-12-06), los pasos 18–22 (segunda reparación autorizada en el loop-back 2, 2026-12-06), los pasos 23–27 (tercera reparación autorizada en el loop-back 3, 2026-12-06) y los pasos 28–35 (cuarta reparación autorizada en el loop-back 4, 2026-12-07).
>
> **Verificación del 2026-12-09.** El plan completo (pasos 1–35) se ha vuelto a verificar paso a paso sobre el workspace: las suites de la unidad y del proyecto están en verde y la verificación en caliente se ha repetido. Las cifras medidas en esa ejecución están en las tablas de la cuarta reparación (resultados de las suites y verificación de extremo a extremo).
>
> **Alcance del último intento (pasos 28–35).** La Build and Test dejó el historial «parcial» en cuatro puntos, todos sobre su **contenido**: (a) la paginación se aplicaba sobre **entradas de audit** (`AUDIT_LIMIT = 1000`), de modo que `total` era un número parcial y nunca se servían las 100 decisiones más recientes que fija NFR4.2; (b) el filtro de reaperturas decidía por la **presencia** del campo `Reopen` y descartaba también `Reopen: change`, que es la petición de cambios de la persona; (c) las decisiones de `PLAN_APPROVAL_RECORDED` (3 filas) y `SUMMARY_CONFIRMATION_RECORDED` (12 filas) no entraban en el historial; y (d) la fila no declaraba de qué trabajo venía, de modo que en el panel las decisiones de trabajos distintos eran indistinguibles. Este intento cierra los cuatro: el historial se pagina sobre **decisiones**, el filtro decide por el **valor** de `Reopen`, las decisiones de plan y de resumen entran, y cada fila declara su **intent** y su **workspace** (ampliación de `ApprovalView` en C3, decidida aquí en Construction).

## Archivos creados

### Construcción de la vista (pasos 1–12)

| Archivo | Qué aporta |
|---|---|
| `src/app/approvals/models/approval-view.models.ts` | View model C3 `ApprovalView` (`id`, `stage`, `title`, `documentPath`, `decision`, `date`), tipos crudos (`RawApproval`, `RawApprovalList`, `RawApprovalHistory`) y adaptadores (`adaptApproval`, `adaptApprovalList`, `adaptApprovalHistory`, `approvalListStatus`, `approvalHistoryStatus`, `hasDocument`). |
| `src/app/approvals/services/approvals-data.service.ts` | ACL: `getPendingApprovals()` (`GET /api/approvals`), `getApprovalHistory(limit, offset)` (`GET /api/approvals/history?limit=&offset=`) y `subscribeEvents()` (SSE de U1). Errores tipados RFC 9457. |
| `src/app/approvals/services/approvals-state.service.ts` | Estado de señales: pendientes e historial (datos, estado, error), `load()`, `refresh()`, `loadMoreHistory()` y refresco por SSE. |
| `src/app/approvals/approvals-panel/approvals-panel.component.ts` | Panel de pendientes: estados vacío/carga/éxito/error/parcial, título, etapa y documento, acción «Ver documento» y aviso «Documento no disponible». |
| `src/app/approvals/approval-history/approval-history.component.ts` | Historial: estados vacío/carga/éxito/error/parcial, decisión (Aprobada/Rechazada) con fecha, aviso de tramo parcial y control «Ver más». |
| `src/app/approvals/approvals-view/approvals-view.component.ts` | Sede de la vista `/approvals`: panel + historial + `DocumentViewerComponent` de U2 (C4). |
| `features/approvals.feature` | Escenarios BDD de US3.1, US3.2 y del historial acotado (NFR4.2). |
| `features/steps/approvals.steps.ts` | Definiciones de pasos de los escenarios de aprobaciones. |
| `src/app/approvals/models/approval-view.models.spec.ts` | 16 pruebas del modelo y los adaptadores. |
| `src/app/approvals/services/approvals-data.service.spec.ts` | 4 pruebas de la ACL (filtro de pendientes, paginación, RFC 9457, formato legado). |
| `src/app/approvals/services/approvals-state.service.spec.ts` | 7 pruebas del estado (carga, aislamiento de listas, SSE, «ver más», refresco en segundo plano). |
| `src/app/approvals/approvals-panel/approvals-panel.component.spec.ts` | 7 pruebas del panel de pendientes. |
| `src/app/approvals/approval-history/approval-history.component.spec.ts` | 7 pruebas del historial. |
| `src/app/approvals/approvals-view/approvals-view.component.spec.ts` | 5 pruebas de la vista y su integración con el visor de U2. |

### Reparación (pasos 13–17)

| Archivo | Qué aporta |
|---|---|
| `server/approval-history.js` | **Historial durable.** `toApprovalDecisions(entries)` traduce las entradas del audit a decisiones (función pura); `paginateApprovalDecisions(decisions, limit, offset)` aplica `limit`/`offset` y devuelve el total (función pura); `listApprovalHistory(limit, offset)` lee el audit del intent activo; `DEFAULT_HISTORY_LIMIT` (100). **Ampliado en la segunda reparación**: la fuente pasa a ser el audit de todos los intents del workspace y entran las decisiones de puerta del motor (ver la tabla de «Segunda reparación»). |
| `server/approval-history.d.ts` | Tipos del módulo CommonJS para los pasos BDD, con el mismo patrón que `server/activity.d.ts` de U4. |

### Tercera reparación (pasos 23–27)

| Archivo | Qué aporta |
|---|---|
| `server/approvals.d.ts` | Tipos del módulo CommonJS `server/approvals.js` para los pasos BDD (`PendingApproval`, `WORKSPACE_SCOPE`, `inScope`, `filterByScope`), con el mismo patrón que `server/approval-history.d.ts`. |

### Cuarta reparación (pasos 28–35)

Ninguna reparación nueva crea ficheros: se amplían los existentes.

| Archivo | Qué aporta |
|---|---|
| `server/approval-history.d.ts` | Declara `IntentAudit` (el audit de un intent con su intent), el `intent` opcional de `toApprovalDecisions`, la firma nueva de `aggregateApprovalDecisions`, `mergeDecisions` y `historyWorkspace`, y los campos `intent`/`workspace` de la fila. |

## Archivos modificados

### Construcción de la vista (pasos 1–12)

| Archivo | Cambio |
|---|---|
| `server/store.js` | Nueva función `listApprovalHistory(limit, offset)`: aprobaciones resueltas ordenadas por `decidedAt` descendente, con `total`; exportada en `module.exports`. **Eliminado en la reparación** (quedó muerto: el endpoint ya no lee el `Map`). |
| `server/routes.js` | Nueva ruta `GET /api/approvals/history` (antes del bloque `POST /api/approvals/:id`) con la misma comprobación `sameOrigin` que las demás rutas de solo lectura; helper `readCount()` para validar `limit`/`offset`. **Reparación**: la ruta usa la fuente durable y responde RFC 9457 (ver abajo). |
| `server/config.js` | Constantes `approvalHistoryLimit` (100) y `approvalHistoryMaxLimit` (200), centralizadas como exige `team.md` → Code Style. |
| `src/app/app.routes.ts` | Ruta lazy `/approvals` → `ApprovalsViewComponent`. |
| `package.json` | Scripts `test:approvals` y `test:bdd:approvals`. |
| `package-lock.json` | Metadatos `libc` ajustados por `npm install` (Step 1); no cambia ninguna dependencia declarada. |

### Reparación (pasos 13–17)

| Archivo | Cambio |
|---|---|
| `server/routes.js` | `GET /api/approvals/history` pasa a leer `approvalHistory.listApprovalHistory(limit, offset)` (audit del motor) en lugar del `Map` en memoria. `GET /api/approvals` y `GET /api/approvals/history` capturan su fallo y responden `sendFailure(res, 500, e, …)` (RFC 9457). El `catch` final de `handle()` deja de devolver `{ error: String(e.message || e) }` y responde con `sendFailure`. |
| `server/lib/http.js` | Nuevo `sendFailure(res, status, failure, context)`: escribe el mensaje interno de la excepción en el log del servidor y responde el problema genérico `PROBLEMS.internal` con `sendProblem` (reutiliza el helper existente; no se inventa otro). |
| `server/lib/http.d.ts` | Declara `sendFailure`. |
| `server/store.js` | Se elimina `listApprovalHistory(limit, offset)` y su export: con la fuente nueva quedaba muerta y devolvía siempre un historial vacío (la trampa que la revisión R-01 señaló). Se deja un comentario que apunta a `server/approval-history.js`. |
| `features/approvals.feature` | 6 escenarios nuevos de la reparación (historial desde el audit, decisión rechazada, decisión pendiente, paginación, límite de 100 y cuerpo RFC 9457). |
| `features/steps/approvals.steps.ts` | Pasos nuevos: construcción del historial en el backend, paginación, tramo frente a total, adaptación por la ACL del frontend y respuesta de error RFC 9457 (con un doble de `res` que captura estado, cabeceras y cuerpo). |

### Segunda reparación (pasos 18–22)

| Archivo | Cambio |
|---|---|
| `server/approval-history.js` | **Fuente completa del workspace.** `listApprovalHistory(limit, offset)` deja de leer solo el audit del intent activo: recorre **todos** los intents del espacio de trabajo (`listIntentNames()` de `server/approvals.js`), traduce cada audit con `toApprovalDecisions()` y los une con `aggregateApprovalDecisions(entryLists)`. `total` se calcula sobre el conjunto agregado. **Decisiones de puerta del motor.** `GATE_APPROVED` y `GATE_REJECTED` entran en el historial con su veredicto (aprobada/rechazada) y su fecha; cuando la pregunta de esa puerta ya estaba emparejada con su respuesta (`DECISION_RECORDED` + `QUESTION_ANSWERED`), la fila existente se actualiza en vez de duplicarse. **Refactor.** Se extrae `makeDecision(decidedAt, stage, title, status)`: las tres construcciones de fila compartían el mismo literal y ahora hay un único sitio; se retiran dos propiedades que nadie leía (`gate`, `askedAt`). |
| `server/approval-history.d.ts` | Declara `aggregateApprovalDecisions(entryLists)` (la función pura que agrega los intents) y actualiza la documentación de `listApprovalHistory`: el historial es del espacio de trabajo, no del intent activo. |
| `server/approvals.js` | Exporta `listIntentNames()` (el listado de intents del espacio de trabajo que ya usaba internamente) para que `server/approval-history.js` lo reutilice en vez de reimplementar el listado. No cambia ningún otro comportamiento del módulo. |
| `features/approvals.feature` | 6 escenarios nuevos de la segunda reparación: decisiones de puerta del motor (aprobada y rechazada), puerta ya emparejada con su respuesta (no se duplica), el veredicto de la puerta prevalece sobre la respuesta, pregunta ordinaria y puerta de su etapa son dos decisiones distintas, agregación de los intents del workspace y paginación del conjunto agregado. |
| `features/steps/approvals.steps.ts` | Pasos nuevos: `el audit de {int} intents del workspace:` (agrupa las filas de la tabla por intent), `el backend agrega el historial de todos los intents` y el paso de paginación sobre el conjunto agregado. Las columnas `unit` y `checkpoint` de la tabla de audit se traducen a los campos `Unit` y `Checkpoint` del audit. |

### Tercera reparación (pasos 23–27)

| Archivo | Cambio |
|---|---|
| `server/approvals.js` | **Alcance de los pendientes.** `collectPending()` deja de filtrar por el intent activo (`only = activeIntentName()`): la recolección recorre **todos** los intents del espacio de trabajo, igual que ya hacía el historial. Se incorpora un **ámbito** explícito (`WORKSPACE_SCOPE = 'workspace'`, con `inScope` y `filterByScope` como funciones puras) que se propaga a `collectPlanApprovals`, `collectOpenQuestions` y `collectStateAwaiting`; el ámbito por defecto es el espacio de trabajo. Se retira el import de `activeIntentName`, que queda sin uso. |
| `server/approval-history.js` | **Filas que escribió el motor.** `toApprovalDecisions` excluye del historial las puertas que el motor reabrió (la entrada de audit lleva `Reopen: jump`): no son decisiones de la persona, sino reaperturas de etapa. La comprobación es una función pura nueva (`isReopen`) sobre los campos del audit. |
| `server/approvals.d.ts` | Declaraciones de tipos del módulo `server/approvals.js` (fichero nuevo), necesarias para que los pasos BDD importen el módulo CommonJS con tipos (`npx tsc --noEmit` no acepta JavaScript sin declaraciones). |
| `features/approvals.feature` | 4 escenarios nuevos de la tercera reparación: la lista de pendientes abarca el espacio de trabajo, el ámbito de un intent concreto acota la lista, la reapertura de etapa no aparece en el historial y una reapertura de etapa no cuenta como decisión de la persona. |
| `features/steps/approvals.steps.ts` | Pasos nuevos: `las aprobaciones pendientes del workspace:` (tabla con la columna `intent`), `el backend filtra las aprobaciones por el ámbito del workspace` / `… por el ámbito {string}` (llaman a `filterByScope` del backend y adaptan el resultado con la ACL del frontend) y `la aprobación {string} aparece en la lista de pendientes`. La tabla de audit admite ahora la columna `reopen`, que se traduce al campo `Reopen` del audit. |

### Cuarta reparación (pasos 28–35)

| Archivo | Cambio |
|---|---|
| `server/approval-history.js` | **Paginación sobre decisiones.** Desaparece `AUDIT_LIMIT` (1000 entradas por intent): el audit se lee **entero** (`FULL_AUDIT_LIMIT`) y `limit`/`offset` se aplican sobre el conjunto de decisiones agregado, de modo que `total` es el número real de decisiones y la página servida son las más recientes. **Caché por intent.** `decisionsOfIntent()` cachea las decisiones ya traducidas de cada intent y las invalida con la firma del audit (nombre, mtime y tamaño de cada shard). **Reaperturas por valor.** `isReopen` pasa a ser `isEngineReopen`: se excluyen solo `jump` y `redo`; `change` (la petición de cambios de la persona) entra como rechazo. **Decisiones de plan y de resumen.** `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` crean su propia fila, con su etapa, su título (`Aprobación del plan: <etapa> · <unidad>` / `Confirmación del resumen: <etapa> · <unidad>`) y su fecha; la pregunta que el evento cierra se descarta para que no cree una fila duplicada. **Origen de la fila.** Cada fila declara su `intent` y su `workspace` (`config.root`), y el identificador pasa a incluir el intent para que dos decisiones iguales de trabajos distintos no se confundan al agregar. Se añade `mergeDecisions` (unión sin repetidas) y `historyWorkspace()`. |
| `server/approval-history.d.ts` | Declara la firma nueva de `aggregateApprovalDecisions` (`IntentAudit[]`), el `intent` opcional de `toApprovalDecisions`, `mergeDecisions`, `historyWorkspace` y los campos `intent`/`workspace` de `ApprovalDecision`. |
| `src/app/approvals/models/approval-view.models.ts` | `ApprovalView` suma `intent` y `workspace` (ampliación de C3); `RawApproval` los declara y `adaptApproval` los mapea. |
| `src/app/approvals/approval-history/approval-history.component.ts` | Muestra el `intent` de cada fila debajo del título, con su propio `data-testid`, para que las decisiones de trabajos distintos se distingan. |
| `features/approvals.feature` | 8 escenarios nuevos de la cuarta reparación: la paginación sobre decisiones (audit de 5 decisiones y 1200 entradas de ruido), el total real de decisiones, `Reopen: change` sí entra y `Reopen: redo` no, la aprobación de plan, la confirmación de resumen (aprobada y rechazada) y el origen de la fila. |
| `features/steps/approvals.steps.ts` | Pasos nuevos: `un audit del motor con {int} decisiones resueltas y {int} entradas de ruido posteriores` y `la decisión {int} del historial del backend declara el workspace del visor`. La tabla de audit agrupa por intent y se traduce a la forma `{ intent, entries }` que consume la agregación. |
| `src/app/approvals/models/approval-view.models.spec.ts` | 4 pruebas nuevas: el mapeo del origen, el origen vacío cuando la fila no lo declara, un origen que no es texto y la conservación del origen en el historial. |
| `src/app/approvals/approval-history/approval-history.component.spec.ts` | 3 pruebas nuevas: el intent debajo del título, dos filas de trabajos distintos distinguibles y la ausencia del origen cuando la fila no lo declara. |
| `aidlc/spaces/default/intents/261204-adopcion-aidlc/inception/contract-design/contract-summary.md` | **Solo la sección C3**: `ApprovalView` pasa a `[id, stage, title, documentPath, decision, date, intent, workspace]`, con una nota que documenta la ampliación como decidida en Construction (Loop-back 4) y su motivo. Ninguna otra sección del fichero se toca. |

`npm run build:app` regeneró `dist/` (salida de compilación, no es fuente).

## Decisiones clave de implementación

### Construcción de la vista (pasos 1–12)

1. **ACL y estado propios de U3.** `ApprovalsDataService` y `ApprovalsStateService` no tocan los archivos de U1: solo reutilizan, sin modificarlos, `ViewerProblemError`/`parseProblem` (tipado RFC 9457) y `documentFileLabel` (etiqueta del documento, de U2). El SSE se toma de `ViewerDataService.subscribeEvents()`, igual que hace `ActivityDataService` de U4.
2. **`documentPath` = ruta del primer documento con ruta.** Se toma de `documents[0].path` de la aprobación de AI-DLC; si no hay documento queda vacía y la fila muestra «Documento no disponible» sin bloquear el resto (AC3.1.4, NFR Requirements Q3 = A).
3. **`decision` refleja el estado del backend solo si es una decisión real** (`approved`/`rejected`); una aprobación pendiente llega con `decision` y `date` vacías. La etiqueta en español («Aprobada»/«Rechazada») y la fecha legible (`dd/mm/aaaa hh:mm`) las pone el componente, no el modelo.
4. **Filtro de pendientes en el cliente**, tal y como dice el plan: la ACL filtra la respuesta cruda de `GET /api/approvals` por `status === 'pending'` antes de adaptarla. El endpoint devuelve todas las aprobaciones (pendientes y resueltas).
5. **Historial acotado y paginado (NFR4.2).** La vista pide páginas de 100 decisiones (`HISTORY_PAGE_SIZE`); `loadMoreHistory()` pide la siguiente con `offset` = decisiones ya cargadas y **conserva el tramo** en memoria. El estado «parcial» distingue el tramo cargado del total pendiente.
6. **El historial no ofrece botón de reintento** (NFR4.4): si la página siguiente falla, el error se muestra en línea y el tramo cargado sigue visible; el control «Ver más» permite reintentar la carga.
7. **Aislamiento de listas.** Cada lista tiene su propio ciclo de carga y error; el fallo de una no cambia el estado de la otra. Un refresco por SSE o un reintento se hacen en segundo plano: si fallan, no borran lo ya visible.
8. **El backend valida la frontera.** `limit`/`offset` se leen como enteros no negativos; un valor inválido usa el valor por defecto y `limit` tiene un tope de 200. La ruta conserva `sameOrigin` y devuelve `{ approvals, total }`.
9. **La vista no resuelve ni compone rutas**: entrega `documentPath` tal cual a `DocumentViewerComponent` (C4), que es quien confine la ruta a la raíz AI-DLC (NFR4.3, Q3 = A).

### Reparación (pasos 13–17)

10. **La fuente durable del historial es el audit del motor**, no el `Map` en memoria de `server/store.js`. Motivo: `store.syncExternal` borra del `Map` toda aprobación de origen `aidlc` que deja de estar pendiente, así que el store solo podía devolver `{"approvals":[],"total":0}` (AC3.1.2 y AC3.2.1 no se cumplían). El audit, en cambio, conserva la decisión y su fecha. Se reutilizan los helpers existentes `parseAudit`, `activeIntentName` y `spaceDir` de `server/aidlc.js`: no se reimplementa el lector de audit.
11. **Los dos eventos del audit que forman una decisión.** `DECISION_RECORDED` es la decisión que el motor pide a la persona (el texto de la pregunta y sus opciones); `QUESTION_ANSWERED` es la respuesta con la que queda resuelta. Cada `QUESTION_ANSWERED` se empareja con la última `DECISION_RECORDED` de la misma etapa (la pregunta que estaba abierta) y consume ese par. Una `DECISION_RECORDED` **sin** respuesta no entra en el historial: sigue pendiente.
12. **Cómo se decide «aprobada» o «rechazada».** El audit no guarda una etiqueta `approved`/`rejected`: guarda la respuesta. Si la respuesta pide cambios (marcadores `request change`, `changes requested`, `reject`, `rechaz`, `no aprobado`, comparados en minúsculas) la decisión es `rejected`; en cualquier otro caso es `approved`. La regla está documentada en el módulo y es la que ejercitan los escenarios BDD.
13. **Título e identificador de la decisión.** El título es el texto de la pregunta (`fields.Decision`), con reserva `Decisión de la etapa <stage>` si el audit no lo guardó. El identificador es estable por contenido (`aidlc-decision-<sha256-12>` de fecha|etapa|título), de modo que la fila no cambia de clave entre recargas.
14. **Paginación conservada.** `paginateApprovalDecisions` devuelve el tramo pedido y el **total completo** (para que la vista distinga «tramo cargado» de «total», NFR4.2). El tramo por defecto son las 100 decisiones más recientes (`config.approvalHistoryLimit`); la ruta mantiene el tope de 200 por petición y el mismo saneado de `limit`/`offset` que ya tenía.
15. **RFC 9457 con el helper que ya existía.** `sendProblem`/`PROBLEMS` de `server/lib/http.js` (añadidos por la reparación de U4) se reutilizan tal cual. El nuevo `sendFailure(res, status, failure, context)` hace dos cosas: registra el mensaje interno de la excepción en el log del servidor y responde el problema genérico `PROBLEMS.internal` (`type`, `title`, `status`, `detail`). El `catch` final de `handle()` deja de devolver el mensaje crudo de la excepción.
16. **Sin cambios en el frontend.** La respuesta del backend encaja con `ApprovalView` tal como está: `status` → decisión, `decidedAt` → fecha, `documents: []` → sin documento. La ACL, el estado y los componentes de U3 no se tocan en la reparación.
17. **Módulo nuevo en vez de ampliar `server/store.js`.** La traducción del audit a decisiones es lógica pura y verificable por BDD; el store es estado en memoria. Separar ambas cosas sigue el patrón de `server/activity.js` de U4 (función pura + lector).

### Segunda reparación (pasos 18–22)

18. **El historial abarca todo el espacio de trabajo, no solo el intent activo.** Es lo que respondieron los NFR de esta unidad (Q1 = A: «sin filtrar por intent») y lo que fija `security-requirements.md` («pendientes e historial abarcan todo el espacio de trabajo»). `listApprovalHistory` recorre los intents del espacio con `listIntentNames()` —el listado que ya usa `server/approvals.js`—, lee el audit de cada uno con `parseAudit` (el lector existente de `server/aidlc.js`) y une los resultados. No se reimplementa el lector de audit ni se añade un segundo listado de intents.
19. **La agregación es una función pura y separada del lector.** `aggregateApprovalDecisions(entryLists)` recibe una lista de audits y devuelve el conjunto agregado (más reciente primero, sin repetidas por identificador). `toApprovalDecisions(entries)` sigue siendo la traducción de un solo audit. Así las dos piezas se pueden verificar por BDD sin tocar el disco (no hay runner de pruebas del backend en este repositorio) y el lector queda con una sola responsabilidad.
20. **`total` es el total del conjunto agregado.** `paginateApprovalDecisions` se aplica **después** de agregar: el total cuenta las decisiones de todos los intents del workspace, no solo las del tramo ni las de un intent. La paginación `limit`/`offset` no cambia: mismos valores por defecto, mismo saneado en la ruta (`readCount`), mismo tope de 200 por petición.
21. **Las decisiones de puerta del motor entran en el historial.** `GATE_APPROVED` y `GATE_REJECTED` son decisiones resueltas de la persona con veredicto y fecha: son exactamente lo que AC3.2.1 pide mostrar. Se traducen a filas con `status` `approved`/`rejected`, `decidedAt` = la fecha de la puerta y título `Aprobación de etapa: <etapa>` (con ` · <unidad>` cuando el audit registra la unidad).
22. **Sin duplicar una decisión ya emparejada.** Una `DECISION_RECORDED` cuya respuesta ya está emparejada (`QUESTION_ANSWERED`) ya está en el historial: cuando la puerta corresponde a esa pregunta, la fila existente **se actualiza** con el veredicto y la fecha de la puerta en vez de añadir una fila nueva. Para distinguir una pregunta de puerta de una pregunta ordinaria se usa la información que el propio audit registra (`Question Type` `gate`/`unit-checkpoint`, o unas `Options` que contengan «approve»): una pregunta ordinaria y la puerta de su etapa son **dos** decisiones distintas, y ambos casos están fijados por escenarios BDD.
23. **El frontend no se toca.** La respuesta del backend sigue encajando con `ApprovalView` tal como está (`status` → decisión, `decidedAt` → fecha, `documents: []` → sin documento). La ACL, el estado y los componentes de U3 no cambian en esta reparación.
24. **Refactor sin cambio de comportamiento.** `makeDecision(decidedAt, stage, title, status)` centraliza la construcción de la fila (id, título, etapa, decisión, fecha y documentos vacíos) y sustituye a los tres literales duplicados; se retiran `gate` y `askedAt`, dos propiedades de la pregunta interna que no leía nadie. La suite BDD completa quedó en verde después del refactor, con los mismos 19 escenarios de U3.

### Tercera reparación (pasos 23–27)

25. **Las pendientes y el historial comparten el mismo ámbito: el espacio de trabajo.** Es lo que respondieron los NFR de esta unidad (Q1 = A: «sin filtrar por intent») y lo que fija `security-requirements.md` («pendientes e historial abarcan todo el espacio de trabajo»). El historial ya lo cumplía desde la segunda reparación; esta vez el defecto estaba en la lista de pendientes, que `collectPending()` recortaba con `only = activeIntentName()`. La corrección no es «quitar el filtro» a pelo, sino **sustituirlo por un ámbito explícito**: `WORKSPACE_SCOPE` («workspace») es el ámbito por defecto y `inScope` / `filterByScope` son las funciones puras que lo aplican. Así el defecto queda escrito en un solo sitio, es verificable por BDD sin tocar el disco y el ámbito de un intent concreto sigue siendo posible.
26. **El ámbito se propaga a las tres recolecciones.** `collectPlanApprovals`, `collectOpenQuestions` y `collectStateAwaiting` reciben el ámbito: con un ámbito de intent concreto ni siquiera se leen los estados de los demás intents. Con el ámbito del espacio de trabajo (el de esta unidad) se recorren todos, que es lo que exige Q1 = A. `collectPending` aplica además `filterByScope` sobre el conjunto ya deduplicado por identificador.
27. **Una reapertura de etapa no es una decisión de la persona.** El motor escribe las reaperturas como `GATE_REJECTED` con el campo `Reopen: jump` (y un `Feedback` que dice «Reopened Code Generation for unit …»). Antes de esta reparación esas filas entraban en el historial como «rechazada», y AC3.2.1 («veo su decisión (aprobada/rechazada) y la fecha») lasaba como si fueran decisiones de la persona. Ahora `isReopen(fields)` las detecta y quedan fuera. La comprobación se hizo **por la presencia del campo `Reopen`**, no por su valor: el audit solo registraba esa marca en las reaperturas, y así el filtro no dependía de un literal que el motor pudiera cambiar. **Corregido en la cuarta reparación**: la premisa era falsa (el motor escribe `change` en las peticiones de cambios de la persona) y el filtro decide ahora **por el valor** (decisión 32).
28. **El frontend no se toca.** La respuesta del backend sigue encajando con `ApprovalView` tal como está (`status` → decisión, `decidedAt` → fecha, `documents: []` → sin documento). La ACL, el estado y los componentes de U3 no cambian en esta reparación: el defecto era del lado del servidor.
29. **Refactor sin cambio de comportamiento.** La normalización del ámbito (cadena vacía o `workspace` → sin filtro; nombre de intent → filtro por intent) estaba duplicada en `inScope` y `filterByScope`; se extrae a `wantedScope(scope)` y las dos funciones la reutilizan. La suite BDD completa quedó en verde después del refactor, con los mismos 23 escenarios de U3.

### Cuarta reparación (pasos 28–35)

30. **La paginación se aplica sobre las decisiones, no sobre las entradas del audit.** El recorte anterior (`AUDIT_LIMIT = 1000` entradas por intent) se hacía **antes** de contar decisiones: con el audit de este workspace (2257 entradas, de las que solo una parte son decisiones) el endpoint servía 15 decisiones de un total real de 68, y nunca podía llegar a las 100 más recientes que fija NFR4.2. Ahora el audit se lee **entero** y `limit`/`offset` se aplican sobre el conjunto de decisiones agregado: `total` es el número real de decisiones registradas y la página pedida trae las más recientes. El recorte por entradas de audit no se sustituye por ningún otro recorte: **no se pierde ninguna decisión**.
31. **El coste se controla con una caché por intent, no recortando el audit.** Leer el audit completo cuesta (medido) ~25 ms en la primera petición y ~2 ms en las siguientes. Para que el coste no crezca con el número de intents del espacio ni con el número de peticiones, `decisionsOfIntent()` guarda en memoria las decisiones ya traducidas de cada intent y las invalida cuando cambia la **firma del audit** (nombre, mtime y tamaño de cada shard). Invalidación comprobada en caliente: sobre un árbol de prueba, al escribir en el shard con el servidor en marcha, el `total` pasó de 2 a 3 sin reiniciar el servidor. El presupuesto de NFR4.2 (< 200 ms por petición) se cumple con holgura.
32. **El filtro de reaperturas decide por el valor de `Reopen`.** El motor distingue tres valores: `jump` (`/aidlc --stage`), `redo` (reentrada) y `change` (la petición de cambios de la persona). Solo los dos primeros son reaperturas escritas por el motor y quedan fuera del historial; `change` es una decisión de la persona y entra **como rechazo**. Es la misma regla que aplica el motor en `rejectionIsFreshAttempt()` (`.aidlc/tools/aidlc-lib.ts`), que es el criterio que se ha copiado aquí.
33. **`PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` son decisiones autónomas.** El flujo de plan approval que pregunta el motor no registra `DECISION_RECORDED`, así que no hay pregunta previa que emparejar: cada uno de los dos eventos crea su propia fila, con su etapa, su título derivado y su fecha. El veredicto sale de la respuesta registrada (`Details`): «Approve Plan» y «Looks correct» → **aprobada**; «Request changes» → **rechazada**. La pregunta que el evento cierra (la de `Question Type: summary-confirmation` o la de `Checkpoint: plan-approval`) se **descarta**, para que una respuesta posterior de la misma etapa no cree una fila duplicada de la misma decisión.
34. **Cada fila declara su origen.** Se amplía `ApprovalView` (C3) con `intent` y `workspace`, y el backend los rellena en cada fila del historial. Motivo: las dos listas abarcan todo el espacio de trabajo, y sin un campo que diga de qué trabajo viene cada fila, dos filas de trabajos distintos eran indistinguibles en el panel. La ampliación es **aditiva** (los consumidores ignoran campos desconocidos), y queda documentada en la sección C3 de `contract-summary.md` como decidida en Construction (Loop-back 4). El panel muestra el `intent` debajo del título, en secondary (mono, atenuado), y el `workspace` viaja en el modelo y en la respuesta de la API.
35. **El identificador de la fila incluye el intent.** `decisionId` pasa a hashear `fecha|intent|etapa|título`: con el identificador anterior, dos decisiones de contenido idéntico en trabajos distintos colapsaban en una sola fila al agregar el conjunto del workspace.


## Resumen de cobertura y pruebas

### Construcción de la vista (pasos 1–12)

| Suite | Comando | Resultado |
|---|---|---|
| Unitarias de U3 | `npm run test:approvals` | **46 pruebas en verde** (modelo 16, ACL 4, estado 7, panel 7, historial 7, vista 5). |
| BDD de U3 | `npm run test:bdd:approvals` | **7 escenarios / 77 pasos en verde**. |
| Suite completa del proyecto (antes) | `npm test` | 169 en verde (línea base). |
| Suite completa del proyecto (después) | `npm test` | **215 en verde** (169 previos + 46 de U3). |
| BDD completo del proyecto | `npx cucumber-js` | **28 escenarios / 281 pasos en verde**. |

### Reparación (pasos 13–17)

| Suite | Comando | Resultado |
|---|---|---|
| BDD de U3 (Red, antes de implementar) | `npx cucumber-js features/approvals.feature` | **Rojo**: `Error: Cannot find module '../../server/approval-history.js'` (la fuente durable aún no existía). |
| BDD de U3 (Green) | `npx cucumber-js features/approvals.feature` | **13 escenarios / 140 pasos en verde** (7 previos + 6 de la reparación). |
| BDD completo del proyecto | `npx cucumber-js` | **38 escenarios / 389 pasos en verde** (32 previos + 6 nuevos). |
| Unitarias de U3 | `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'` | **46 en verde** (sin cambios: la reparación no toca el frontend). |
| Suite completa del proyecto | `npm test` | **220 en verde** (sin cambios respecto a la línea base). |
| Tipos | `npx tsc --noEmit` | Sin errores. |
| Verificación en caliente | `node server.js` + peticiones HTTP | Ver la tabla de «Verificación de extremo a extremo». |

### Segunda reparación (pasos 18–22)

| Suite | Comando | Resultado |
|---|---|---|
| BDD de U3 (Red, contra el comportamiento previo) | `npx cucumber-js features/approvals.feature` con un *preload* de Node que sustituye el módulo en memoria por la versión previa (solo intent activo, sin decisiones de puerta) | **Rojo**: 8 escenarios en rojo de 19 (los 6 nuevos de la segunda reparación y los 2 de paginación, que dependen del conjunto agregado). Salida completa guardada en el directorio temporal (`%LOCALAPPDATA%\Temp\opencode\red-loopback2.txt`), fuera del repositorio. |
| BDD de U3 (Green) | `npx cucumber-js features/approvals.feature` | **19 escenarios / 201 pasos en verde** (13 previos + 6 de la segunda reparación). |
| BDD de U3 (Green, tras el refactor del Step 22) | `npx cucumber-js features/approvals.feature` | **19 escenarios / 201 pasos en verde**. |
| BDD completo del proyecto | `npx cucumber-js` | **44 escenarios / 450 pasos en verde** (38 previos + 6 nuevos). |
| Unitarias de U3 | `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'` | **46 en verde** (sin cambios: la reparación no toca el frontend). |
| Suite completa del proyecto | `npm test` | **220 en verde** (sin cambios respecto a la línea base). |
| Tipos | `npx tsc --noEmit` | Sin errores. |
| Verificación en caliente | `node server.js` + peticiones HTTP | Ver la tabla de «Verificación de extremo a extremo». |

**Sobre el Red de la segunda reparación.** Los pasos 18–20 ya estaban construidos en el intento anterior de esta unidad (interrumpido antes de cerrar el Step 22). Para no dejar la evidencia del ciclo BDD-first sin comprobar, el Red se reconstruyó aquí: un *preload* de Node (`--require`) sustituyó `server/approval-history.js` en `require.cache` por su comportamiento previo (fuente = intent activo, sin eventos de puerta) y se ejecutó el feature. **No se modificó ningún fichero del repositorio** para la comprobación. El Red cae exactamente en los escenarios de la segunda reparación, lo que demuestra que los fijan y que no pasan por casualidad.

### Tercera reparación (pasos 23–27)

| Suite | Comando | Resultado |
|---|---|---|
| BDD de U3 (Red, antes de implementar) | `npx cucumber-js features/approvals.feature` | **Rojo**: 4 escenarios en rojo de 23 — los 4 nuevos de la tercera reparación. Dos fallan con `TypeError: backendApprovals.filterByScope is not a function` (el ámbito aún no existía) y dos con `AssertionError` (`2 !== 1` y `1 !== 0`: la reapertura entraba en el historial). Salida completa guardada en el directorio temporal (`%LOCALAPPDATA%\Temp\opencode\red-loopback3.txt`), fuera del repositorio. |
| BDD de U3 (Green) | `npx cucumber-js features/approvals.feature` | **23 escenarios / 237 pasos en verde** (19 previos + 4 de la tercera reparación). |
| BDD de U3 (Green, tras el refactor del Step 27) | `npx cucumber-js features/approvals.feature` | **23 escenarios / 237 pasos en verde**. |
| BDD completo del proyecto | `npx cucumber-js` | **48 escenarios / 486 pasos en verde** (44 previos + 4 nuevos). |
| Unitarias de U3 | `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'` | **46 en verde** (sin cambios: la reparación no toca el frontend). |
| Suite completa del proyecto | `npm test` | **220 en verde** (sin cambios respecto a la línea base). |
| Tipos | `npx tsc --noEmit` | Sin errores. |
| Verificación en caliente | `node server.js` + peticiones HTTP | Ver la tabla de «Verificación de extremo a extremo». |

**Sobre el Red de la tercera reparación.** El Red es **original de este intento**: los escenarios se escribieron primero (Step 23) y se ejecutaron contra el código de la segunda reparación, que falló exactamente en los cuatro escenarios nuevos. La salida completa queda en el directorio temporal del proyecto; **no se añadió ningún fichero al repositorio** para conservarla, porque el plan solo nombra `code-summary.md`, `traceability.json` y `source-manifest.json` como documentación de este paso.

### Cuarta reparación (pasos 28–35)

| Suite | Comando | Resultado |
|---|---|---|
| BDD de U3 (Red, antes de implementar) | `npx cucumber-js features/approvals.feature` | **Rojo**: 11 escenarios en rojo de 31 — los 8 nuevos de la cuarta reparación y los 3 previos que dependen de la forma nueva de la agregación (`aggregateApprovalDecisions` recibía antes una lista de listas y ahora una lista de `{ intent, entries }`). Fallos típicos: `0 !== 1` (la decisión de plan, la de resumen y la de `Reopen: change` no aparecían), `0 !== 2` (la fila sin origen) y `0 !== 5` (el total parcial). Salida completa en el directorio temporal (`%LOCALAPPDATA%\Temp\opencode\red-loopback4.txt`), fuera del repositorio. |
| BDD de U3 (Green) | `npx cucumber-js features/approvals.feature` | **31 escenarios / 312 pasos en verde** (23 previos + 8 de la cuarta reparación). |
| BDD completo del proyecto | `npx cucumber-js` | **56 escenarios / 561 pasos en verde** (48 previos + 8 nuevos). |
| Unitarias de U3 | `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'` | **53 en verde** (46 previas + 7 nuevas: 4 del modelo y 3 del panel de historial). |
| Suite completa del proyecto | `npm test` | **227 en verde** (220 previas + 7 de U3). |
| Tipos | `npx tsc --noEmit` | Sin errores (código de salida 0). |
| Build | `npm run build` | Correcto (código de salida 0). |
| Sensor de trazabilidad | `aidlc engine sensor-traceability --stage code-generation --output-path …/u3-approvals/code-generation/traceability.json` | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` |
| Verificación en caliente | `node server.js` + peticiones HTTP | Ver la tabla de «Verificación de extremo a extremo» (cuarta reparación). |

**Re-ejecutado el 2026-12-09** (verificación del plan completo, pasos 1–35) con los mismos resultados: BDD de U3 **31 escenarios / 312 pasos** en verde, BDD completo del proyecto **56 escenarios / 561 pasos** en verde, unitarias de U3 **53 en verde**, suite completa del proyecto **227 en verde**, `npx tsc --noEmit` con código de salida 0 y `npm run build` con código de salida 0.

**Piso de cobertura del equipo (80 % de líneas):** no medido en esta etapa. `angular.json` deja `codeCoverage: false` y no hay umbral configurado; el piso lo verifica Build and Test sobre la suite completa del proyecto. No se ha bajado ni desactivado ningún umbral: el proyecto no tiene ninguno. **Aviso de la reparación**: el código nuevo del backend (`server/approval-history.js`, `server/lib/http.js`) **no entra en la métrica de Karma**, que solo instrumenta `src/`; en este repositorio no hay runner de pruebas del backend (asunción 5 del plan, y no se añade uno en este intento). El comportamiento nuevo está cubierto por los 6 escenarios BDD nuevos sobre funciones puras y por la verificación en caliente del Step 16. El frontend de U3, que sí entra en la métrica, no ha cambiado en la reparación. **Segunda reparación**: los 6 escenarios BDD nuevos (decisiones de puerta, agregación de intents y paginación del conjunto agregado) y la verificación en caliente del Step 21 cubren el alcance ampliado; el backend sigue fuera de la métrica de Karma por la misma razón (no hay runner para `server/` en este repositorio). **Tercera reparación**: los 4 escenarios BDD nuevos (ámbito de las pendientes y reaperturas de etapa) y la verificación en caliente del Step 26 cubren los dos objetivos; el backend sigue fuera de la métrica de Karma por la misma razón, y el frontend de U3 —que sí entra en la métrica— no ha cambiado. **Cuarta reparación**: el frontend de U3 **sí** ha cambiado (el modelo y el panel de historial), y sus 7 pruebas unitarias nuevas entran en la métrica de Karma; el backend (paginación sobre decisiones, caché por intent, filtro de reaperturas por valor, decisiones de plan y de resumen y origen de la fila) sigue fuera de la métrica por la misma razón, y lo cubren los 8 escenarios BDD nuevos y la verificación en caliente del Step 34.

## Pruebas escritas pero no ejecutadas

Ninguna. Todas las pruebas escritas para U3 (53 unitarias + 31 escenarios BDD) se han ejecutado y están en verde con los comandos de la tabla anterior.

## Verificación de extremo a extremo

### Construcción de la vista (pasos 1–12)

Con el backend real en `127.0.0.1:5600`:

- `GET /api/approvals/history?limit=100&offset=0` → `200 {"approvals":[],"total":0}` (el defecto que motivó la reparación).
- `GET /api/approvals/history?limit=abc&offset=-5` → `200` con los valores por defecto (sin error).
- `GET /api/approvals/history` con `Origin` ajeno → `403` (comprobación `sameOrigin`).
- `GET /api/approvals` → `200` con las pendientes reales, cada una con `documents[0].path` y `status: "pending"`.
- `GET /api/file?path=<documents[0].path>` de esa aprobación → `200` con el contenido del documento: la cadena pendiente → ruta → documento funciona de verdad.

### Reparación (pasos 13–17)

Con `node server.js` en `127.0.0.1:5600` y la raíz AI-DLC de este workspace (`PROJECT_ROOT`):

| Comprobación | Resultado |
|---|---|
| `GET /api/approvals/history?limit=100&offset=0` | `200`, `total: 12`, tramo de 12 decisiones resueltas, la más reciente `2026-12-06T03:16:43Z · approved · infrastructure-design · Q1-Q3: arquitectura de despliegue…`. **El historial ya no está vacío.** |
| `GET /api/approvals/history?limit=3&offset=0` / `offset=3` / `offset=9` | `200`; cada tramo trae 3 decisiones distintas y `total: 12`: la paginación funciona. |
| `GET /api/approvals/history?limit=abc&offset=-5` | `200` con los valores por defecto (12 decisiones, `total: 12`). |
| `GET /api/approvals/history?limit=0&offset=0` | `200` con tramo vacío y `total: 12`. |
| `GET /api/approvals/history` con `Origin` ajeno | `403` `application/problem+json` (`/problems/origin-not-allowed`). |
| `GET /api/approvals` con un fallo interno forzado | `500` `application/problem+json` → `{"type":"/problems/internal-error","title":"Error interno","status":500,"detail":"No se pudo completar la operación."}`. El mensaje interno (`ENOENT … C:\Users\persona\secreto\audit\x.md`) queda **solo** en el log del servidor. |
| `GET /api/approvals/history` con un fallo interno forzado | `500` `application/problem+json`, mismo cuerpo genérico. |
| `GET /api/approvals`, `/api/activity`, `/api/overview`, `/api/intent?name=…`, `/api/stage?…`, `/api/notifications` | `200` con el mismo cuerpo y el mismo `Content-Type` que antes de la reparación. |

El fallo interno se forzó con un *preload* de Node (`--require`) que parchea el módulo en memoria; **no se modificó ningún fichero del repositorio** para la comprobación.

### Segunda reparación (pasos 18–22)

Con `node server.js` real (tres instancias, puertos 5610/5611/5612, `AIDLC_NO_WATCH=1`):

| Comprobación | Resultado |
|---|---|
| `GET /api/approvals/history?limit=100&offset=0` (raíz AI-DLC de este workspace) | `200`, `total: 22`, tramo de 22 decisiones: **14 son decisiones de puerta del motor** («Aprobación de etapa: …»), 19 aprobadas y 3 rechazadas (puertas rechazadas, con su fecha). 8 con unidad (` · u3-approvals`) y 6 de etapa. |
| `GET /api/approvals/history?limit=3&offset=0` / `offset=3` | `200`; cada tramo trae 3 decisiones distintas (`2026-12-06T17:27:52Z` → `2026-12-06T05:07:21Z`) y **`total` no cambia: 22**. La paginación sigue funcionando. |
| `GET /api/approvals/history?limit=abc&offset=-5` | `200` con los valores por defecto (22 decisiones, `total: 22`). |
| `GET /api/approvals/history?limit=0&offset=0` | `200` con tramo vacío y `total: 22`. |
| `GET /api/approvals/history` con `Origin` ajeno | `403` `application/problem+json` (`/problems/origin-not-allowed`). |
| `GET /api/approvals/history?limit=100&offset=0` con una raíz AI-DLC que tiene **dos intents** (instancia B, `AIDLC_ROOT` apuntando a un árbol de prueba en el directorio temporal) | `200`, `total: 4`: 2 decisiones del intent uno (una puerta aprobada de `code-generation · u3-approvals` y el par pregunta/respuesta de `nfr-requirements`) y 2 del intent dos (una puerta **rechazada** de `functional-design` y el par pregunta/respuesta de `code-generation`). **El historial ya no se limita al intent activo.** |
| `GET /api/approvals/history?limit=2&offset=2` (misma raíz de dos intents) | `200`; tramo de 2 decisiones del conjunto agregado y `total: 4`: la paginación se aplica **después** de agregar. |
| `GET /api/approvals/history` con un fallo interno forzado (instancia C) | `500` `application/problem+json` → `{"type":"/problems/internal-error","title":"Error interno","status":500,"detail":"No se pudo completar la operación."}`. El mensaje interno (`ENOENT … C:\Users\persona\secreto\audit\x.md`) queda **solo** en el log del servidor. |
| `GET /api/approvals`, `/api/activity`, `/api/overview` | `200` con el mismo cuerpo y el mismo `Content-Type` que antes de la reparación. `GET /api/approvals` sigue devolviendo `{"approvals":[]}` y `/api/activity` sus 200 eventos. |

Ni la verificación en caliente ni el Red reconstruido modificaron ficheros del repositorio: el árbol de dos intents y los *preloads* viven en el directorio temporal (`%LOCALAPPDATA%\Temp\opencode`).

### Tercera reparación (pasos 23–27)

Con `node server.js` real (tres instancias, puertos 5610/5611/5612, `AIDLC_NO_WATCH=1`):

| Comprobación | Resultado |
|---|---|
| `GET /api/approvals` (instancia A, `AIDLC_ROOT` apuntando a un árbol de prueba del directorio temporal con **dos intents**, cada uno con una etapa en `[?]`) | `200`, **2 aprobaciones pendientes de 2 intents distintos**: `261204-intento-activo · code-generation` y `261205-otro-intent · nfr-requirements`. **La lista de pendientes ya no se limita al intent activo.** Con el ámbito de un intent concreto (`listPending('261204-intento-activo')`, que es exactamente el filtro que aplicaba el código anterior) el resultado baja a 1: la diferencia entre 1 y 2 es el defecto corregido. |
| `GET /api/approvals/history?limit=100&offset=0` (instancia B, raíz AI-DLC de este workspace) | `200`, `total: 15`, tramo de 15 decisiones: **0 rechazadas** y **0 reaperturas de etapa** (antes había 4 filas `GATE_REJECTED` con `Reopen: jump`: tres de `u3-approvals` y una de `u4-activity-toasts`). La más reciente es `2026-12-06T22:09:38Z · approved · code-generation · Aprobación de etapa: code-generation · u3-approvals`. |
| `GET /api/approvals/history?limit=3&offset=0` / `offset=3` (instancia B) | `200`; cada tramo trae 3 decisiones distintas (`2026-12-06T22:09:38Z` → `2026-12-06T16:55:52Z` y `2026-12-06T05:07:21Z` → `2026-12-06T04:15:14Z`) y **`total` no cambia: 15**. La paginación sigue funcionando. |
| `GET /api/approvals/history?limit=abc&offset=-5` (instancia B) | `200` con los valores por defecto (15 decisiones, `total: 15`). |
| `GET /api/approvals/history?limit=0&offset=0` (instancia B) | `200` con tramo vacío y `total: 15`. |
| `GET /api/approvals/history` con `Origin` ajeno (instancia B) | `403` `application/problem+json` (`/problems/origin-not-allowed`). |
| `GET /api/approvals`, `/api/activity`, `/api/overview`, `/api/notifications`, `/api/intent?name=…`, `/api/stage?…` (instancia B) | `200` con el mismo `Content-Type` (`application/json; charset=utf-8`) y cuerpos válidos: 0 pendientes en este workspace, `/api/activity` con sus eventos, `/api/overview` con el token, `/api/notifications` con su lista, `/api/intent` con el detalle del intent y `/api/stage` con los ficheros de la etapa. **El resto de la API no cambia.** |
| `GET /api/approvals/history` con un fallo interno forzado (instancia C) | `500` `application/problem+json` → `{"type":"/problems/internal-error","title":"Error interno","status":500,"detail":"No se pudo completar la operación."}`. El mensaje interno (`ENOENT … C:\Users\persona\secreto\audit\x.md`) queda **solo** en el log del servidor (`[api] no se pudo leer el historial de aprobaciones: ENOENT…`) y no aparece en el cuerpo. |
| `GET /api/approvals` con un fallo interno forzado (instancia C) | `500` `application/problem+json`, mismo cuerpo genérico; el mensaje interno tampoco se filtra. |

Ni la verificación en caliente ni el Red modificaron ficheros del repositorio: el árbol de dos intents y los *preloads* viven en el directorio temporal (`%LOCALAPPDATA%\Temp\opencode`).

**Nota sobre el `total` del historial (15 y no 21).** El número de decisiones que ve el historial depende del audit leído: el módulo toma las **últimas 1000 entradas** de audit de cada intent (`AUDIT_LIMIT`), y el audit del motor crece con cada evento (la ejecución de este mismo intento escribe en él). Entre la medición «antes» (21 decisiones, con las 4 reaperturas) y la de ahora (15) se han perdido por la ventana las decisiones más antiguas. Lo que no depende de la ventana es lo que se comprueba en esta reparación: **ninguna fila del tramo es una reapertura de etapa y ninguna aparece como «rechazada»**.

### Cuarta reparación (pasos 28–35)

Con `node server.js` real en `127.0.0.1:5600`, `AIDLC_ROOT` apuntando al registro de este proyecto (`…\AI-DLC-FR-MONITOR\aidlc`) y `AIDLC_NO_WATCH=1`:

> **Cifras de la ejecución de verificación del 2026-12-09.** Esta tabla se ha vuelto a medir al verificar el plan completo (pasos 1–35): los valores de las filas son los de esa ejecución, no los del intento anterior. La latencia se mide con `curl` (`%{time_total}`), porque el cliente de PowerShell (`Invoke-WebRequest`) añade ~20 ms por petición y ~250 ms en la primera, y esa sobrecarga no es del servidor. El audit leído en esta ejecución tiene **2400 entradas** repartidas en los dos shards del intent del workspace.

| Comprobación | Resultado |
|---|---|
| `GET /api/approvals/history?limit=100&offset=0` | `200`, **`total: 68`**, tramo de 68 decisiones (las 100 más recientes caben enteras: solo hay 68). Antes de la reparación el mismo endpoint devolvía `total: 15` (parcial, por la ventana de 1000 entradas de audit). |
| **Latencia** | **17,2–40,4 ms** la primera petición (fría: lee y traduce el audit entero de los dos shards, **2400 entradas**) y **1,9–2,3 ms** las siguientes (caché de decisiones por intent ya poblada). Dos muestras frías: **40,4 ms** (primer arranque del servidor, primera lectura del audit) y **17,2 ms** (segundo arranque, con los ficheros ya en la caché del sistema operativo). Presupuesto de NFR4.2: **< 200 ms por petición** → se cumple con holgura. |
| `GET /api/approvals/history?limit=3&offset=0` / `?offset=3` | `200`; cada tramo trae 3 decisiones distintas y **`total` no cambia: 68**. La paginación sigue aplicando sobre el conjunto de decisiones. |
| `GET /api/approvals/history?limit=abc&offset=-5` | `200` con los valores por defecto (mismo saneado que antes: `limit` no numérico → 100, `offset` negativo → 0). |
| `GET /api/approvals/history?limit=0&offset=0` | `200` con tramo vacío y `total: 68`. |
| `GET /api/approvals/history?limit=100&offset=100` | `200` con tramo vacío y `total: 68` (no hay más de 100 decisiones). |
| Contenido de la página | 67 decisiones **aprobadas** y 1 **rechazada**. El desglose cuadra con el audit leído: **25 filas de puerta del motor** (24 aprobadas + 1 rechazada, de los 30 eventos `GATE_APPROVED`/`GATE_REJECTED` del audit), **3 de aprobación de plan** (los 3 `PLAN_APPROVAL_RECORDED`) y **12 de confirmación de resumen** (los 12 `SUMMARY_CONFIRMATION_RECORDED`) — los 15 eventos de la persona que antes no aparecían —, más las **28 preguntas respondidas** (`QUESTION_ANSWERED`): 25 + 3 + 12 + 28 = **68**. Las 14 `DECISION_RECORDED` sin respuesta siguen fuera (siguen pendientes), y las **5 reaperturas de etapa** (`Reopen: jump`, las únicas entradas del audit con `Reopen`) también: si entraran, las rechazadas serían 6 y no 1. |
| Origen de las filas | **68 de 68** filas declaran su `intent` (`261204-adopcion-aidlc`) y su `workspace` (`…\AI-DLC-FR-MONITOR\aidlc`): 0 filas sin origen. |
| `GET /api/approvals/history` con `Origin` ajeno | `403` `application/problem+json` → `{"type":"/problems/origin-not-allowed","title":"Origen no permitido","status":403,"detail":"La petición no procede del mismo origen que el visor."}`. |
| **Invalidación de la caché** | Con un árbol AI-DLC de prueba en el directorio temporal y el servidor en marcha: al escribir en el shard del audit, la siguiente petición pasó de `total: 2` a `total: 3` (primera petición tras el cambio: 6,7 ms; siguientes: 1,3–1,6 ms). La caché se invalida por la firma del audit (nombre, mtime y tamaño de cada shard). **Medido en el intento anterior; no repetido en la ejecución del 2026-12-09**, que no crea árboles de prueba: el código de la firma (`auditSignature`) y de la caché (`decisionsOfIntent`) no ha cambiado desde entonces. |
| `GET /api/approvals`, `/api/activity`, `/api/overview`, `/api/notifications`, `/api/intent?name=…`, `/api/stage?…` | `200` con el mismo `Content-Type` (`application/json; charset=utf-8`) y cuerpos válidos. **El resto de la API no cambia.** |

Ni la verificación en caliente ni el Red modificaron ficheros del repositorio: el árbol de prueba y los *preloads* del intento anterior viven en el directorio temporal (`%LOCALAPPDATA%\Temp\opencode`). **La ejecución de verificación del 2026-12-09 no ha creado ningún fichero**, ni dentro ni fuera del repositorio: las comprobaciones se hicieron contra el servidor real con `curl` y con el cliente HTTP de PowerShell. El fallo interno forzado con *preload* (500 `application/problem+json`) no se repitió en esta ejecución; el cuerpo de error de `sendFailure` lo cubre el escenario BDD de la característica, que está en verde.

## Desviaciones del plan

### Construcción de la vista (pasos 1–12)

1. **`server/config.js` no estaba en la lista de archivos del plan.** Se añadió para centralizar `approvalHistoryLimit` (100) y `approvalHistoryMaxLimit` (200): son la validación de la frontera del endpoint nuevo (un `limit`/`offset` arbitrario no se acepta) y `team.md` → Code Style exige centralizar las constantes de configuración en ese archivo.
2. **`src/app/approvals/models/approval-view.models.spec.ts` se escribió en el Step 12**, después del modelo, y no antes como en los Steps 7 y 8. Motivo: la lista de archivos de prueba del plan lo exige y la capa de modelo ya estaba cubierta por los escenarios BDD escritos *antes* de su implementación (orden `custom` del contrato: BDD primero, prueba unitaria por componente después). La prueba unitaria del modelo se añadió para completar la lista obligatoria.
3. **La pestaña «Aprobaciones» del shell sigue deshabilitada.** `src/app/app-shell/app-shell.component.ts` es un archivo de U1 y el plan no lo toca (asunción 1 del plan), así que la vista se alcanza por URL (`http://127.0.0.1:5600/app/approvals`) y no desde la barra de pestañas. Habilitarla es un cambio de una línea (`{ key: 'approvals', …, enabled: true }`); queda a decisión de la persona, igual que la pestaña «Actividad» de U4.
4. **`package-lock.json`:** `npm install` fue necesario para verificar el runner del Step 1 (el `node_modules` del proyecto estaba incompleto: faltaban Angular, Karma y Cucumber). El lock solo cambia metadatos `libc`; no se añadió ninguna dependencia.
5. **Reconciliación pendiente ya anotada en el plan:** el diseño funcional aprobado de U3 (`functional-spec.md`, `frontend-components.md`) no incluye el estado parcial del historial ni el control «Ver más»; el código los implementa porque NFR4.2 y NFR Design (Q1 = A) los exigen. Esa reconciliación de artefactos sigue pendiente.
6. **`ApprovalHistory`** es el contenedor que devuelve `adaptApprovalHistory` (tramo cargado + total). No cambia la forma declarada de C3 `ApprovalView`, que se respeta tal cual.

### Reparación (pasos 13–17)

7. **`server/approval-history.js` y `server/approval-history.d.ts` son ficheros nuevos que el plan no nombra.** El plan solo fija la fuente («las decisiones ya registradas en el audit del motor») y los eventos (`DECISION_RECORDED`, `QUESTION_ANSWERED`). Se crea un módulo propio para separar la traducción pura (verificable por BDD sin tocar disco) del lector, con el patrón de `server/activity.js` de U4. El `.d.ts` es necesario para que los pasos BDD importen el módulo CommonJS con tipos (`npx tsc --noEmit` no acepta JavaScript sin declaraciones); es el mismo patrón que `server/activity.d.ts` y `server/lib/http.d.ts` de U4. No se añade ningún elemento de modelo de datos nuevo: las funciones devuelven la forma que C3 ya declara.
8. **`server/store.js` pierde `listApprovalHistory(limit, offset)`.** Con la fuente nueva quedaba muerta y era una trampa (devolvía siempre un historial vacío). Se elimina en vez de duplicar la lógica.
9. **La clasificación «aprobada/rechazada» no está en el audit.** El audit registra la pregunta (`DECISION_RECORDED`) y la respuesta (`QUESTION_ANSWERED`), no una etiqueta de decisión. La clasificación se deriva de la respuesta con marcadores documentados (decisión 12). **Consecuencia que se hacía explícita en aquel intento:** las decisiones que el motor registra con otros eventos (`SUMMARY_CONFIRMATION_RECORDED`, `GATE_APPROVED`/`GATE_REJECTED`, `PLAN_APPROVAL_RECORDED`) **no** entraban en este historial. **Superada**: la segunda reparación abrió la fuente a las puertas del motor y la cuarta a las decisiones de plan y de resumen; hoy las tres entran.
10. **`sendStatus(res, err)` no cambia.** La usan las rutas de IA y del agente y devuelve `{ error: <mensaje de la excepción> }`. El alcance de la reparación es la API de aprobaciones y el `catch` final de `handle()` ( Step 15), y cambiar `sendStatus` alteraría el contrato de error de esas otras rutas. Se anota aquí para que la decisión sea explícita.
11. **Sin runner de pruebas del backend.** El repositorio no tiene runner para `server/` y el plan no permite añadir uno en este intento (asunción 5). El comportamiento nuevo del backend se verifica con aserciones BDD sobre funciones puras (`features/approvals.feature`, 6 escenarios nuevos) y con la verificación en caliente del Step 16, que Build and Test repite.
12. **El `catch` final de `handle()` cambia el cuerpo de sus 500.** Antes devolvía `{ error: <mensaje interno> }`; ahora responde `application/problem+json` con detalle genérico. Es lo que pide el Step 15 y lo que exige la corrección aprendida del equipo (RFC 9457); las respuestas correctas (200/404 de las rutas existentes) no cambian.

### Segunda reparación (pasos 18–22)

13. **Los pasos 18–20 ya estaban construidos** en el intento anterior de esta unidad, interrumpido antes de cerrar el Step 22 (los ficheros `server/approval-history.js`, `server/approval-history.d.ts`, `features/approvals.feature` y `features/steps/approvals.steps.ts` ya tenían el contenido de la reparación). Este intento no los reescribe: los **verifica** (Red reconstruido contra el comportamiento previo + Green), refactoriza (`makeDecision`) y cierra la documentación. No hay desviación de alcance: el resultado es el que pedían los pasos 18–22.
14. **El Red de esta reparación es reconstruido, no original.** Como la implementación ya estaba en el disco, el «Red» se obtuvo sustituyendo el módulo en memoria por su comportamiento previo (fuente = intent activo, sin eventos de puerta) con un *preload* de Node. La salida completa (8 escenarios en rojo de 19) queda en el directorio temporal del proyecto; **no se añadió ningún fichero al repositorio** para conservarla, porque el plan solo nombra `code-summary.md`, `traceability.json` y `source-manifest.json` como documentación de este paso.
15. **El título de una fila de puerta es derivado, no literal.** El audit de una puerta (`GATE_APPROVED` / `GATE_REJECTED`) no guarda el texto de la pregunta —la pregunta de una puerta se registra como `STAGE_AWAITING_APPROVAL`, que no incluye su enunciado—, así que la fila se titula `Aprobación de etapa: <etapa>` (con ` · <unidad>` cuando el audit registra la unidad). Cuando la puerta sí tiene su pregunta emparejada con su respuesta, la fila conserva el texto de la pregunta. Es coherente con AC3.2.1, que exige ver la decisión y la fecha, y con la forma de C3, que no cambia.
16. ~~**El `total` es el del conjunto leído, con un tope de audit por intent.**~~ **Superado en la cuarta reparación**: el tope `AUDIT_LIMIT` ya no existe; el audit se lee entero y el `total` es el número real de decisiones. La decisión que se dejó escrita entonces («subirlo o quitarlo es una decisión de rendimiento») queda tomada en el Step 29.
17. **Sin cambios en el resto de la API ni en el frontend.** La ruta, los saneos de `limit`/`offset`, el cuerpo `{ approvals, total }`, el `Content-Type` y el resto de endpoints quedan intactos; el frontend de U3 no se toca. `server/approvals.js` solo se **usa** (`listIntentNames()`); no se modifica.
18. **El repositorio no tiene configuración de ESLint ni de Prettier.** La regla del equipo las exige antes de integrar, pero el proyecto no declara esas dependencias ni tiene `.eslintrc`/`eslint.config.js`/`.prettierrc`: no hay comando que ejecutar. El estilo del código nuevo sigue las convenciones declaradas en `team.md` → Code Style (CommonJS con `'use strict'`, comillas simples, punto y coma, 2 espacios, comentarios en español). No se añade configuración de lint en este intento: el plan no lo nombra.

### Tercera reparación (pasos 23–27)

19. **`server/approvals.d.ts` es un fichero nuevo que el plan no nombra.** Es el patrón ya establecido por U4 (`server/activity.d.ts`, `server/lib/http.d.ts`): los pasos BDD importan el módulo CommonJS con tipos y `npx tsc --noEmit` no acepta JavaScript sin declaraciones. No se añade ningún elemento al modelo de datos: `ApprovalView` (C3) no cambia y el ámbito es un valor de configuración del backend, no un campo de la vista.
20. **El ámbito se implementa como parámetro, no como constante fija.** El plan pide «dejar de filtrar por el intent activo». Se ha implementado como un **ámbito** explícito (`WORKSPACE_SCOPE`) que se propaga a las tres recolecciones y que se aplica con dos funciones puras (`inScope`, `filterByScope`). La alternativa mínima —borrar el filtro— habría dejado la regla del alcance implícita y sin un punto verificable por BDD (el repositorio no tiene runner de pruebas del backend), y no habría permitido acotar la lista a un intent concreto. El valor por defecto es el espacio de trabajo, así que el comportamiento observable es el que pide el plan.
21. ~~**El filtro de una reapertura es por presencia del campo `Reopen`, no por su valor.**~~ **Corregido en la cuarta reparación**: el plan mencionaba `Reopen: jump` y se comprobaba la presencia del campo, creyendo que el audit solo registraba esa marca en las reaperturas. Era falso: el motor escribe tres valores (`jump`, `redo`, `change`) y `change` es la petición de cambios de la persona. Ahora se decide por el **valor** (`isEngineReopen`): solo `jump` y `redo` quedan fuera.
22. **Una fila de puerta emparejada con su respuesta ya no puede ser «corrompida» por una reapertura.** Antes de esta reparación, una reapertura con la misma etapa y unidad que una pregunta ya respondida **sobrescribía** el veredicto de esa fila (el código de emparejamiento actualizaba la fila existente con el veredicto de la puerta). Con la reapertura excluida antes de tocar el emparejamiento, ese caso ya no puede darse.
23. **Sin cambios en el resto de la API ni en el frontend.** `server/routes.js` no se toca: `GET /api/approvals` y `GET /api/approvals/history` conservan su ruta, su cuerpo (`{ approvals, total }`), su `Content-Type`, el saneado de `limit`/`offset` y su respuesta RFC 9457. El frontend de U3 no se toca. No se ha modificado ningún archivo de U1 (`src/app/intents/**`, `src/app/app-shell/**`) ni de U4 (`src/app/activity/**`).
24. ~~**El `total` del historial depende de la ventana de audit.**~~ **Corregido en la cuarta reparación**: `AUDIT_LIMIT` ya no existe; el audit se lee entero y el `total` es el número real de decisiones (68 en la medición actual, frente a las 15 parciales de antes).

### Cuarta reparación (pasos 28–35)

25. **La ampliación de `ApprovalView` toca un contrato propiedad de U1 (C3).** `ApprovalView` suma `intent` y `workspace`, y el modelo compartido de U1 es el dueño de ese contrato. Es la desviación de alcance más relevante de este intento: se ha hecho porque el requisito que la exige (que las filas digan de qué trabajo vienen) no se puede cumplir sin un campo en el modelo. La ampliación es **aditiva** (los consumidores ignoran campos desconocidos), queda documentada en la **sección C3** de `contract-summary.md` como decidida en Construction (Loop-back 4) con su motivo, y se avisa en este resumen. No se ha tocado ningún otro fichero de U1 (`src/app/intents/**`, `src/app/app-shell/**`).
26. **La firma pública de `aggregateApprovalDecisions` ha cambiado.** Antes recibía una lista de listas de entradas (`AuditEntry[][]`); ahora recibe una lista de `{ intent, entries }`, porque la fila necesita saber de qué intent viene. La alternativa —mantener la firma y pasar el intent por otro lado— obligaría a leer el nombre del intent desde las propias entradas del audit (que no lo llevan). Es un módulo **interno del backend** (su único consumidor es `server/routes.js` y los pasos BDD), sin consumidores externos: el impacto se limita al `.d.ts` y a los pasos BDD, y se ha documentado en ambos.
27. **El `workspace` que viaja en la fila es una ruta absoluta del sistema de archivos** (`config.root`, la raíz AI-DLC que está leyendo el visor). Se ha incluido porque el encargo lo pide de forma explícita y porque el visor es una herramienta local; aun así, es el único dato de la fila que no es un identificador del motor, y el panel **no lo muestra** (solo muestra el `intent`, que es el discriminante entre trabajos). Si en una puerta se decidiera no exponer rutas del sistema de archivos, el cambio es quitar el campo `workspace` de la fila y del modelo (tres sitios).
28. **Sin cambios en el resto de la API ni en los ficheros de U1 y U4.** `server/routes.js`, `server/store.js`, `server/config.js` y `server/approvals.js` **no se han modificado** en este intento (no hacían falta: la ruta ya pasa `limit`/`offset` y ya responde RFC 9457; el store no interviene en el historial; la configuración ya tiene `approvalHistoryLimit`; y las pendientes ya son del espacio de trabajo desde la tercera reparación). No se ha modificado ningún archivo de `src/app/intents/**`, `src/app/app-shell/**` ni `src/app/activity/**`.
29. **El título de las filas nuevas es derivado, no literal.** El audit no guarda el texto de la decisión de un plan o de un resumen: se registra con su `Checkpoint` (`plan-approval`, `Consolidated Summary Confirmation`), su etapa y su unidad. El título se deriva de ahí («Aprobación del plan: <etapa> · <unidad>», «Confirmación del resumen: <etapa> · <unidad>»), igual que se derivaba el de las puertas. El veredicto sale de la respuesta registrada (`Details`): «Approve Plan» / «Looks correct» → aprobada; «Request changes» → rechazada.

