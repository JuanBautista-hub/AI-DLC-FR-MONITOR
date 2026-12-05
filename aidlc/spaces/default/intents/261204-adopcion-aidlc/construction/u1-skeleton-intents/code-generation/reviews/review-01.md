**Reviewer:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** NOT-READY
**Date:** 2026-12-05T17:22:46Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/intents/models/intent-view.models.ts > interface IntentView | El tipo exportado como `IntentView` no coincide con el modelo C3 del contrato: le faltan `activeStage` y `stages` (viven en `IntentDetail`, un tipo que C3 no define) y no existen `ApprovalView`, `ActivityEventView` ni `DocumentView`. C3 declara a U1 como dueño del esquema compartido que consumen U2, U3 y U4, así que esas unidades no pueden importar la superficie que el contrato les promete. | Alinear `intent-view.models.ts` con C3 (campos `activeStage` y `stages` en el tipo compartido y los modelos restantes) o revisar C3 con U2/U3/U4 antes de que construyan sobre él. | New |
| R-02 | Major | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u1-skeleton-intents/code-generation/traceability.json > coverage AC1.1.4 | AC1.1.4 se marca `OK` contra `intent-list.component.ts`, pero el estado `partial` y la marca "No disponible" solo aparecen si el resumen trae `unreadable: true` o le falta `dirName`. `GET /api/overview` (`server/aidlc.js`, `listIntents`) nunca emite `unreadable`, y un `aidlc-state.md` ilegible sigue devolviendo un resumen con `dirName`; la sonda real del endpoint devolvió solo `dirName, slug, scope, status, active, title, current, progress`. El BDD y las unitarias pasan porque inyectan el campo a mano. | Obtener una señal real de ilegibilidad (exponer `unreadable` desde la API o derivarlo de datos que la API entregue) o declarar AC1.1.4 como no construida y entregar el hueco al dueño del contrato C1; no dejarla en `OK`. | New |
| R-03 | Major | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u1-skeleton-intents/code-generation/traceability.json > coverage AC1.1.1 | AC1.1.1 se marca `OK` contra el adaptador, pero éste copia `current` tal cual. `GET /api/overview` aplica `deriveLive` solo al intent activo (`server/aidlc.js`, `listIntents`: bloque `if (isActive)`); para los demás intents la lista muestra el estado declarado sin reconciliar con el audit. La promesa "cada intent con su estado real" no se cumple cuando el workspace tiene más de un intent. | Completar la reconciliación para todos los intents en la fuente que consume la lista, o registrar el hueco con su dueño y ajustar la trazabilidad en lugar de marcar la AC como cubierta. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u1-skeleton-intents/code-generation/traceability.json > coverage NFR4.4 | NFR4.4 se marca `OK` contra `viewer-data.service.ts`, pero las respuestas de error de los endpoints reutilizados siguen siendo `{ error: string }` (por ejemplo, `GET /api/intent` devuelve 404 `{ error: 'intent no encontrado' }` en `server/routes.js`), no `application/problem+json`. El cliente tolera y normaliza ambos formatos, pero el requisito habla de las respuestas de la API. | Registrar que los endpoints reutilizados conservan el formato legado y que el cliente lo normaliza, o alinear los errores del backend con RFC 9457; no presentar NFR4.4 como cumplida solo por el cliente. | New |
| R-05 | Minor | features/intents.feature > Escenario: Un evento SSE de cambio refresca la vista | El escenario no conecta ninguna vista: se limita a comprobar la función `eventTriggersRefresh` sobre un evento de prueba. El refresco real de lista y detalle sí está cubierto en `viewer-state.service.spec.ts`, pero el escenario BDD no lo demuestra. | Convertir el escenario en una prueba del servicio de estado, o documentar en el plan/test instructions que AC1.1.2 se verifica en la unitaria, para que el BDD no dé una cobertura aparente. | New |
| R-06 | Minor | package.json > scripts.test | `npm test` queda permanentemente filtrado a `src/app/intents/**`; cuando U2–U4 añadan sus specs, el comando de test por defecto del proyecto las omitirá en silencio. El comando acotado a esta unidad ya está en `unit-test-instructions.md`. | Devolver `npm test` a la suite completa y añadir un script separado para las pruebas de U1 (por ejemplo `test:unit:intents`). | New |
| R-07 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u1-skeleton-intents/code-generation/code-summary.md > Desviaciones y notas | El resumen deja ESLint/Prettier sin configurar y lo pasa a deuda de `ci-pipeline`/calidad, mientras las reglas del proyecto exigen validar y formatear con ESLint + Prettier antes de integrar. No hay configuración ni script de lint en el repositorio. | Cerrar la configuración de ESLint/Prettier y su ejecución antes de integrar el cambio a `main`, o registrar concretamente qué etapa lo hará y qué gate lo exige. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx cucumber-js features/intents.feature` | PASS: 7 escenarios (7 passed), 49 pasos (49 passed) | Confirma los escenarios BDD de US1.1/US1.2 de la unidad; el escenario SSE solo ejerce la función pura de refresco (ver Minor). |
| `npx ng test --watch=false --include='src/app/intents/**/*.spec.ts'` | PASS: 65 tests (TOTAL: 65 SUCCESS) | Confirma las unitarias de la unidad; el piso de 80 % no se juzga en esta ejecución, lo mide Build and Test sobre la suite completa. |
| Sonda local de `GET /api/overview` y `GET /api/intent?name=261204-adopcion-aidlc` | 200; la lista devuelve `dirName, slug, scope, status, active, title, current, progress` sin `unreadable`, y el detalle devuelve `live` solo para el intent activo | Confirma los hallazgos de AC1.1.4 y AC1.1.1: los datos que necesitan esas AC no salen de la API real que consume la unidad. |

### Summary

La implementación está construida y probada —BDD 7/49 y 65 unitarias en verde— y `source-manifest.json` cubre los archivos de aplicación cambiados. El problema es de contrato y trazabilidad: C3 no coincide con los modelos exportados y AC1.1.1 y AC1.1.4 se declaran `OK` aunque la API real no puede producir esos datos; conviene corregirlo antes de que U2–U4 construyan sobre ello.
