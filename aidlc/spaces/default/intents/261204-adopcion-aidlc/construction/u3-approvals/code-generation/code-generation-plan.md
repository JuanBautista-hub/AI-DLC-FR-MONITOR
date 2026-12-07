# Code Generation Plan — U3 (u3-approvals)

> **Reparación (Loop-back 1, Build and Test, 2026-12-06).** Este plan se revisa en un nuevo intento tras el loop-back autorizado por la persona («Retry with fix»). Motivo: el historial de decisiones se leía del store en memoria, donde las decisiones resueltas no persisten (la app real devuelve siempre `{"approvals":[],"total":0}`, así que AC3.2.1 no se cumple), y la API de aprobaciones no responde en RFC 9457 cuando falla, sino con `{ error: string }` y el mensaje interno en crudo. Se **conservan** los pasos 1–12 ya construidos y se añaden los pasos 13–17 de la reparación.

> **Reparación (Loop-back 2, Build and Test, 2026-12-06).** Segunda revisión de este plan: el Loop-back 1 construyó el historial durable y el RFC 9457, pero el review de Code Generation dejó dos puntos de alcance abiertos. Este intento amplía la fuente del historial: (a) **todos los intents del workspace**, no solo el intent activo —la respuesta afirmada a Q1 = A de los NFR de esta unidad dice «sin filtrar por intent»—; y (b) las **decisiones de puerta del motor** (`GATE_APPROVED` / `GATE_REJECTED`), que son las que llevan la decisión explícita de la persona y las que AC3.2.1 («decisión (aprobada/rechazada) y fecha») exige mostrar. Se **conservan** los pasos 1–17 ya construidos y se añaden los pasos 18–22.

> **Reparación (Loop-back 3, Build and Test, 2026-12-06).** Tercera revisión de este plan. El Loop-back 1 construyó el historial durable y el RFC 9457; el Loop-back 2 amplió la fuente del historial a todo el workspace y añadió las decisiones de puerta. Este intento cierra los dos objetivos que la Build and Test dejó en `Not Met`: (a) la **lista de pendientes** seguía filtrada por el intent activo, aunque Q1 = A fija «pendientes e historial abarcan todo el espacio de trabajo»; y (b) el historial enseñaba como «rechazada» tres filas que en realidad son **reaperturas de etapa** escritas por el motor (`Reopen: jump`), no decisiones de la persona. Se **conservan** los pasos 1–22 ya construidos y se añaden los pasos 23–27.

> **Reparación (Loop-back 4, Build and Test, 2026-12-07).** Cuarta revisión de este plan. Los tres intentos anteriores dejaron el historial durable, el RFC 9457, el alcance de workspace y la separación de las reaperturas de etapa. La revisión de Code Generation (R-22 a R-25) y la Build and Test dejaron cuatro huecos, todos sobre el **contenido** del historial: (a) la paginación se aplicaba sobre **entradas de audit** (`AUDIT_LIMIT = 1000`), así que `total` era parcial y nunca se servían las 100 decisiones más recientes que fija NFR4.2; (b) el filtro de reaperturas decidía por la **presencia** del campo `Reopen`, y descartaba también `Reopen: change`, que es la petición de cambios de la persona; (c) las decisiones de `PLAN_APPROVAL_RECORDED` (3) y `SUMMARY_CONFIRMATION_RECORDED` (12) no entraban en el historial; y (d) la fila no declaraba de qué trabajo venía, de modo que en el panel las decisiones de trabajos distintos eran indistinguibles. Se **conservan** los pasos 1–27 ya construidos y se añaden los pasos 28–35.

## Summary

