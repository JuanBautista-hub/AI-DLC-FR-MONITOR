# Test Results — Observabilidad del visor (Angular)

Compilación y suite completa sobre el proyecto ensamblado (U1 + U2 + U3 + U4). **Quinta ejecución** (2026-12-10T01:54Z–02:05Z): es la primera que se ejecuta después de la cuarta reparación (Loop-back 4, U3). Las cuatro anteriores terminaron en loop-back; esta deja **un solo objetivo `Not Met` menos** (T-PAGINATION pasa a `Met`) y ningún hallazgo `Major` abierto del review de U3 sobre el contenido del historial.

## 1. Build

| Comando | Código | Resultado |
|---|---|---|
| `npm run build:css` | 0 | Tailwind 4 → `public/tailwind.css` |
| `npm run build:app` | 0 | `ng build` → `dist/app`; chunk lazy por vista (intents, pipeline, document, activity, approvals) |
| `npm run build` (ambos) | 0 | Dos avisos (no errores) del builder de CSS sobre rutas absolutas de Windows |
| `npx tsc --noEmit` | 0 | Sin errores de tipos en `src/**` y `features/**` |

## 2. Comandos de prueba ejecutados

Cada comando distinto de las instrucciones de prueba por unidad se ejecutó **una vez**. Todos con código 0.

| Comando | Código | Resultado |
|---|---|---|
| `npx ng test --watch=false --include='src/app/intents/**/*.spec.ts'` | 0 | 69/69 SUCCESS (Chrome Headless 158) |
| `npx ng test --watch=false --include='src/app/pipeline/**/*.spec.ts' --include='src/app/document/**/*.spec.ts'` | 0 | 50/50 SUCCESS |
| `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'` | 0 | 53/53 SUCCESS |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | 0 | 53/53 SUCCESS |
| `npx cucumber-js features/intents.feature` | 0 | 7 escenarios / 70 pasos |
| `npx cucumber-js features/pipeline.feature` | 0 | 7 escenarios / 69 pasos |
| `npx cucumber-js features/approvals.feature` | 0 | 31 escenarios / 312 pasos |
| `npx cucumber-js features/activity.feature` | 0 | 11 escenarios / 110 pasos |
| `npm test` (suite completa) | 0 | 227/227 SUCCESS |
| `npx ng test --watch=false --include='src/app/**/*.spec.ts' --code-coverage` | 0 | 227/227 SUCCESS; informe en `coverage/aidlc-viewer-app/` |

**Totales**: 227 pruebas unitarias (Chrome Headless 158, motor de navegador real) y 56 escenarios BDD / 561 pasos. Cero fallos, cero saltados.

## 3. Cobertura

Comando: `npx ng test --watch=false --include='src/app/**/*.spec.ts' --code-coverage` (código 0). Informe: `coverage/aidlc-viewer-app/`. `angular.json` deja `codeCoverage: false` y **no hay umbral configurado** (no existe `karma.conf.js`): el 80 % se verifica leyendo el informe, no por código de salida.

Resumen global: `Statements 90.47 % (912/1008)`, `Branches 74.25 % (349/470)`, `Functions 93.04 % (254/273)`, **`Lines 92.87 % (808/870)`**.

| Unidad | Líneas cubiertas | Total | % |
|---|---|---|---|
| U1 `u1-skeleton-intents` (`src/app/intents`) | 196 | 216 | 90,74 % |
| U2 `u2-pipeline-document` (`src/app/pipeline`) | 107 | 126 | 84,92 % |
| U2 `u2-pipeline-document` (`src/app/document`) | 154 | 166 | 92,77 % |
| U3 `u3-approvals` (`src/app/approvals`) | 128 | 132 | 96,97 % |
| U4 `u4-activity-toasts` (`src/app/activity`) | 147 | 153 | 96,08 % |
| U4 `u4-activity-toasts` (`src/app/shared`) | 74 | 75 | 98,67 % |
| `src/app/app-shell` (shell de U1) | 2 | 2 | 100 % |
| **Total proyecto** | **808** | **870** | **92,87 %** |

**Aviso de cobertura**: Karma solo instrumenta `src/`, así que el código nuevo del backend (`server/approval-history.js`, `server/activity.js`, `server/lib/http.js`) **no entra en la métrica**. No hay runner de pruebas del backend en este repositorio y el plan no permite añadirlo: ese código se cubre con los escenarios BDD sobre funciones puras y con la verificación en caliente. No se bajó ni desactivó ningún umbral.

