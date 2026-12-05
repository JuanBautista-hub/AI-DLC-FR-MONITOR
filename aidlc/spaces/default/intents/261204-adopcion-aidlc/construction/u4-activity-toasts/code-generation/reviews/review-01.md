**Reviewer:** aidlc-architecture-reviewer-agent
### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-05T18:55:37Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/activity/activity-view/activity-view.component.ts > handleEvent | Los toasts solo se muestran mientras la vista de actividad está montada: `ActivityViewComponent.handleEvent` es el único sitio que llama a `ToastService.show`. El diseño funcional de la unidad (`functional-design/frontend-components.md`) sitúa `ToastComponent` en un overlay de `AppShell`, así que una aprobación pendiente o un evento notable ocurrido en Intents o en Pipeline no genera toast; US5.1 queda cubierta solo dentro de `/activity`. | Mover el disparo de toasts (y el host del overlay) al shell o a un servicio raíz suscrito a SSE, para que un evento notable produzca toast en cualquier ruta; si el alcance deliberado es solo la vista de actividad, dejarlo escrito y ajustar la historia y su criterio. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u4-activity-toasts/code-generation/code-summary.md > Decisiones y notas > Pestaña del shell | La pestaña Actividad sigue deshabilitada en `AppShellComponent`, así que el feed solo se alcanza escribiendo `/activity`; el resumen lo deja como pendiente para otra unidad. US4.1 ("cuando abro el feed") no tiene entrada de navegación en la aplicación. | Habilitar la pestaña `activity` en el shell (cambio de una línea) o dejar registrado explícitamente quién la habilita y por qué el feed es aceptable sin navegación. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u4-activity-toasts/code-generation/traceability.json > coverage | Faltan NFR1.1 (piso de cobertura) y NFR3.1 (ESLint + Prettier y suite verde), que `nfr-requirements/tech-stack-decisions.md` asigna a esta unidad; la tabla declara AC4.1.x, AC5.1.x, NFR4.2–NFR4.4 y NFR5.1/NFR5.2, pero no esas dos filas. | Añadir NFR1.1 y NFR3.1 con estado `N/A` y su razón (Build and Test / CI) o `OK` con el archivo de configuración que los materializa. | New |
| R-04 | Minor | src/app/activity/models/activity-view.models.ts > interface ActivityEventView | El modelo compartido `ActivityEventView` que el contrato C3 asigna a U1 se vuelve a declarar en esta unidad; `src/app/intents/models/intent-view.models.ts` no lo expone. Dos definiciones del mismo view model pueden divergir cuando U1 o U2/U3 lo necesiten. | Consolidar el modelo en el esquema compartido de U1 (C3) e importarlo desde actividad, o actualizar C3 y dejar constancia de que U4 es su dueño. | New |
| R-05 | Minor | features/steps/activity.steps.ts > Then('el feed se actualiza sin recargar la página') | Ese paso comprueba que `state.pageReload` sigue siendo `undefined`, pero ningún paso lo asigna nunca, así que no puede fallar; el escenario de AC4.1.2 no demuestra por sí mismo la actualización por SSE (la cubre la prueba de componente). | Sustituir el paso por una aserción del camino real (por ejemplo, una suscripción SSE simulada en el componente) o retirarlo para no dar una cobertura falsa. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u4-activity-toasts/code-generation/code-generation-plan.md > Step 4 y Assumptions | El plan (Step 4 y Supuestos) dice que la vista se integra con `ViewerDataService`/`ViewerStateService` de U1, pero ningún componente de la unidad usa `ViewerStateService`; el resumen no lo recoge como desviación. | Corregir el plan y el resumen para indicar que solo se usa `ViewerDataService` (vía `ActivityDataService`), o integrar `ViewerStateService` si el feed debía compartir el estado global. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx cucumber-js features/activity.feature` | PASS — 7 escenarios, 58 pasos | Confirma los escenarios BDD de US4.1/US5.1 en verde; coincide con lo reportado en `code-summary.md`. |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | PASS — 48 pruebas, 0 fallos | Confirma las pruebas unitarias de la unidad; coincide con las 48 pruebas reportadas. |

No ejecuté la medición con `--code-coverage` en esta revisión: el piso del 80 % lo verifica Build and Test sobre la suite completa (así lo indica `unit-test-instructions.md`) y `code-summary.md` reporta 96,9 % del código nuevo de U4.

### Summary

La unidad construye y pasa lo que declara (7 escenarios BDD y 48 pruebas unitarias), y los cinco criterios de aceptación de US4.1/US5.1 están declarados con destinos existentes. El riesgo principal es de alcance: los toasts solo se disparan desde la vista de actividad y la pestaña sigue deshabilitada, de modo que US4.1/US5.1 se ven únicamente entrando por URL a `/activity`.
