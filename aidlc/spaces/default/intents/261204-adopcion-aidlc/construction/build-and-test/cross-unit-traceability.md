# Cross-Unit Traceability — Observabilidad del visor (Angular)

Verificación final de cobertura transversal de todo el cambio (U1 + U2 + U3 + U4).

Fuente: `aidlc engine sensor-traceability --stage build-and-test` → **`pass: false`**.

## Veredicto

**FAIL.** 24 de los 34 elementos trazados están cubiertos por código construido; 10 quedan sin cubrir. Ningún AC (criterio de aceptación) queda sin cubrir: los 24 AC de US1.1–US5.1 están construidos y traced a un fichero real.

## Cobertura por elemento

| ID | Cubierto | Unidad / fichero que lo construye |
|---|---|---|
| FR1.1 | Sí | Requisito de proceso (GitHub Flow), no una vista del visor |
| FR1.2 | Sí | Requisito de proceso (etapas y gates), no una vista del visor |
| FR1.3 | Sí | Requisito de proceso (artefactos y auditoría), no una vista del visor |
| FR2.1 | Sí | U1 (AC1.1.1–AC1.1.5), U2 (AC2.1.1–AC2.1.3), U3 (AC3.1.1–AC3.1.4) |
| **FR2.2** | **No** | Requisito de proceso: documentar el análisis de impacto / blast radius y el estado base de pruebas **antes** de tocar código. No es un artefacto de código: la evidencia vive en `aidlc/spaces/default/codekb/aidlc-viewer/developer-scan.md` y en el plan de Code Generation de cada unidad |
| **FR2.3** | **No** | Requisito de proceso: entregar el cambio con sus pruebas y los artefactos de cada etapa aprobados. Las pruebas existen y las etapas están aprobadas; el sensor no lo puede asociar a un fichero |
| **FR3.1** | **No** | Obligación de CI (ESLint, Prettier y pruebas en cada PR). Owned by `ci-pipeline` |
| **FR3.2** | **No** | Obligación de CI (piso de 80 % verificado en CI). Owned by `ci-pipeline` |
| **FR3.3** | **No** | Obligación de CI (cambios pequeños con lint/formato y pruebas mínimas). Owned by `ci-pipeline` |
| **FR3.4** | **No** | Obligación de CI (el CI bloquea la integración si falla un gate). Owned by `ci-pipeline` |
| **FR4.1** | **No** | Requisito de proceso: escenarios BDD antes de implementar. Los 48 escenarios existen (`features/*.feature`); el sensor no los asocia a un ID de trazabilidad |
| **FR4.2** | **No** | Requisito de proceso: prueba unitaria antes del código (TDD). Cada Red quedó registrado antes de su Green en el plan de cada unidad; no es un artefacto de código |
| FR5.1 | Sí | U1, U2, U3 (AC1.1.1–AC3.2.2) |
| FR5.2 | Sí | Capacidad ya existente del visor (terminal y MCP), sin delta en este cambio |
| FR6.1 | Sí | Métrica de proceso (lead time), no es una vista del visor |
| NFR1 | No | Obligación de CI (cobertura verificada en CI). La medición local sí está hecha: 92,87 % de líneas del código nuevo. Owned by `ci-pipeline` |
| NFR2 | Sí | Métrica de proceso (lead time), no aplica a una unidad `ui` (las 4 unidades lo marcan `N/A`) |
| NFR3 | No | Obligación de CI (suite verde + lint/formato antes de integrar). La suite verde está comprobada aquí; el lint/formato es de `ci-pipeline` |
| NFR4 | Sí | U1, U2, U3, U4 (NFR4.2, NFR4.3, NFR4.4) |
| NFR5 | Sí | U2, U4 (NFR5.1, NFR5.2) |
| AC1.1.1–AC1.2.1 | Sí | U1: `src/app/intents/models/intent-view.models.ts`, `src/app/intents/services/viewer-state.service.ts`, `src/app/intents/intent-list/intent-list.component.ts`, `src/app/intents/intent-detail/intent-detail.component.ts`, `src/app/intents/intents-view/intents-view.component.ts` |
| AC2.1.1–AC2.2.3 | Sí | U2: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts`, `src/app/pipeline/pipeline-view/pipeline-view.component.ts`, `src/app/pipeline/models/pipeline-view.models.ts`, `src/app/pipeline/stage-artifacts/stage-artifacts.component.ts`, `src/app/document/document-viewer/document-viewer.component.ts` |
| AC3.1.1–AC3.2.2 | Sí | U3: `src/app/approvals/approvals-panel/approvals-panel.component.ts`, `src/app/approvals/services/approvals-state.service.ts`, `src/app/approvals/approval-history/approval-history.component.ts`, `server/approval-history.js` |
| AC4.1.1–AC4.1.3 | Sí | U4: `src/app/activity/activity-feed/activity-feed.component.ts`, `src/app/activity/activity-view/activity-view.component.ts`, `server/activity.js`, `server/routes.js` |
| AC5.1.1–AC5.1.2 | Sí | U4: `src/app/shared/toast/toast.service.ts`, `src/app/shared/toast/toast.models.ts` |

## Elementos sin cubrir — clasificación

| Grupo | IDs | Dueño | Estado |
|---|---|---|---|
| Obligaciones de CI | FR3.1, FR3.2, FR3.3, FR3.4, NFR1, NFR3 | `ci-pipeline` (4.3 del plan, más adelante) | Pendiente de esa etapa |
| Requisitos de proceso / práctica | FR2.2, FR2.3, FR4.1, FR4.2 | — | Evidencia en el audit y en los planes de cada unidad; no son artefactos de código |
| Requisitos funcionales construidos y verificados en caliente | — | — | Ninguno: los tres `Not Met` de la primera ejecución (F-1, F-2, F-3) están resueltos tras el Loop-back 1, y los dos de la segunda (F-6, F-7) tras el Loop-back 3 |

## Hallazgos de Build and Test

1. **Los tres `Not Met` de la primera ejecución están resueltos** (Loop-back 1): AC4.1.1–AC4.1.3 ya se construyen también en `server/activity.js` y `server/routes.js` (el feed del audit existe: `GET /api/activity` → 200), y AC3.2.1 se construye en `server/approval-history.js` (historial durable desde el audit) además del componente de Angular. Ningún AC queda sin cubrir.
2. **FR2.2, FR2.3, FR4.1 y FR4.2** son requisitos de proceso: la evidencia está en el audit (`.aidlc-engine` y los shards de `audit/`) y en los planes de cada unidad, que registran el Red antes de cada Green. No son artefactos de código y el sensor no puede asociarlos a un fichero.
3. **FR3.1–FR3.4, NFR1 y NFR3** son obligaciones de CI: las montará la etapa `ci-pipeline`, que está más adelante en el plan. El repositorio no tiene todavía ESLint ni Prettier configurados (F-8).
4. **Los dos puntos de alcance del historial de U3 quedaron resueltos en el Loop-back 3** (F-6 y F-7): la lista de pendientes ya abarca el workspace y las reaperturas que escribió el motor ya no aparecen como rechazos, con dos escenarios BDD nuevos por cada uno. Ningún AC queda sin cubrir tras esas reparaciones.
5. **La pestaña «Aprobaciones» del shell sigue deshabilitada** (`app-shell.component.ts` es de U1 y ningún plan lo toca): la vista se alcanza por URL (`/app/approvals`).
6. **Cuatro hallazgos `Major` del review de U3 quedan abiertos** (Loop-back 3) y no pueden repararse dentro de este intento porque el límite de 3 loop-backs está agotado: **F-11** (el tope del historial recorta por entradas de audit, no por decisiones → T-PAGINATION en `Not Met`), **F-12** (la exclusión de reaperturas descarta también la petición de cambios de la persona), **F-13** (el historial no incluye `PLAN_APPROVAL_RECORDED` ni `SUMMARY_CONFIRMATION_RECORDED`: 15 decisiones de la persona no se ven) y **F-14** (el contrato C3 `ApprovalView` no distingue el workspace o el intent de una fila, lo que la respuesta afirmada a Q1 = A de los NFR de U3 presupone).