## 4. Verificación en caliente (servidor local real)

Con `node server.js` y `AIDLC_ROOT` apuntando al registro AI-DLC de este proyecto (`…\AI-DLC-FR-MONITOR\aidlc`), `AIDLC_NO_WATCH=1`:

| Comprobación | Resultado |
|---|---|
| `GET /api/approvals` | 200 en **5,3 ms**, `approvals=[]`: **0 pendientes** (ninguna etapa del único intent del workspace está en estado `awaiting` en este instante) |
| `GET /api/approvals/history?limit=100&offset=0` (fría) | 200 en **15,8 ms** — **`total: 70`** y 70 decisiones servidas (las 100 más recientes caben enteras). Antes de la cuarta reparación el mismo endpoint devolvía `total: 15` |
| `GET /api/approvals/history?limit=3&offset=3` | 200, tramo distinto (primera fila `2026-12-07T00:22:41Z`) y **`total` invariante: 70** |
| `GET /api/approvals/history?limit=100&offset=0` (cálida) | 200 en **1,8 ms** (caché de decisiones por intent ya poblada) |
| `GET /api/activity` | 200 en **14,2 ms**, `items=200` (feed del audit con actor y hora) |
| `GET /api/overview` | 200 en **14,3 ms** |
| `GET /api/approvals` con `Origin: http://evil.example` | **403** `application/problem+json` → `{"type":"/problems/origin-not-allowed","title":"Origen no permitido","status":403,"detail":"La petición no procede del mismo origen que el visor."}` |
| `GET /api/file?path=../../package.json` | **400** |
| Error interno forzado en la API de aprobaciones | **500 `application/problem+json`** con el mensaje interno solo en el log del servidor (ejecución anterior; su ruta no cambió en la cuarta reparación, y el cuerpo de `sendFailure` lo cubre un escenario BDD en verde) |

Primera fila del historial: `2026-12-10T01:51:46Z · approved · code-generation · Aprobación de etapa: code-generation`, con `intent: 261204-adopcion-aidlc`. **Las 70 filas declaran su origen** (`intent` y `workspace`): 70 de 70.

**Nota de entorno**: el visor resuelve su raíz AI-DLC desde el estado persistido del proyecto (`config.root`), que en esta máquina apunta a otro workspace (`admin-FTTH`); con esa raíz el historial sale vacío. La comprobación de arriba apunta `AIDLC_ROOT` al registro de este proyecto, que es el que corresponde a este cambio.

**Nota sobre el ámbito del workspace**: este workspace contiene **un solo intent** (`261204-adopcion-aidlc`), así que el ámbito «todo el workspace» y el «intent activo» dan hoy el mismo resultado y la comprobación en caliente no puede discriminar entre los dos. La discriminación está cubierta por los escenarios BDD de U3, que construyen dos intents sintéticos («La lista de pendientes abarca todo el espacio de trabajo» y «El ámbito de un intent concreto acota la lista de pendientes»). Con otra raíz AI-DLC el mismo código sirve pendientes y decisiones de trabajos ajenos, y por eso cada fila declara ahora su `intent` y su `workspace`.

## 5. Matriz de verificación de objetivos (final)

