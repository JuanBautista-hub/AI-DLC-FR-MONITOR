# Build and Test Summary — Observabilidad del visor (Angular)

## Estado general

**Build: correcto.** `npm run build` (Tailwind + `ng build`) sale con código 0 y emite un chunk lazy por vista.

**Tests: correctos.** 220/220 pruebas unitarias (Chrome Headless 158) y 48 escenarios BDD / 486 pasos, todos verdes. Cada comando distinto de las instrucciones de prueba por unidad se ejecutó una vez.

**Cobertura: 92,87 % de líneas del código nuevo** (808/870), por encima del piso del 80 % del equipo, tanto en agregado como por unidad.

**Type check: correcto.** `npx tsc --noEmit` sale con código 0.

**Resultado de la etapa: no completamente satisfactorio.** Los tres `Not Met` de la primera ejecución están resueltos (el lado servidor del contrato C1 se construyó en el Loop-back 1), el alcance del historial se amplió en el Loop-back 2 (22 decisiones, 14 de puerta, de todos los intents del workspace) y los dos objetivos pendientes de esa ronda quedaron resueltos en el **Loop-back 3** (la lista de pendientes ya abarca el workspace y las reaperturas que escribió el motor ya no salen como rechazos). Quedan **un objetivo `Not Met`** (T-PAGINATION: el tope del historial recorta por entradas de audit, no por decisiones), **cuatro `Unverified`** (los presupuestos de latencia en el navegador, sin comprobación ejecutable aquí, aplazados a `performance-validation` por decisión de la persona) y **cuatro hallazgos `Major` del review de U3** (F-11, F-12, F-13, F-14) que ya no pueden repararse dentro de este intento porque el límite de 3 loop-backs está agotado: se elevan a la persona en la puerta de la etapa.

## Inventario de tipos de prueba

| Tipo | Generado | Ejecutado | Resultado |
|---|---|---|---|
| Unitarias (TestBed + Karma + Jasmine) | Por unidad en Code Generation (26 `*.spec.ts`) | Sí | 220/220 verdes |
| BDD (Cucumber.js + Gherkin) | Por unidad en Code Generation (4 features) | Sí | 48 escenarios / 486 pasos verdes |
| Integración | No (estrategia `Minimal`: ninguna etapa genera ficheros de instrucciones adicionales) | — | — |
| Rendimiento / seguridad / E2E / accesibilidad | No (estrategia `Minimal`) | — | — |

Estrategia de pruebas activa: **Minimal**. El `Testing Contract` es idéntico en las cuatro unidades (metodología `custom`: escenarios BDD primero y prueba unitaria antes de cada componente).

## Matriz de verificación de objetivos

