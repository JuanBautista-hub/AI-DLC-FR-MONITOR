# Build and Test Summary — Observabilidad del visor (Angular)

## Estado general

**Build: correcto.** `npm run build` (Tailwind + `ng build`) sale con código 0 y emite un chunk lazy por vista.

**Tests: correctos.** 227/227 pruebas unitarias (Chrome Headless 158) y 56 escenarios BDD / 561 pasos, todos verdes. Cada comando distinto de las instrucciones de prueba por unidad se ejecutó una vez.

**Cobertura: 92,87 % de líneas del código nuevo** (808/870), por encima del piso del 80 % del equipo, tanto en agregado como por unidad.

**Type check: correcto.** `npx tsc --noEmit` sale con código 0.

**Resultado de la etapa: no completamente satisfactorio.** Es la quinta ejecución, la primera después de la cuarta reparación (Loop-back 4, U3). Los `Not Met` de las ejecuciones anteriores están resueltos: el lado servidor del contrato C1 (Loop-back 1), el alcance del historial (Loop-back 2), el alcance de las pendientes y las reaperturas del motor (Loop-back 3) y, en esta ejecución, **T-PAGINATION** (la paginación se aplica sobre decisiones: `total: 70` real, 15,8 ms fría y 1,8 ms cálida) y los cuatro `Major` del review de U3 (F-11, F-12, F-13, F-14). **Ningún objetivo queda `Not Met`.** Quedan **cuatro `Unverified`** (los presupuestos de latencia en el navegador, sin comprobación ejecutable aquí, aplazados a `performance-validation` por decisión de la persona en el Loop-back 1) y **un `Major` nuevo del review de U3** (F-15: el presupuesto de latencia no está medido sobre una raíz con varios intents).

## Inventario de tipos de prueba

| Tipo | Generado | Ejecutado | Resultado |
|---|---|---|---|
| Unitarias (TestBed + Karma + Jasmine) | Por unidad en Code Generation (26 `*.spec.ts`) | Sí | 227/227 verdes |
| BDD (Cucumber.js + Gherkin) | Por unidad en Code Generation (4 features) | Sí | 56 escenarios / 561 pasos verdes |
| Integración | No (estrategia `Minimal`: ninguna etapa genera ficheros de instrucciones adicionales) | — | — |
| Rendimiento / seguridad / E2E / accesibilidad | No (estrategia `Minimal`) | — | — |

Estrategia de pruebas activa: **Minimal**. El `Testing Contract` es idéntico en las cuatro unidades (metodología `custom`: escenarios BDD primero y prueba unitaria antes de cada componente).

## Matriz de verificación de objetivos

| Target ID | Origen | Esperado | Real | Evidencia | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-API-LATENCY | NFR4.2 (U1–U4) | < 200 ms | 5,3 / 15,8 (fría) / 1,8 (cálida) / 14,2 / 14,3 ms | test-results.md §4 | — | **Met** |
| T-COVERAGE-PROJECT | NFR1.1 | ≥ 80 % | 92,87 % (808/870) | test-results.md §3 | — | **Met** |
| T-COVERAGE-U1 | NFR1.1 (U1) | ≥ 80 % | 90,74 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-U2 | NFR1.1 (U2) | ≥ 80 % | 84,92 % / 92,77 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-U3 | NFR1.1 (U3) | ≥ 80 % | 96,97 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-U4 | NFR1.1 (U4) | ≥ 80 % | 96,08 % / 98,67 % | test-results.md §3 | — | **Met** |
| T-COVERAGE-IN-CI | NFR1.1 | CI ejecuta la cobertura antes de integrar | — | — | ci-pipeline | **N/A** |
| T-TYPES | NFR3.1 | `tsc --noEmit` sin errores | 0 errores | test-results.md §1 | — | **Met** |
| T-SUITE-GREEN | NFR3.1 + `scope_floor` | suite verde | 227/227 + 56 escenarios / 561 pasos | test-results.md §2 | — | **Met** |
| T-TESTVOL | `strategy_volume` | ≥ 1 camino feliz por componente | 26 specs para 26 componentes | test-results.md §2 | — | **Met** |
| T-SERVE | NFR4.2 (U1, U3) | `127.0.0.1:5600`, sin contenedores | confirmado en caliente | test-results.md §4 | — | **Met** |
| T-PAGINATION | NFR4.2 / NFR Design (U3) | historial ≤ 100 paginado | la paginación se aplica sobre **decisiones**: `total: 70` es el número real de decisiones del audit completo y la página trae las más recientes; `limit`/`offset` paginan con `total` invariante | test-results.md §4 | — | **Met** |
| T-PENDING-SCOPE | NFR4.3 (U3), Q1 = A | pendientes e historial de todo el workspace | la lista de pendientes no filtra por el intent activo (ámbito `workspace`) y el historial agrega el audit de todos los intents; cubierto por dos escenarios BDD con dos intents sintéticos | test-results.md §2 | — | **Met** |
| T-GATE-ROWS | AC3.2.1, C1 | el historial muestra decisiones de la persona | las reaperturas que escribió el motor (`Reopen: jump` / `Reopen: redo`) quedan fuera y `Reopen: change` (la petición de cambios de la persona) entra como rechazo; cubierto por los escenarios BDD de la cuarta reparación | test-results.md §2 | — | **Met** |
| T-RFC9457 | NFR4.4 (4 unidades) | `application/problem+json` | cumplido en la API nueva/reconciliada: 403 con `Content-Type: application/problem+json` comprobado en esta ejecución; el 500 forzado se comprobó en la ejecución anterior y su ruta no cambió | test-results.md §4 | — | **Met** |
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