| Target ID | Origen | Esperado | Real | Evidencia | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-API-LATENCY | `nfr-requirements/performance-requirements.md` NFR4.2 (U1–U4) | < 200 ms | 5,3 ms (`/api/approvals`), 15,8 ms fría y 1,8 ms cálida (`/api/approvals/history`), 14,2 ms (`/api/activity`), 14,3 ms (`/api/overview`) | §4 | — | **Met** |
| T-COVERAGE-PROJECT | `tech-stack-decisions.md` NFR1.1 (4 unidades) | ≥ 80 % de líneas del código nuevo | 92,87 % (808/870) | §3 | — | **Met** |
| T-COVERAGE-U1 | NFR1.1 (U1) | ≥ 80 % | 90,74 % (196/216) | §3 | — | **Met** |
| T-COVERAGE-U2 | NFR1.1 (U2) | ≥ 80 % | 84,92 % (pipeline) y 92,77 % (document) | §3 | — | **Met** |
| T-COVERAGE-U3 | NFR1.1 (U3) | ≥ 80 % | 96,97 % (128/132) | §3 | — | **Met** |
| T-COVERAGE-U4 | NFR1.1 (U4) | ≥ 80 % | 96,08 % (activity) y 98,67 % (shared) | §3 | — | **Met** |
| T-COVERAGE-IN-CI | NFR1.1 («verificado en CI antes de integrar») | CI ejecuta la cobertura antes de integrar | — | — | ci-pipeline | **N/A** |
| T-TYPES | `tech-stack-decisions.md` NFR3.1 («sin errores de tipos») | `tsc --noEmit` sin errores | 0 errores | §1 | — | **Met** |
| T-SUITE-GREEN | NFR3.1 + `scope_floor` («Keep the existing test suite green») | suite completa verde | 227/227 unitarias + 56 escenarios / 561 pasos BDD | §2 | — | **Met** |
| T-TESTVOL | Testing Contract `strategy_volume` | ≥ 1 prueba unitaria de camino feliz por componente | 26 `*.spec.ts` cubren los 26 componentes/servicios/modelos nuevos | §2 | — | **Met** |
| T-SERVE | `performance-requirements.md` NFR4.2 (U1, U3) | `127.0.0.1:5600`, sin contenedores | servidor local; sin contenedores ni entornos cloud | §4 | — | **Met** |
| T-PAGINATION | NFR4.2 y NFR Design (U3) | historial ≤ 100 decisiones más recientes, paginado con `limit`/`offset` | la paginación se aplica sobre **decisiones**: `total: 70` es el número real de decisiones del audit completo y la página trae las más recientes; `limit`/`offset` paginan con `total` invariante | §4 | — | **Met** |
| T-RFC9457 | `security-requirements.md` NFR4.4 (4 unidades) | errores en `application/problem+json` | **Cumplido** en la API nueva/reconciliada: 403 con `Content-Type: application/problem+json` comprobado en esta ejecución; el 500 forzado se comprobó en la ejecución anterior y su ruta no cambió; la UI normaliza con `parseProblem` | §4 | — | **Met** |
| T-SECURITY | `security-requirements.md` NFR4.3 (4 unidades) | solo lectura, sin secretos, rutas confinadas, origen, escape | 403 con `Origin` ajeno; 400 con `../../`; el visor Angular escapa Markdown/HTML; las vistas no escriben en el workspace | §4 | — | **Met** |
| T-ACTIVITY-FEED | C1 (`GET /api/activity`), AC4.1.1 | el feed del audit existe y trae actor y hora | 200 con `items=200` de `ActivityEventView[]` | §4 | — | **Met** |
| T-PENDING-SCOPE | `security-requirements.md` NFR4.3 (U3), Q1 = A | pendientes e historial abarcan **todo el espacio de trabajo** | la lista de pendientes no filtra por el intent activo (`collectPending()` con ámbito `workspace`) y el historial agrega el audit de todos los intents; cubierto por los escenarios BDD «La lista de pendientes abarca todo el espacio de trabajo» y «El historial del backend agrega las decisiones de todos los intents del workspace» | §2 | — | **Met** |
| T-GATE-ROWS | AC3.2.1, C1 | el historial muestra decisiones de la persona, no filas que escribió el motor | las reaperturas que escribió el motor (`Reopen: jump` / `Reopen: redo`) quedan fuera del historial y `Reopen: change` (la petición de cambios de la persona) entra como rechazo; cubierto por los escenarios BDD de la cuarta reparación | §2 | — | **Met** |
| T-RENDER | `performance-requirements.md` NFR4.2 (U1–U3) | render inicial < 1 s | sin medición: las suites corren en Chrome Headless (motor real) pero ninguna aserción mide tiempos | §2 | performance-validation | **Unverified** |
| T-SSE | `performance-requirements.md` NFR4.2 (U1–U4) | reflejo de un evento SSE < 1 s | sin medición (misma razón que T-RENDER) | §2 | performance-validation | **Unverified** |
| T-DOC | `performance-requirements.md` NFR4.2 (U2) | apertura de documento < 1 s | sin medición (misma razón que T-RENDER) | §2 | performance-validation | **Unverified** |
| T-TOAST | `performance-requirements.md` (U4) | toast visible < 1 s | sin medición (misma razón que T-RENDER) | §2 | performance-validation | **Unverified** |
| T-LINT-FORMAT | `tech-stack-decisions.md` NFR3.1 («ESLint + Prettier») | ESLint + Prettier sin errores antes de integrar | no ejecutable: el repositorio **no tiene** `eslint`/`prettier` instalados ni configurados, ni script `lint`, ni paso de lint en `.github/workflows/ci.yml` | §1, §7 | ci-pipeline | **N/A** |