- Builds: vista de aprobaciones Angular (pendientes + historial paginado) con «ver documento» (US3.1, US3.2) **+ el historial durable, el RFC 9457 y el alcance de workspace**
- Touches: `src/app/approvals/**`, `src/app/app.routes.ts`, `server/routes.js`, `server/store.js`, `server/approvals.js`, `server/approval-history.js`, `server/approval-history.d.ts`, `server/approvals.d.ts`, `server/config.js`, `server/lib/http.js`, `features/approvals.feature`, `features/steps/approvals.steps.ts`, `package.json`
- Tests: escenarios BDD (US3.1/US3.2) + pruebas unitarias TestBed por componente (TDD) + aserciones del historial durable y del cuerpo de error
- Adds: `WORKSPACE_SCOPE` (ámbito del espacio de trabajo) y las funciones puras `inScope` / `filterByScope` en `server/approvals.js` — el ámbito por defecto de la lista de pendientes, que deja de filtrar por el intent activo. En la cuarta reparación, `ApprovalView` (C3) suma `intent` y `workspace`: la fila declara el trabajo del que viene.

Metodología `custom`: escenarios BDD primero; luego prueba unitaria antes de cada componente.

Trazabilidad con las historias: US3.1 → Steps 2, 4, 5, 6, 7, 9, 10, 11; US3.2 → Steps 2, 4, 5, 6, 8, 9, 10, 11.

## Steps

