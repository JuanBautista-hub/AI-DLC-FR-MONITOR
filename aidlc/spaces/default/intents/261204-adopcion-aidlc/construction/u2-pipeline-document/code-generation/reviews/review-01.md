**Reviewer:** aidlc-architecture-reviewer-agent
### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-05T18:13:35Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | .github/workflows/ci.yml > jobs.quality.steps | El pipeline de CI que entrega la unidad ejecuta BDD, unitarias, cobertura y build, pero no ejecuta ESLint ni Prettier (no hay dependencias ni configuración de ninguna de las dos en `package.json` ni en la raíz del proyecto), y el paso de cobertura no impone el piso del 80 % de líneas (`angular.json` no define ningún umbral de `codeCoverage`). Así, el lint/formato y el piso de cobertura que el proyecto exige antes de integrar no pueden bloquear la integración. | Añadir ESLint y Prettier (dependencias, configuración y pasos en `ci.yml`) y configurar un umbral de línea del 80 % que haga fallar el paso de cobertura por debajo del piso; si esa configuración la entregará otra etapa, registrarlo explícitamente en el plan y el resumen. | New |
| R-02 | Minor | src/app/document/document-viewer/document-viewer.component.ts > load() / señal status | El estado `partial` del documento se pinta en la plantilla pero `load()` nunca lo asigna: `documentViewStatus()` solo devuelve `empty` o `success` y no hay prueba que lo cubra. La functional-spec describe cinco estados de documento y el resumen afirma que se muestra la marca de parcial, pero ese camino no se alcanza. | Definir cuándo un documento es parcial (por ejemplo, contenido truncado o carga incompleta) y asignar el estado con su prueba, o documentar que no aplica y corregir la afirmación del resumen. | New |
| R-03 | Minor | features/pipeline.feature > Escenario: Un evento SSE refresca el timeline | El escenario solo llama a `eventTriggersRefresh` y reconstruye el detalle a mano; no ejercita `PipelineViewComponent`. En `pipeline-view.component.spec.ts` nunca se modifica la señal `selected()` después del montaje, así que la recarga de timeline y artefactos por SSE (AC2.1.2) no está verificada y podría romperse sin que falle ninguna prueba. | Añadir una prueba que actualice `ViewerStateService.selected()` después del montaje (simulando un evento `sync`) y compruebe que el timeline y los artefactos de la etapa se recargan. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/code-generation/traceability.json > reverse | `reverse` incluye una fila con estado `OK`, id no estable `DocumentViewerComponent (C4)` y un target en prosa; `reverse` debe listar solo lo producido que no traza a nada upstream, y C4 sí es upstream (además el componente ya está cubierto por AC2.2.3 y NFR5.1). | Eliminar la fila o convertir el vínculo con C4 en una fila de `coverage` con un id estable y un target de archivo existente. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| npx cucumber-js features/pipeline.feature | PASS: 7 escenarios, 55 pasos | Confirma el resultado reportado en `code-summary.md` para el BDD de la unidad. |
| npx ng test --watch=false --include='src/app/pipeline/**/*.spec.ts' --include='src/app/document/**/*.spec.ts' | PASS: 50 tests (ChromeHeadless) | Confirma el resultado reportado; es el comando exacto de `unit-test-instructions.md`. |
| Suite completa con cobertura (no re-ejecutada) | No ejecutada en esta revisión | El piso de 80 % lo mide Build and Test sobre la suite completa del proyecto ensamblado; el resumen reporta 121 tests y 90 % de líneas, pero no se re-ejecutó aquí. |

### Summary

La implementación de US2.1/US2.2 respeta el contrato C4 (`path`/`kind`/`closed` con sus estados), escapa el Markdown, usa `sandbox` para HTML y confina las rutas; BDD (7/7) y unitarias (50/50) pasan. El hallazgo principal es que el CI entregado no aplica los gates de ESLint/Prettier ni un umbral de cobertura del 80 %, y quedan huecos menores en el estado parcial del documento, la verificación SSE y una fila de trazabilidad.