Leyenda: `Met` = comprobado con evidencia en esta máquina; `Not Met` = objetivo aplicable que no se cumple; `Unverified` = aplicable pero sin comprobación ejecutable aquí; `N/A` = la etapa que lo posee está más adelante en el plan.

## 6. Diagnóstico de los fallos

Resueltos: **F-1** (RFC 9457 a medio aplicar), **F-2** (historial sin fuente durable) y **F-3** (`GET /api/activity` inexistente), por el Loop-back 1; **F-6** (la lista de pendientes filtrada por el intent activo) y **F-7** (las reaperturas de etapa del motor presentadas como rechazos), por el Loop-back 3; **F-11** (el tope del historial recortaba por entradas de audit), **F-12** (la exclusión de reaperturas descartaba también `Reopen: change`), **F-13** (las decisiones de plan y de resumen no entraban en el historial) y **F-14** (la fila no declaraba su origen), por el Loop-back 4. Abiertos:

- **F-4 — Cuatro presupuestos de latencia en el navegador sin medición** (T-RENDER, T-SSE, T-DOC, T-TOAST: `Unverified`). Los NFR los prescriben como «verificación manual/local en el checkpoint; no hay entorno de carga» y ninguna suite asserta tiempos. *Fix candidato A*: aserciones de reloj en las suites de componentes (corren en Chrome Headless) — esfuerzo medio, coste financiero ninguno, riesgo medio (frágiles bajo carga; convertirían la suite en un test de rendimiento, que el Testing Contract no pide). *Fix candidato B*: dejarlos en `performance-validation` (4.6) — esfuerzo ninguno, coste financiero ninguno, riesgo: quedan sin medir hasta esa etapa. **La persona ya eligió B** en el Loop-back 1, y esa decisión sigue vigente: `performance-validation` está en el plan (`[ ]`, más adelante) y es la etapa que los posee.
- **F-5 — Trazabilidad transversal con 10 IDs sin cubrir** (`cross-unit-traceability.md`): seis son obligaciones de CI (`ci-pipeline`) y cuatro son requisitos de proceso cuya evidencia está en el audit y en los planes.
- **F-8 — El repositorio no tiene ESLint ni Prettier** pese a la regla afirmada del equipo, y el pipeline de CI no ejecuta lint ni formato: ese gate solo puede montarse en `ci-pipeline`.
- **F-9 — La pestaña «Aprobaciones» del shell sigue deshabilitada**: `app-shell.component.ts` es de U1 y ningún plan lo toca, así que la vista se alcanza por URL (`/app/approvals`).
- **F-10 — Límites del historial** (menores del review): la detección de «pregunta de puerta» es una heurística por texto de opciones indexada por etapa/unidad.
- **F-15 — El presupuesto de latencia no está medido sobre el alcance elegido** (`Major` del review de U3 de este intento): la medición de §4 usa una raíz AI-DLC de **un solo intent** (70 decisiones, 15,8 ms fría), mientras el alcance del historial es todo el espacio de trabajo y `listApprovalHistory` recorre todos los intents leyendo su audit entero. Sobre una raíz con veinte trabajos (la que motivó ese alcance) no hay medición en esta máquina.

## 7. Loop-Back Log

_(5 loop-backs; el cuarto y el quinto los autorizó la persona de forma explícita, por encima del límite de 3)_

### Loop-back 5 — 2026-12-10T02:23:26Z