- [x] Step 1 — Verificar el runner de pruebas y registrar el comando scoped de la unidad: `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'` (el runner TestBed/Karma y Cucumber ya existen; no se crea configuración nueva).
- [x] Step 2 — BDD scenarios first (US3.1, US3.2): crear `features/approvals.feature` con los escenarios de pendientes (título, etapa y documento; evento SSE que mueve la aprobación al historial; lista vacía; documento no disponible) y de historial (decisión y fecha; historial vacío), y `features/steps/approvals.steps.ts` siguiendo el patrón de `features/steps/intents.steps.ts` y `features/steps/pipeline.steps.ts`.
- [x] Step 3 — Backend: `GET /api/approvals/history` con `limit`/`offset` (NFR4.2 «Historial acotado», NFR Design Q1 = A). Añadir `listApprovalHistory(limit, offset)` a `server/store.js` (aprobaciones resueltas ordenadas por `decidedAt` descendente y `total`) y la ruta en `server/routes.js`, antes del bloque `POST /api/approvals/:id`, con la misma comprobación `sameOrigin` que las demás rutas de solo lectura. `server/store.js` y `server/routes.js` se modifican en el sitio, sin duplicados.
- [x] Step 4 — Modelo compartido y adaptadores: crear `src/app/approvals/models/approval-view.models.ts` con la forma de C3 `ApprovalView` (`id`, `stage`, `title`, `documentPath`, `decision`, `date`), los tipos crudos (`RawApproval`, `RawApprovalList`, `RawApprovalHistory`) y los adaptadores (`adaptApproval`, `adaptApprovalList`, `adaptApprovalHistory`, `approvalListStatus`, `approvalHistoryStatus`, `hasDocument`). `documentPath` se toma de `documents[0].path` de la aprobación de AI-DLC y queda vacío cuando no hay documento (estado «no disponible», NFR Requirements Q3 = A). Reutiliza `ViewStatus` de `src/app/intents/models/intent-view.models.ts` sin modificarlo.
- [x] Step 5 — ACL de datos: crear `src/app/approvals/services/approvals-data.service.ts` con `getPendingApprovals()` (`GET /api/approvals`, filtra `status === 'pending'`) y `getApprovalHistory(limit, offset)` (`GET /api/approvals/history?limit=&offset=`), propagando errores tipados RFC 9457 como hace `ViewerDataService` de U1.
- [x] Step 6 — Estado de señales: crear `src/app/approvals/services/approvals-state.service.ts` con señales para pendientes e historial (datos, estado, error), `load()`, `refresh()`, `loadMoreHistory()` (pide la siguiente página con `limit`/`offset` y conserva el tramo cargado), y refresco por SSE: al recibir un evento se recarga la lista de pendientes y el historial.
- [x] Step 7 — `ApprovalsPanelComponent` (TDD — prueba unitaria antes del componente): estados vacío, carga, éxito, error y parcial; cada pendiente muestra título, etapa y documento; acción «Ver documento»; aviso «documento no disponible» cuando la aprobación no trae documento, sin bloquear el resto de la lista; botón de reintento en error.
- [x] Step 8 — `ApprovalHistoryComponent` (TDD — prueba unitaria antes del componente): estados vacío, carga, éxito, error y parcial; cada decisión muestra la decisión (aprobada/rechazada) y la fecha; control «ver más» cuando hay tramo pendiente; aviso «historial parcial» con el tramo cargado frente al total.
- [x] Step 9 — `ApprovalsViewComponent`: sede de la vista con el panel de pendientes, el historial y el `DocumentViewerComponent` de U2 (contrato C4: `path`, `kind`, salida `closed`), de modo que abrir un documento no bloquea las dos listas.
- [x] Step 10 — Enrutado y scripts: añadir la ruta `/approvals` en `src/app/app.routes.ts` (lazy, como las demás) y los scripts `test:approvals` y `test:bdd:approvals` en `package.json`, siguiendo el patrón de los scripts de U1, U2 y U4.
- [x] Step 11 — BDD en verde + refactor.
- [x] Step 12 — Build/config y documentación (`code-summary.md` + `traceability.json` + `source-manifest.json`).
- [x] Step 13 — BDD scenarios de la reparación (US3.2): ampliar `features/approvals.feature` con el historial servido desde el audit (decisión, fecha, etapa y título de la aprobación resuelta), el tramo cargado frente al total, el límite de 100 más recientes y el cuerpo RFC 9457 del error 500 de la API de aprobaciones.
- [x] Step 14 — Backend: **fuente durable del historial**. `GET /api/approvals/history` deja de leer el `Map` en memoria de `server/store.js` (donde `syncExternal` borra las aprobaciones ya resueltas) y deriva el historial de las **decisiones ya registradas en el audit del motor** (`DECISION_RECORDED`, `QUESTION_ANSWERED`), de forma que el historial sobreviva a la sincronización. Se conserva la paginación `limit`/`offset` y el `total`.
- [x] Step 15 — Backend: **RFC 9457** en la API de aprobaciones. `GET /api/approvals` y `GET /api/approvals/history` responden `application/problem+json` (`type`, `title`, `status`, `detail`) cuando fallan, sin filtrar el mensaje interno; el `catch` final de `handle()` deja de devolver el mensaje crudo de la excepción.
- [x] Step 16 — Verificación en caliente: `node server.js` y comprobar que el historial devuelve decisiones resueltas, que `limit`/`offset` paginan, que un 500 de la API responde `application/problem+json` y que `/api/activity` y el resto de rutas siguen igual. Queda registrada en Build and Test.
- [x] Step 17 — BDD green + refactor + documentación (`code-summary.md` + `traceability.json` + `source-manifest.json`).
- [x] Step 18 — BDD scenarios de la segunda reparación (US3.2): ampliar `features/approvals.feature` con las **decisiones de puerta del motor** (`GATE_APPROVED` / `GATE_REJECTED`) y con las decisiones de **otro intent del workspace**, para fijar que el historial no se limita al intent activo.
- [x] Step 19 — Backend: **fuente completa del workspace**. `listApprovalHistory` deja de leer solo el audit del intent activo y agrega el de **todos los intents del espacio de trabajo**, manteniendo la paginación `limit`/`offset` y el `total` (que pasan a sumar sobre el conjunto agregado).
- [x] Step 20 — Backend: **decisiones de puerta del motor**. `GATE_APPROVED` y `GATE_REJECTED` (con su pregunta/respuesta emparejada cuando existe) entran en el historial con la decisión (aprobada/rechazada) y la fecha que exige AC3.2.1, sin duplicar una decisión ya emparejada por `DECISION_RECORDED` + `QUESTION_ANSWERED`.
- [x] Step 21 — Verificación en caliente: `node server.js` y comprobar que el historial devuelve decisiones de puerta del motor y de más de un intent, que `limit`/`offset` siguen paginando y que el resto de la API no cambia. Queda registrada en Build and Test.
- [x] Step 22 — BDD green + refactor + documentación (`code-summary.md` + `traceability.json` + `source-manifest.json`).
- [x] Step 23 — BDD scenarios de la tercera reparación (US3.1, US3.2): ampliar `features/approvals.feature` con (a) una aprobación pendiente de **otro intent** del workspace, que debe aparecer en la lista de pendientes, y (b) una fila de **reapertura de etapa** (`Reopen: jump`), que **no** debe aparecer en el historial.
- [x] Step 24 — Backend: **alcance de los pendientes**. La recolección de aprobaciones pendientes (`server/approvals.js`) deja de filtrar por el intent activo, de modo que la lista de pendientes y el historial abarcan **todo el espacio de trabajo**, como fija Q1 = A en los NFR de esta unidad. **No se toca ningún archivo de U1**: el shell de U1 no consume la lista de pendientes.
- [x] Step 25 — Backend: **filas que escribió el motor**. `server/approval-history.js` excluye del historial las reaperturas de etapa (`Reopen: jump`) o las distingue de las decisiones de la persona, para que AC3.2.1 muestre solo decisiones reales.
- [x] Step 26 — Verificación en caliente: `node server.js` y comprobar que la lista de pendientes incluye aprobaciones de más de un intent, que el historial no contiene reaperturas de etapa, que `limit`/`offset` siguen paginando y que el resto de la API no cambia. Queda registrada en Build and Test.
- [x] Step 27 — BDD green + refactor + documentación (`code-summary.md` + `traceability.json` + `source-manifest.json`).

