# Cross-Unit Traceability — Observabilidad del visor (Angular)

Verificación final de cobertura transversal de todo el cambio (U1 + U2 + U3 + U4), re-ejecutada en la quinta ejecución de Build and Test (2026-12-10).

Fuente: `aidlc engine sensor-traceability --stage build-and-test` → **`pass: false`**.

## Veredicto

**FAIL.** 24 de los 34 elementos trazados están cubiertos por código construido; 10 quedan sin cubrir. Ningún AC (criterio de aceptación) queda sin cubrir: los 24 AC de US1.1–US5.1 están construidos y trazados a un fichero real.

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
| **FR4.1** | **No** | Requisito de proceso: escenarios BDD antes de implementar. Los 56 escenarios existen (`features/*.feature`); el sensor no los asocia a un ID de trazabilidad |
| **FR4.2** | **No** | Requisito de proceso: prueba unitaria antes del código (TDD). Cada Red quedó registrado antes de su Green en el plan de cada unidad; no es un artefacto de código |
| FR5.1 | Sí | U1, U2, U3 (AC1.1.1–AC3.2.2) |
| FR5.2 | Sí | Capacidad ya existente del visor (terminal y MCP), sin delta en este cambio |
| FR6.1 | Sí | Métrica de proceso (lead time), no es una vista del visor |
| NFR1 | No | Obligación de CI (cobertura verificada en CI). La medición local sí está hecha: 92,87 % de líneas del código nuevo (808/870). Owned by `ci-pipeline` |
| NFR2 | Sí | Métrica de proceso (lead time), no aplica a una unidad `ui` (las 4 unidades lo marcan `N/A`) |
| NFR3 | No | Obligación de CI (suite verde + lint/formato antes de integrar). La suite verde está comprobada aquí (227/227 unitarias + 56 escenarios / 561 pasos); el lint/formato es de `ci-pipeline` |
| NFR4 | Sí | U1, U2, U3, U4 (NFR4.2, NFR4.3, NFR4.4) |
| NFR5 | Sí | U2, U4 (NFR5.1, NFR5.2) |
| AC1.1.1–AC1.2.3 | Sí | U1: `src/app/intents/models/intent-view.models.ts`, `src/app/intents/services/viewer-state.service.ts`, `src/app/intents/intent-list/intent-list.component.ts`, `src/app/intents/intent-detail/intent-detail.component.ts` |
| AC2.1.1–AC2.2.3 | Sí | U2: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts`, `src/app/pipeline/pipeline-view/pipeline-view.component.ts`, `src/app/pipeline/models/pipeline-view.models.ts`, `src/app/pipeline/stage-artifacts/stage-artifacts.component.ts`, `src/app/document/document-viewer/document-viewer.component.ts` |
| AC3.1.1–AC3.2.2 | Sí | U3: `src/app/approvals/approvals-panel/approvals-panel.component.ts`, `server/approvals.js`, `src/app/approvals/services/approvals-state.service.ts`, `server/approval-history.js`, `src/app/approvals/approval-history/approval-history.component.ts`, `src/app/approvals/models/approval-view.models.ts` |
| AC4.1.1–AC4.1.3 | Sí | U4: `src/app/activity/activity-feed/activity-feed.component.ts`, `src/app/activity/activity-view/activity-view.component.ts`, `server/activity.js`, `server/routes.js` |
| AC5.1.1–AC5.1.2 | Sí | U4: `src/app/shared/toast/toast.service.ts`, `src/app/shared/toast/toast.models.ts` |

## Elementos sin cubrir — clasificación

| Grupo | IDs | Dueño | Estado |
|---|---|---|---|
| Obligaciones de CI | FR3.1, FR3.2, FR3.3, FR3.4, NFR1, NFR3 | `ci-pipeline` (3.7 del plan, más adelante) | Pendiente de esa etapa |
| Requisitos de proceso / práctica | FR2.2, FR2.3, FR4.1, FR4.2 | — | Evidencia en el audit y en los planes de cada unidad; no son artefactos de código |
| Requisitos funcionales construidos y verificados en caliente | — | — | Ninguno: los `Not Met` de las ejecuciones anteriores (F-1, F-2, F-3, F-6, F-7, F-11) están resueltos |

## Hallazgos de Build and Test

1. **Ningún AC queda sin cubrir.** Los 24 criterios de aceptación de US1.1–US5.1 están construidos y trazados a ficheros reales, y `GET /api/activity` y `GET /api/approvals/history` responden 200 con el contrato esperado en la verificación en caliente de esta ejecución.
2. **FR2.2, FR2.3, FR4.1 y FR4.2** son requisitos de proceso: la evidencia está en el audit (`.aidlc-engine` y los shards de `audit/`) y en los planes de cada unidad, que registran el Red antes de cada Green. No son artefactos de código y el sensor no puede asociarlos a un fichero.
3. **FR3.1–FR3.4, NFR1 y NFR3** son obligaciones de CI: las montará la etapa `ci-pipeline`, que está más adelante en el plan. El repositorio no tiene todavía ESLint ni Prettier configurados (F-8).
4. **Los cuatro `Major` del review de U3 de la ejecución anterior están resueltos** (F-11, F-12, F-13, F-14): la paginación se aplica sobre decisiones (`total: 70` real), el filtro de reaperturas decide por el valor de `Reopen`, las decisiones de plan y de resumen entran en el historial y cada fila declara su `intent` y su `workspace` (70 de 70). T-PAGINATION pasa a `Met`.
5. **Una fila `OK` de AC3.2.1 apunta a `contract-summary.md`** (`inception/contract-design/contract-summary.md`), que no es un fichero de implementación ni de prueba. El review de U3 de este intento lo señaló como hallazgo menor; el resto de filas de AC3.2.1 sí apuntan a `server/approval-history.js`, al componente de historial y al modelo.
6. **La pestaña «Aprobaciones» del shell sigue deshabilitada** (`app-shell.component.ts` es de U1 y ningún plan lo toca): la vista se alcanza por URL (`/app/approvals`).
7. **Un `Major` nuevo del review de U3 de este intento** (F-15): el presupuesto de latencia de la API se da por cumplido con una medición sobre una raíz AI-DLC de un solo intent, mientras el alcance elegido para el historial es todo el espacio de trabajo.