- **Diagnosis**: la quinta ejecución no deja ningún objetivo `Not Met`, pero sí **cuatro objetivos `Unverified`**: T-RENDER (render inicial < 1 s, U1–U3), T-SSE (reflejo de un evento SSE < 1 s, U1–U4), T-DOC (apertura de documento < 1 s, U2) y T-TOAST (toast visible < 1 s, U4). Ninguna suite asserta tiempos y el comando de verificación (`npm test`) tampoco los mide, así que no hay comprobación ejecutable en esta máquina.
- **Root-cause stage**: code-generation (3.5). Las suites de componentes que podrían medir esos cuatro presupuestos se generan en esa etapa y hoy no llevan ninguna aserción de reloj.
- **Planned fix** (las cuatro unidades, porque los cuatro objetivos las abarcan): añadir aserciones de reloj en las suites de componentes, que corren en **Chrome Headless** (motor de navegador real), para los cuatro presupuestos: render inicial (U1, U2, U3), reflejo de un evento SSE (U1, U2, U3, U4), apertura de documento (U2) y toast visible (U4). Cada presupuesto llega con su prueba en la unidad que lo declara.
- **Estimated impact**: esfuerzo medio (aserciones nuevas en las suites de varias unidades, con su documentación de umbrales); coste financiero: ninguno; riesgo: medio — las aserciones de tiempo son frágiles bajo carga y convierten la suite en una prueba de rendimiento, que el Testing Contract no pide hoy.
- **Decisión de la persona**: «Retry with fix» (2026-12-10T02:23Z). Autoriza explícitamente el **quinto** loop-back, por encima del límite de 3/3.

### Loop-back 3 — 2026-12-06T22:20:00Z

- **Diagnosis**: dos objetivos `Not Met`. (1) **T-PENDING-SCOPE**: la lista de pendientes sigue filtrada por el intent activo (`collectPending()` → `only = activeIntentName()`), aunque el requisito aprobado que justifica el cambio (Q1 = A de los NFR de U3) dice que «pendientes e historial abarcan todo el espacio de trabajo»; el historial ya lo cumple. (2) **T-GATE-ROWS**: el historial enseña como «rechazada» tres filas `GATE_REJECTED` que en realidad son **reaperturas de etapa** escritas por el motor (`Reopen: jump`) al reabrir esta etapa —los loop-backs autorizados por la persona—, no decisiones de la persona.
- **Root-cause stage**: code-generation (3.5), en el alcance de U3. `server/approvals.js` sigue llamaendo a `collectPending(activeIntentName())`, y `server/approval-history.js` no distingue una decisión de la persona de una fila que escribió el motor.
- **Planned fix** (solo U3):
  1. **Alcance de los pendientes**: la recolección de aprobaciones pendientes deja de filtrar por el intent activo, de modo que la lista de pendientes y el historial abarcan todo el espacio de trabajo como fija Q1 = A. **No se toca ningún archivo de U1**: el shell de U1 no consume la lista de pendientes (solo declara la pestaña «Aprobaciones» deshabilitada), así que el cambio es del lado servidor y no altera su código.
  2. **Filas que escribió el motor**: el historial excluye las reaperturas de etapa (`Reopen: jump`) o las distingue de las decisiones de la persona, para que AC3.2.1 muestre solo decisiones reales.
- **Estimated impact**: esfuerzo medio (dos cambios en el servidor de aprobaciones con sus escenarios BDD); coste financiero: ninguno; riesgo medio —el alcance de los pendientes cambia lo que ve el visor y lo que difunde el SSE—.
- **Decisión de la persona**: «Retry with fix» (2026-12-06T22:20Z). Autoriza el loop-back; la aprobación del plan está desactivada en esta máquina, así que el plan reparado se construye directamente con su aviso.
- **Resultado**: **cerrado en cuanto a los dos objetivos**. U3 reconstruyó su unidad (27 pasos): `server/approvals.js` aplica el ámbito `workspace` a la lista de pendientes y `server/approval-history.js` excluye las reaperturas que escribió el motor. El checkpoint quedó verificado (`npm test`, 220/220) y aprobado; los escenarios BDD de U3 suben a 23 (237 pasos) y cubren el ámbito del workspace y la exclusión de las reaperturas. El review del intento (U3 `reviews/review-04.md`) devolvió `NOT-READY` con **4 Major** (F-11, F-12, F-13, F-14) y 2 menores, y F-11 dejó T-PAGINATION en `Not Met`. El límite de 3 loop-backs quedaba agotado, así que esos cuatro Major se elevaron a la persona en la puerta de la etapa.

### Loop-back 4 — 2026-12-07T00:33:35Z