## Pasos de la reparación (Loop-back 4, 2026-12-07)

- [x] Step 28 — **Red**: escenarios BDD de la cuarta reparación (US3.2 · AC3.2.1 · C3 · NFR4.2) en `features/approvals.feature`, escritos **antes** del código: (a) el historial se pagina sobre las **decisiones** y no sobre las entradas del audit (un audit con 5 decisiones y 1200 entradas de ruido posteriores: el tramo pedido trae las decisiones más recientes y el `total` es el número real); (b) la **petición de cambios de la persona** (`Reopen: change`) sí aparece en el historial, como rechazo, mientras que la reentrada del motor (`Reopen: redo`) no aparece; (c) la **aprobación de plan** (`PLAN_APPROVAL_RECORDED`) y la **confirmación de resumen** (`SUMMARY_CONFIRMATION_RECORDED`) aparecen con su etapa, su título y su fecha, y la confirmación rechazada figura como rechazo; y (d) la fila **declara su origen** (el intent del que viene y el workspace del visor). Los pasos BDD correspondientes (`features/steps/approvals.steps.ts`) se escriben con el código: el paso `el audit de {int} intents del workspace:` agrupa por intent, el nuevo `un audit del motor con {int} decisiones resueltas y {int} entradas de ruido posteriores` monta el audit con ruido, y el nuevo `la decisión {int} del historial del backend declara el workspace del visor` comprueba el origen. **Red comprobado**: 11 escenarios en rojo de 31 (los 8 nuevos y los 3 previos que dependen de la forma nueva de la agregación).
- [x] Step 29 — **Green (backend)**: la paginación se aplica sobre las **decisiones**, no sobre las entradas del audit. `server/approval-history.js` deja de recortar el audit (`AUDIT_LIMIT = 1000` desaparece): se lee el audit **entero** de cada intent del espacio y `limit`/`offset` se aplican sobre el conjunto de decisiones agregado. `total` pasa a ser el número real de decisiones y la página servida son las más recientes (por defecto `config.approvalHistoryLimit`, 100). La validación de `limit`/`offset` (valores no numéricos o negativos → valores por defecto) y el orden de más reciente a más antigua se conservan intactos.
- [x] Step 30 — **Green (backend)**: el filtro de reaperturas decide por el **valor** de `Reopen`, no por su presencia. Se excluyen solo `jump` (`/aidlc --stage`) y `redo` (reentrada), que son reaperturas escritas por el motor; `change`, que es la petición de cambios de la persona, entra en el historial como rechazo. Es la misma regla que aplica el motor en `rejectionIsFreshAttempt()` (`.aidlc/tools/aidlc-lib.ts`).
- [x] Step 31 — **Green (backend)**: `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` se reconocen como decisiones de la persona. Cada una crea su **propia fila** (el flujo de plan approval que pregunta el motor no registra `DECISION_RECORDED`, así que no hay pregunta previa que emparejar), con su etapa, su título derivado (`Aprobación del plan: <etapa> · <unidad>` / `Confirmación del resumen: <etapa> · <unidad>`) y su fecha. El veredicto sale de la respuesta registrada (`Details`): «Approve Plan» y «Looks correct» → aprobada; «Request changes» → rechazada. La pregunta que el evento cierra se descarta, para que una respuesta posterior no cree una fila duplicada.
- [x] Step 32 — **Green (backend) + contrato**: la fila del historial declara su origen: el **intent** del que viene y el **workspace** (`config.root`). Se amplía `ApprovalView` en C3 (`contract-summary.md`, **solo** la sección C3) documentando la ampliación como decidida en Construction (Loop-back 4), con su motivo; la ampliación es aditiva y los consumidores que ignoran campos desconocidos siguen funcionando.
- [x] Step 33 — **Green (frontend)**: el modelo `ApprovalView` de `src/app/approvals/models/approval-view.models.ts` incorpora `intent` y `workspace` (y los adaptadores los leen de la respuesta cruda), y el panel de historial los muestra de forma secundaria, con el intent debajo del título, para que las filas de trabajos distintos se distingan. Los textos de UI siguen en español.
- [x] Step 34 — **Verificación en caliente**: `node server.js` con `AIDLC_ROOT` apuntando al registro de este proyecto y medición de la latencia de `GET /api/approvals/history` (presupuesto de NFR4.2: < 200 ms por petición). Se miden la primera petición (fría, con la lectura del audit entero) y las siguientes (con la caché de decisiones por intent ya poblada). Queda registrada en `code-summary.md`.
- [x] Step 35 — **Green + refactor + documentación**: suite BDD de U3 en verde, pruebas unitarias de U3 en verde, suite completa del proyecto en verde, `npx tsc --noEmit` sin errores, `npm run build` correcto, y documentación actualizada (`code-summary.md` con las cifras medidas, `traceability.json` con la trazabilidad ampliada y `unit-test-instructions.md` con los comandos y su cobertura).

