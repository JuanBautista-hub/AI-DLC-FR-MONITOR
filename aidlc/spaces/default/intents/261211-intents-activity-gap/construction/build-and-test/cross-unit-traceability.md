# Cross-Unit Traceability — intents-activity-gap

Fuente: `aidlc engine sensor-traceability --stage build-and-test` (`"pass": true`, `uncovered: []`).

## Veredicto

**PASS** — ningún requisito queda sin cubrir.

## Cobertura por ID

| ID | Cubierto | Construido en |
|---|---|---|
| FR1.1 | Sí | code-generation: `src/app/intents/intent-list/intent-list.component.ts` |
| FR1.2 | Sí | code-generation: `src/app/intents/intents-view/intents-view.component.ts` |
| FR1.3 | Sí | code-generation: `src/app/intents/services/viewer-state.service.ts` |
| FR1.4 | Sí | code-generation: `src/app/pipeline/pipeline-view/pipeline-view.component.ts` |
| FR2.1 | Sí | code-generation: `src/app/app-shell/app-shell.component.ts` |
| FR2.2 | Sí | code-generation: `src/app/app-shell/app-shell.component.ts` |
| FR2.3 | Sí | code-generation: `src/app/approvals/approvals-panel/approvals-panel.component.ts` |
| FR3 | Sí | code-generation: `server/routes.js` |
| FR4.1 | Sí | code-generation: `src/app/intents/services/viewer-state.service.ts` |
| FR4.2 | Sí | code-generation: `src/app/activity/activity-view/activity-view.component.ts` |
| FR4.3 | Sí | code-generation: `src/app/activity/models/activity-view.models.ts` |
| FR5.1 | Sí | code-generation: `src/app/document/document-viewer/document-viewer.component.ts` |
| FR5.2 | Sí | code-generation: `src/app/document/document-viewer/document-viewer.component.ts` |
| FR5.3 | Sí | code-generation: `src/app/document/document-viewer/document-viewer.component.ts` |
| FR5.4 | Sí | code-generation: `src/app/intents/services/viewer-data.service.ts` |
| FR5.5 | Sí | code-generation: `src/app/intents/services/viewer-data.service.ts` |

## Elementos no cubiertos

Ninguno. No hay identificadores entregados a otra unidad (`handed_off` vacío).

## Dónde se verificaron

Las comprobaciones de comportamiento de interfaz corrieron en un motor de navegador real (Chrome Headless dirigido por Karma); las de servidor, en Node.