- **Diagnosis**: la cuarta ejecución deja **un objetivo `Not Met`** (T-PAGINATION) y **cuatro hallazgos `Major`** del review de U3 (`reviews/review-04.md`, veredicto `NOT-READY`):
  1. **F-11 — T-PAGINATION (`Not Met`)**. `listApprovalHistory()` lee como mucho `AUDIT_LIMIT = 1000` entradas de audit por intent, así que el recorte ocurre **antes** de contar decisiones: el endpoint sirve 16 decisiones (6 menos que en la tercera ejecución, y de este mismo intent), nunca llega a las «100 decisiones más recientes» de NFR4.2 y su `total` es parcial.
  2. **F-12 — la petición de cambios de la persona desaparece del historial**. `isReopen()` decide por la **presencia** del campo `Reopen`, de modo que descarta igual `Reopen: jump` (reapertura del motor) y `Reopen: change` (la petición de cambios de la persona). El motor decide por el **valor** del campo: `rejectionIsFreshAttempt()` en `aidlc-lib.ts` solo considera «intento nuevo» cuando el valor es distinto de `change`.
  3. **F-13 — el historial no reconoce dos decisiones de la persona**. `PLAN_APPROVAL_RECORDED` (3 filas en este audit) y `SUMMARY_CONFIRMATION_RECORDED` (12) están en `DECISION_CLOSING_EVENTS` del motor, pero `toApprovalDecisions()` solo reconoce `DECISION_RECORDED`, `QUESTION_ANSWERED`, `GATE_APPROVED` y `GATE_REJECTED`: 15 decisiones no se ven.
  4. **F-14 — el ámbito del workspace no se puede distinguir en la vista**. Q1 = A de los NFR de U3 («pendientes e historial abarcan todo el espacio de trabajo») presupone «un único workspace», y con otra raíz AI-DLC el mismo código sirve 22 pendientes y 230 decisiones de 20 trabajos ajenos. El contrato C3 (`ApprovalView`: `id`, `stage`, `title`, `documentPath`, `decision`, `date`) no tiene ningún campo de workspace o intent.
- **Root-cause stage**: code-generation (3.5), en el alcance de U3. Los cuatro puntos viven en `server/approval-history.js` (F-11, F-12, F-13), en `server/approvals.js` (F-14, en el view model de la fila) y en el contrato C3 (`contract-summary.md`, que U3 consume).
- **Planned fix** (solo U3):
  1. **Paginación por decisiones**: `listApprovalHistory()` cuenta decisiones sobre el conjunto agregado y pagina sobre ese recuento, en vez de recortar el audit por entradas; el `total` pasa a ser el total real de decisiones.
  2. **`Reopen` por valor**: `isReopen()` acepta solo `jump` y `redo` (reaperturas del motor) y deja entrar `change` (la petición de cambios de la persona), alineado con `rejectionIsFreshAttempt()` del motor.
  3. **Eventos de decisión que faltaban**: `toApprovalDecisions()` reconoce `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` como decisiones de la persona, con su etapa, su título y su fecha.
  4. **Fila con origen**: la fila del historial declara su **workspace e intent**, y el contrato C3 (`ApprovalView`) incorpora ese campo para que el panel distinga las decisiones de trabajos distintos.
  Cada punto llega con sus escenarios BDD (`features/approvals.feature`) y sus pruebas unitarias (`src/app/approvals/**`).
- **Estimated impact**: esfuerzo medio (cambios en el servidor de aprobaciones, en el contrato C3 y en la vista Angular, con sus pruebas); coste financiero: ninguno; riesgo medio — el punto 4 es un cambio de contrato y el punto 1 cambia la semántica de `total`.
- **Decisión de la persona**: «Retry with fix» (2026-12-07T00:33Z). Autoriza explícitamente el **cuarto** loop-back, por encima del límite de 3/3.
- **Resultado**: **cerrado en esta quinta ejecución**. U3 reconstruyó su unidad (35 pasos): la paginación se aplica sobre decisiones (`total: 70` real, 15,8 ms fría y 1,8 ms cálida), el filtro de reaperturas decide por el valor de `Reopen`, las decisiones de plan y de resumen entran en el historial y cada fila declara su `intent` y su `workspace` (70 de 70). El checkpoint quedó verificado (`npm test`, 227/227) y aprobado; los escenarios BDD de U3 suben a 31 (312 pasos) y las unitarias a 53. El review del intento (`reviews/review-05.md`) devolvió `READY` con 9 hallazgos previos corregidos, 18 que siguen aplicando (1 Major y 17 menores) y 2 nuevos (F-15). **T-PAGINATION pasa a `Met`** y ningún objetivo queda `Not Met`.

