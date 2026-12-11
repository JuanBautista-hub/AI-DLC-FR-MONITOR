## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** [not provided in dispatch brief]
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | `src/app/intents/services/viewer-data.service.ts` > `getStageFiles`/`getDocument`; `aidlc/spaces/default/intents/261204-adopcion-aidlc/inception/contract-design/contract-summary.md` > C1 paths | La implementación llama `/api/stage` y `/api/file`, pero el contrato compartido define `/api/pipeline/{id}` y `/api/document?path=...`. Los comandos BDD y unitarios pasan porque mockean/adaptan datos en memoria; no prueban que la UI pueda atravesar el límite HTTP real. Con el contrato entregado, el pipeline y el documento fallan en ejecución. | Alinear el ACL con los endpoints y parámetros de C1, o actualizar formalmente el contrato y verificar el backend proveedor; añadir una prueba de integración que ejecute las llamadas HTTP reales y cubra las respuestas RFC 9457. | New |
| R-02 | Major | `src/app/intents/models/intent-view.models.ts` > `DocumentKind`; `src/app/document/document-viewer/document-viewer.component.ts` > input `kind` | U2 introduce el valor `text`, pero C1/C3/C4 solo permiten `markdown`, `json`, `image`, `html` y `table`. Los documentos con extensión no reconocida producen un modelo fuera del esquema compartido, dejando a U3 sin un contrato implementable para ese caso. | Mantener el modelo y el input dentro del enum contractual, o ampliar C1/C3/C4 de forma aditiva y documentar cómo consumidores como U3 deben manejar `text`; añadir pruebas de compatibilidad del contrato. | New |
| R-03 | Major | `features/steps/pipeline.steps.ts` > steps de SSE y apertura de documento; `features/pipeline.feature` > escenarios AC2.1.2 y AC2.2.3 | Los escenarios declarados como BDD no ejercitan Angular, routing, `ViewerDataService`, `EventSource` ni el servidor: reconstruyen `IntentDetail` y llaman funciones puras directamente. Por tanto, el escenario “SSE refresca sin recargar” solo comprueba `eventTriggersRefresh`, y el de apertura solo comprueba `renderMarkdown`; no evidencia el flujo funcional descrito en `functional-spec.md` (selección → HTTP → estado → componente). | Conservar los escenarios puros como pruebas unitarias si se desea, pero agregar escenarios de integración/E2E que monten la ruta y el contenedor, mockeen o levanten los endpoints HTTP/SSE reales y verifiquen actualización de pantalla, apertura y errores. | New |
| R-04 | Minor | `npm run build:app` result; `aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/code-generation/code-summary.md` > Pruebas | El build termina correctamente pero emite advertencias de hojas de estilo no localizadas para `C:vendorfontawesomecssall.min.css` y `C:tailwind.css`. La ejecución solicitada de `npm run build:css` no elimina esas advertencias del build de aplicación. | Corregir las referencias de estilos o documentar explícitamente una resolución de runtime verificable y hacer que el build no produzca referencias ausentes. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx cucumber-js features/pipeline.feature` | PASS: 7 escenarios, 69 pasos | Confirma los adaptadores y funciones puras de los escenarios, pero no valida la integración Angular/HTTP/SSE. |
| `npx ng test --watch=false --include='src/app/pipeline/**/*.spec.ts' --include='src/app/document/**/*.spec.ts'` | PASS: 51 tests | Las pruebas unitarias de U2 pasan; no cubren por sí solas la discrepancia de endpoints del contrato. |
| `npm test` | PASS: 230 tests | La suite completa pasa; no demuestra que los endpoints usados por U2 coincidan con C1. |
| `npm run build:app` | OK, con 2 warnings de hojas de estilo no localizadas | El bundle se genera, pero quedan referencias de estilos sin resolver. |
| `npm run build:css` | PASS: Tailwind v4.3.5, terminado en 402 ms | La compilación de Tailwind pasa y no corrige las advertencias de estilos del build Angular. |

### Summary

Las pruebas locales son verdes, pero el límite principal con el backend no coincide con C1 y no existe una prueba que descubra esa ruptura. Además, el contrato de tipos y los escenarios BDD dejan sin demostrar casos de integración necesarios para aprobar el flujo completo.