| Target ID | Origen | Esperado | Real | Evidencia | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-API-LATENCY | NFR4.2 (U1–U4) | < 200 ms | 31 / 17 / 18 / 18 ms | test-results.md §4 | — | **Met** |
| T-COVERAGE-PROJECT | NFR1.1 | ≥ 80 % | 92,87 % (808/870) | test-results.md §3 | — | **Met** |
| T-COVERAGE-U1 | NFR1.1 (U1) | ≥ 80 % | 90,74 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-U2 | NFR1.1 (U2) | ≥ 80 % | 84,92 % / 92,77 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-U3 | NFR1.1 (U3) | ≥ 80 % | 96,97 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-U4 | NFR1.1 (U4) | ≥ 80 % | 96,03 % / 98,67 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-IN-CI | NFR1.1 | CI ejecuta la cobertura antes de integrar | — | — | ci-pipeline | **N/A** |
| T-TYPES | NFR3.1 | `tsc --noEmit` sin errores | 0 errores | test-results.md §1 | — | **Met** |
| T-SUITE-GREEN | NFR3.1 + `scope_floor` | suite verde | 220/220 + 48 escenarios / 486 pasos | test-results.md §2 | — | **Met** |
| T-TESTVOL | `strategy_volume` | ≥ 1 camino feliz por componente | 26 specs para 26 componentes | test-results.md §2 | — | **Met** |
| T-SERVE | NFR4.2 (U1, U3) | `127.0.0.1:5600`, sin contenedores | confirmado en caliente | test-results.md §4 | — | **Met** |
| T-PAGINATION | NFR4.2 / NFR Design (U3) | historial ≤ 100 paginado | la paginación funciona, pero la fuente se recorta por entradas de audit (1000 por intent): el endpoint sirve 16 decisiones (6 menos que antes, de este mismo intent) y `total` es parcial | test-results.md §4, §6 (F-11) | — | **Not Met** |
| T-PENDING-SCOPE | NFR4.3 (U3), Q1 = A | pendientes e historial de todo el workspace | la lista de pendientes ya no filtra por el intent activo (ámbito `workspace`) y el historial agrega el audit de todos los intents; cubierto por dos escenarios BDD con dos intents sintéticos | test-results.md §2 | — | **Met** |
| T-GATE-ROWS | AC3.2.1, C1 | el historial muestra decisiones de la persona | las reaperturas que escribió el motor (`Reopen: jump` / `Reopen: redo`) quedan fuera; cubierto por dos escenarios BDD. La exclusión es más ancha de lo debido y descarta también la petición de cambios de la persona (F-12) | test-results.md §2, §6 (F-12) | — | **Met** |
| T-RFC9457 | NFR4.4 (4 unidades) | `application/problem+json` | cumplido en la API nueva/reconciliada, sin filtrar el mensaje interno | test-results.md §4 | — | **Met** |
| T-SECURITY | NFR4.3 (4 unidades) | solo lectura, sin secretos, rutas confinadas, origen, escape | 403 con `Origin` ajeno; 400 con `../../`; escape en el visor | test-results.md §4 | — | **Met** |
| T-ACTIVITY-FEED | C1 (`GET /api/activity`), AC4.1.1 | el feed del audit existe con actor y hora | 200 con `items=200` de `ActivityEventView[]` | test-results.md §4 | — | **Met** |
| T-RENDER | NFR4.2 (U1–U3) | render inicial < 1 s | sin medición ejecutable | test-results.md §5 | performance-validation | **Unverified** |
| T-SSE | NFR4.2 (U1–U4) | reflejo SSE < 1 s | sin medición ejecutable | test-results.md §5 | performance-validation | **Unverified** |
| T-DOC | NFR4.2 (U2) | apertura de documento < 1 s | sin medición ejecutable | test-results.md §5 | performance-validation | **Unverified** |
| T-TOAST | NFR4.2 (U4) | toast visible < 1 s | sin medición ejecutable | test-results.md §5 | performance-validation | **Unverified** |
| T-LINT-FORMAT | NFR3.1 | ESLint + Prettier antes de integrar | no ejecutable: el repositorio no los tiene configurados | test-results.md §1, §7 | ci-pipeline | **N/A** |

## Preparación para el despliegue

| Aspecto | Estado | Nota |
|---|---|---|
| Build-ready | Sí | `npm run build` correcto; el backend sirve el build Angular en `dist/` |
| Test-ready | Sí | Suite completa verde; runner disponible (`npm test`, `npx cucumber-js`) |
| Coverage-ready | Sí | 92,87 % del código nuevo; falta el umbral automático (lo aporta `ci-pipeline`) y el backend no entra en la métrica de Karma |
| Deployment-ready | Con reservas | El lado servidor de C1 está construido y verificado; quedan sin medir los cuatro presupuestos de latencia en el navegador y sin montar el gate de lint/formato |

## Limitaciones y puntos pendientes