## Test files (MANDATORY)

- `features/approvals.feature`
- `features/steps/approvals.steps.ts`
- `src/app/approvals/models/approval-view.models.spec.ts`
- `src/app/approvals/services/approvals-data.service.spec.ts`
- `src/app/approvals/services/approvals-state.service.spec.ts`
- `src/app/approvals/approvals-panel/approvals-panel.component.spec.ts`
- `src/app/approvals/approval-history/approval-history.component.spec.ts`
- `src/app/approvals/approvals-view/approvals-view.component.spec.ts`

## Assumptions

- U3 **no** modifica los archivos de U1 (`viewer-data.service.ts`, `viewer-state.service.ts`, `intent-view.models.ts`): crea su propia ACL y su propio estado de señales, con el mismo patrón que U4 usa con `activity-data.service.ts`. Motivo: tocar esos archivos invalidaría los recibos de revisión de código de U1, que ya están registrados. El modelo `ApprovalView` respeta la forma declarada en C3.
- La ampliación de `GET /api/approvals/history` con `limit`/`offset` (Step 3) la ejecuta U3 en el mismo PR que la vista: NFR Design (Q1 = A) la asigna al mismo proceso y ninguna otra unidad del plan es dueña del backend.
- El diseño funcional aprobado de U3 (`functional-spec.md`, `frontend-components.md`) no incluye el estado parcial del historial ni el control «ver más»; el código los implementa porque NFR4.2 y NFR Design (Q1 = A) los exigen. La reconciliación de esos artefactos queda pendiente y se anota en `code-summary.md`.
- Reutiliza el runner existente (TestBed/Karma para unitarias, Cucumber.js para BDD) y el estilo de los componentes de U1, U2 y U4: componentes standalone presentacionales, `data-testid` en los elementos interactivos, textos de UI en español.
- **Reparación**: el historial durable se deriva del audit del motor (`DECISION_RECORDED`, `QUESTION_ANSWERED`), que es la única fuente que conserva la decisión después de la sincronización; el `Map` en memoria de `server/store.js` no sirve para el historial. El backend **no tiene runner de pruebas unitarias** en este repositorio (no hay `node:test` ni ficheros de prueba en `server/`): el comportamiento nuevo se verifica con aserciones BDD sobre funciones puras y con la verificación en caliente del Step 16. No se añade un runner nuevo al repositorio en este intento.
- **Reparación (loop-back 3)**: las pendientes y el historial comparten el mismo **ámbito**: todo el espacio de trabajo (Q1 = A de los NFR de esta unidad). `server/approvals.js` incorpora un ámbito explícito (`WORKSPACE_SCOPE`) para que la recolección de pendientes deje de filtrar por el intent activo sin perder la posibilidad de acotar a un intent concreto; las funciones puras `inScope` y `filterByScope` son el punto verificable por BDD. Las reaperturas de etapa que escribió el motor (`Reopen: jump`) no son decisiones de la persona y quedan fuera del historial (`server/approval-history.js`). El frontend no se toca en esta reparación.
- **Reparación (loop-back 4)**: el historial se pagina sobre las **decisiones**, no sobre las entradas del audit; el audit se lee entero y el resultado se cachea por intent, invalidado por la firma (nombre, mtime y tamaño) de sus shards. El filtro de reaperturas decide por el **valor** de `Reopen` (`jump` y `redo` quedan fuera; `change`, la petición de cambios de la persona, entra como rechazo). `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` son decisiones autónomas de la persona y crean su propia fila. La fila declara su origen (`intent` y `workspace`), lo que amplía `ApprovalView` en C3: es un cambio **aditivo** de un contrato propiedad de U1, decidido aquí en Construction y anotado en la sección C3 de `contract-summary.md`. El backend **no tiene runner de pruebas unitarias** en este repositorio (no hay `node:test` ni ficheros de prueba en `server/`): el comportamiento nuevo del backend se verifica con los escenarios BDD sobre funciones puras y con la verificación en caliente del Step 34.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "workshop",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona afirmó un enfoque mixto (Q3 = C,B):\n  escenarios BDD antes de implementar y pruebas unitarias TDD; por eso la\n  metodología es `custom` y no una cadencia única.\n- **Cobertura**: piso obligatorio de 80 % de cobertura de líneas, verificado en\n  CI antes de integrar un cambio a `main`.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la\n  `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba,\n  y este piso explícito se suma a ella.\n- **Herramientas**: pendientes de concretar al configurar CI; `node:test`\n  (nativo en Node >= 18) es la opción base para pruebas unitarias y el runner\n  BDD se elegirá junto con el pipeline."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "custom",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Custom ordering - Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:bb956bac437f9127cb2d4264bce21e5e3d70b5ca1dc4f2e328900791ca347e0e",
  "contract_sha256": "sha256:9df6f503fb4bd4d1264848a5f2f8450daf10b924c637cf47ee8c48597e1a91e4"
}
```