1. **F-4 — Cuatro presupuestos de latencia en el navegador sin medición** (T-RENDER, T-SSE, T-DOC, T-TOAST). Ninguna suite asserta tiempos y el comando de verificación no los mide. Quedan aplazados a `performance-validation` (4.6) por decisión de la persona en el Loop-back 1; la alternativa —aserciones de reloj en las suites— convertiría la suite en un test de rendimiento y es frágil bajo carga.
2. **F-5 — Trazabilidad transversal con 10 IDs sin cubrir** (`cross-unit-traceability.md`): seis son obligaciones de CI (`ci-pipeline`) y cuatro son requisitos de proceso cuya evidencia está en el audit y en los planes.
3. **F-8 — El repositorio no tiene ESLint ni Prettier** pese a la regla afirmada del equipo, y el pipeline no ejecuta lint ni formato: ese gate solo puede montarse en `ci-pipeline`.
4. **F-9 — La pestaña «Aprobaciones» del shell sigue deshabilitada**: `app-shell.component.ts` es de U1 y ningún plan lo toca, así que la vista se alcanza por URL (`/app/approvals`).
5. **F-10 — Límites del historial** (menor del review): la detección de «pregunta de puerta» sigue siendo una heurística por texto de opciones indexada por etapa/unidad.
6. **F-15 — El presupuesto de latencia no está medido sobre el alcance elegido** (`Major` del review de U3 de este intento). La medición de esta ejecución usa una raíz AI-DLC de un solo intent (70 decisiones, 15,8 ms fría); el alcance del historial es todo el espacio de trabajo y sobre una raíz con veinte trabajos no hay medición en esta máquina.
7. **F-6, F-7, F-11, F-12, F-13 y F-14 — cerrados**: el alcance de las pendientes, las reaperturas del motor, la paginación sobre decisiones, el filtro de reaperturas por valor, las decisiones de plan y de resumen y el origen de cada fila (`intent` y `workspace`, 70 de 70) están resueltos y verificados.
8. **El backend no entra en la métrica de cobertura**: Karma solo instrumenta `src/` y el repositorio no tiene runner de pruebas para `server/`. No se bajó ningún umbral; ese código se cubre con los escenarios BDD sobre funciones puras y con la verificación en caliente.
9. **Dos cambios posteriores a la revisión de U4** (aceptados con la política de guardas `off`): `server/activity.d.ts` y `server/lib/http.d.ts` (declaraciones de tipos para que los pasos BDD importen los módulos CommonJS con tipos) y el tipo de `PROBLEMS` en `features/steps/activity.steps.ts`; y el 400 de `/api/file` volvió al cuerpo legado `{ error: string }` porque esa ruta es del visor clásico y su mensaje se degradaba a «HTTP 400».
10. **El manifiesto de U4 reclama `package.json`, `src/app/app.routes.ts` y `public/tailwind.css`**, ficheros compartidos con U3: los escribió el intento anterior de U4 y la regla de reutilización de artefactos obliga a conservar sus rutas. El motor mide el código cambiado desde la línea base de cada intento.
11. **Avisos de cambio de ficheros del motor**: «The activity toasts Unit's list of files changed after it was reviewed; carrying on.» y «I could not check Code Generation for files changed outside the units on this machine; carrying on.».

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