1. **F-4 — Cuatro presupuestos de latencia en el navegador sin medición** (T-RENDER, T-SSE, T-DOC, T-TOAST). Ninguna suite asserta tiempos y el comando de verificación no los mide. Quedan aplazados a `performance-validation` (4.6) por decisión de la persona; la alternativa —aserciones de reloj en las suites— convertiría la suite en un test de rendimiento y es frágil bajo carga.
2. **F-5 — Trazabilidad transversal con 10 IDs sin cubrir** (`cross-unit-traceability.md`): seis son obligaciones de CI (`ci-pipeline`) y cuatro son requisitos de proceso cuya evidencia está en el audit y en los planes.
3. **F-6 — Cerrado por el Loop-back 3**: la lista de pendientes ya no filtra por el intent activo; el ámbito por defecto es el espacio de trabajo (`server/approvals.js`), sin tocar archivos de U1.
4. **F-7 — Cerrado por el Loop-back 3**: el historial excluye las reaperturas que escribió el motor, con dos escenarios BDD que lo cubren. La exclusión es demasiado amplia (F-12).
5. **F-8 — El repositorio no tiene ESLint ni Prettier** pese a la regla afirmada del equipo, y el pipeline no ejecuta lint ni formato: ese gate solo puede montarse en `ci-pipeline`.
6. **F-9 — La pestaña «Aprobaciones» del shell sigue deshabilitada**: `app-shell.component.ts` es de U1 y ningún plan lo toca, así que la vista se alcanza por URL (`/app/approvals`).
7. **F-10 — Límites del historial** (menores del review): detección heurística de la «pregunta de puerta» y coste por página de 176 ms con 24 intents, cerca del presupuesto de 200 ms y sin caché.
8. **F-11 — El tope del historial recorta por entradas de audit, no por decisiones** (T-PAGINATION, `Not Met`; `Major` del review de U3). Con `AUDIT_LIMIT = 1000` por intent, el endpoint sirve 16 decisiones —6 menos que antes, y de este mismo intent—, nunca llega a las 100 más recientes de NFR4.2 y su `total` es parcial. *Impacto*: esfuerzo bajo-medio, coste financiero ninguno, riesgo bajo-medio.
9. **F-12 — La exclusión de las reaperturas descarta la petición de cambios de la persona** (`Major` del review de U3). `isReopen()` decide por la presencia del campo `Reopen`; el motor, en cambio, lo decide por su **valor** (`rejectionIsFreshAttempt` en `aidlc-lib.ts`): solo `jump` y `redo` son «intento nuevo», y `change` es la petición de cambios de la persona. *Impacto*: esfuerzo bajo, coste financiero ninguno, riesgo bajo.
10. **F-13 — El historial no incluye las decisiones de aprobación de plan ni de confirmación de resumen** (`Major` del review de U3). El audit registra `PLAN_APPROVAL_RECORDED` (3) y `SUMMARY_CONFIRMATION_RECORDED` (12) y el motor los lista en `DECISION_CLOSING_EVENTS`, pero el historial no los reconoce: 15 decisiones de la persona no se ven. *Impacto*: esfuerzo bajo-medio, coste financiero ninguno, riesgo bajo.
11. **F-14 — El ámbito del workspace no se puede distinguir en la vista** (`Major` del review de U3). Q1 = A de los NFR de U3 da por hecho «un único workspace»,前提 que no se cumple: con otra raíz, el mismo código sirve 22 pendientes y 230 decisiones de 20 trabajos ajenos, y el contrato C3 (`ApprovalView`) no tiene ningún campo de workspace o intent, así que en el panel esas filas son indistinguibles. *Impacto*: esfuerzo medio (cambio de contrato), coste financiero ninguno, riesgo medio.
12. **El backend no entra en la métrica de cobertura**: Karma solo instrumenta `src/` y el repositorio no tiene runner de pruebas para `server/`. No se bajó ningún umbral; ese código se cubre con los escenarios BDD sobre funciones puras y con la verificación en caliente.
13. **Dos cambios posteriores a la revisión de U4** (aceptados con la política de guardas `off`): `server/activity.d.ts` y `server/lib/http.d.ts` (declaraciones de tipos para que los pasos BDD importen los módulos CommonJS con tipos) y el tipo de `PROBLEMS` en `features/steps/activity.steps.ts`; y el 400 de `/api/file` volvió al cuerpo legado `{ error: string }` porque esa ruta es del visor clásico y su mensaje se degradaba a «HTTP 400».
14. **El manifiesto de U4 reclama `package.json`, `src/app/app.routes.ts` y `public/tailwind.css`**, ficheros compartidos con U3: los escribió el intento anterior de U4 y la regla de reutilización de artefactos obliga a conservar sus rutas. El motor mide el código cambiado desde la línea base de cada intento.
15. **Avisos de cambio de ficheros del motor**: «The activity toasts Unit's list of files changed after it was reviewed; carrying on.» y «I could not check Code Generation for files changed outside the units on this machine; carrying on.».

## Fuentes (artefactos de Code Generation consumidos)

| Unidad | `code-generation-plan.md` | `unit-test-instructions.md` | `code-summary.md` |
|---|---|---|---|
| U1 `u1-skeleton-intents` | `construction/u1-skeleton-intents/code-generation/code-generation-plan.md` | `construction/u1-skeleton-intents/code-generation/unit-test-instructions.md` | `construction/u1-skeleton-intents/code-generation/code-summary.md` |
| U2 `u2-pipeline-document` | `construction/u2-pipeline-document/code-generation/code-generation-plan.md` | `construction/u2-pipeline-document/code-generation/unit-test-instructions.md` | `construction/u2-pipeline-document/code-generation/code-summary.md` |
| U3 `u3-approvals` | `construction/u3-approvals/code-generation/code-generation-plan.md` | `construction/u3-approvals/code-generation/unit-test-instructions.md` | `construction/u3-approvals/code-generation/code-summary.md` |
| U4 `u4-activity-toasts` | `construction/u4-activity-toasts/code-generation/code-generation-plan.md` | `construction/u4-activity-toasts/code-generation/unit-test-instructions.md` | `construction/u4-activity-toasts/code-generation/code-summary.md` |

## Ficheros de esta etapa

| Fichero | Contenido |
|---|---|
| `build-instructions.md` | Dependencias, entorno, compilación, verificaciones y resolución de problemas |
| `test-results.md` | Resultados de build y tests, cobertura, verificación en caliente, matriz de objetivos, diagnóstico y `## Loop-Back Log` |
| `cross-unit-traceability.md` | Cobertura transversal de FR/AC/NFR y hallazgos |
| `build-and-test-summary.md` | Este resumen |