### Loop-back 1 — 2026-12-06T04:38:03Z

- **Diagnosis**: tres objetivos `Not Met` (T-RFC9457, T-PAGINATION, F-3 sobre AC4.1.x) y cuatro `Unverified`. La compilación y la suite estaban en verde, así que el fallo no estaba en el andamiaje de pruebas sino en el producto: **el lado servidor del contrato C1 no estaba construido**. En caliente se comprobó que `GET /api/activity` respondía 404, que `GET /api/approvals/history` respondía siempre `{"approvals":[],"total":0}` y que las rutas de la API nueva seguían emitiendo `{ error: string }` con el mensaje interno en crudo.
- **Root-cause stage**: code-generation (3.5). El contrato C1 declara endpoints y garantías de servidor, y las unidades asumen que ya existen; pero las cuatro son de tipo `ui` y ninguna es dueña del backend.
- **Planned fix**: (1) **U3**: historial con fuente **durable** (decisiones del audit del motor, `DECISION_RECORDED` emparejado con `QUESTION_ANSWERED`) en vez del `Map` en memoria, conservando `limit`/`offset` y `total`; y **RFC 9457** en la API de aprobaciones, sin filtrar el mensaje interno. (2) **U4**: implementar `GET /api/activity` según C1, con actor y hora, y responder también en RFC 9457. (3) U1 y U2 conservan su trabajo, sus revisiones y sus aprobaciones.
- **Estimated impact**: esfuerzo medio-alto (tres cambios de servidor más sus pruebas, y decidir la forma exacta del view model de la decisión a partir del audit); coste financiero: ninguno; riesgo: medio — se tocan C1 y el store compartido.
- **Decisión de la persona**: «Retry with fix» (2026-12-06). Autorizó el loop-back; la aprobación del plan está desactivada en esta máquina, así que cada plan reparado se construyó directamente con su aviso.
- **Resultado**: **cerrado**. U4 reconstruyó su unidad (13 pasos) y U3 la suya (17 pasos); ambos checkpoints quedaron verificados (`npm test`, exit 0) y aprobados. F-1, F-2 y F-3 quedaron resueltos.

### Loop-back 2 — 2026-12-06T17:27:26Z

- **Diagnosis**: los tres `Not Met` estaban resueltos, pero la etapa no podía declarar un resultado pleno: (a) los cuatro presupuestos de latencia en el navegador seguían **sin medición ejecutable**; (b) el historial de U3 tenía dos puntos de **alcance** marcados como Major por el review: solo emparejaba `DECISION_RECORDED` + `QUESTION_ANSWERED` (dejando fuera `GATE_APPROVED` / `GATE_REJECTED`) y la fuente era el audit del **intent activo**, en contra de Q1 = A («sin filtrar por intent»).
- **Root-cause stage**: code-generation (3.5), en el alcance de U3. La fuente del historial se fijó en el intent activo y el conjunto de eventos que cuentan como «decisión registrada» se limitó a los dos de pregunta; C1 y AC3.2.1 no se leen contra esa elección.
- **Planned fix** (solo U3): (1) la fuente pasa a ser el audit de **todos los intents del workspace**, con `total` sobre el conjunto agregado; (2) `GATE_APPROVED` y `GATE_REJECTED` entran con decisión y fecha, sin duplicar una decisión ya emparejada por pregunta/respuesta. Los cuatro presupuestos de latencia se **mantienen aplazados** a `performance-validation` (4.6), como ya se decidió en el Loop-back 1.
- **Estimated impact**: esfuerzo medio (ampliar la fuente y el conjunto de eventos del historial, con sus pruebas BDD); coste financiero: ninguno; riesgo: medio — se tocan C1 y la forma del view model de la decisión.
- **Decisión de la persona**: «Retry with fix» (2026-12-06T17:27Z).
- **Resultado**: **cerrado** en cuanto al alcance del historial: el historial devuelve 22 decisiones (14 de puerta) de todos los intents del workspace y pagina con `limit`/`offset`. El review del intento (U3 `reviews/review-03.md`) dejó dos Major nuevos, que son F-6 (los pendientes siguen filtrados por el intent activo) y F-7 (las reaperturas de etapa del motor aparecen como rechazos), más tres menores (F-10).
