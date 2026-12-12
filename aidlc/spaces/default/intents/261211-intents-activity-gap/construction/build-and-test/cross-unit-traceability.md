# Trazabilidad integral — intents-activity-gap

**Resultado:** PASS. `aidlc engine sensor-traceability --stage build-and-test` devolvió `pass: true`, sin requisitos o criterios sin cubrir. No hay Unit DAG para esta intención; cada criterio fue implementado por Code Generation en el workspace.

| ID | Estado | Etapa / objetivo implementado | Archivo objetivo |
|---|---|---|---|
| FR1.1 | Cubierto | Code Generation | `src/app/intents/intent-list/intent-list.component.ts` |
| FR1.2 | Cubierto | Code Generation | `src/app/intents/intents-view/intents-view.component.ts` |
| FR1.3 | Cubierto | Code Generation | `src/app/intents/services/viewer-state.service.ts` |
| FR1.4 | Cubierto | Code Generation | `src/app/pipeline/pipeline-view/pipeline-view.component.ts` |
| FR2.1 | Cubierto | Code Generation | `src/app/app-shell/app-shell.component.ts` |
| FR2.2 | Cubierto | Code Generation | `src/app/app-shell/app-shell.component.ts` |
| FR2.3 | Cubierto | Code Generation | `src/app/approvals/approvals-panel/approvals-panel.component.ts` |
| FR3 | Cubierto | Code Generation | `server/routes.js` |
| FR4.1 | Cubierto | Code Generation | `src/app/intents/services/viewer-state.service.ts` |
| FR4.2 | Cubierto | Code Generation | `src/app/activity/activity-view/activity-view.component.ts` |
| FR4.3 | Cubierto | Code Generation | `src/app/activity/models/activity-view.models.ts` |
| FR5.1 | Cubierto | Code Generation | `src/app/document/document-viewer/document-viewer.component.ts` |
| FR5.2 | Cubierto | Code Generation | `src/app/document/document-viewer/document-viewer.component.ts` |
| FR5.3 | Cubierto | Code Generation | `src/app/document/document-viewer/document-viewer.component.ts` |
| FR5.4 | Cubierto | Code Generation | `src/app/intents/services/viewer-data.service.ts` |
| FR5.5 | Cubierto | Code Generation | `src/app/intents/services/viewer-data.service.ts` |

**Sin cobertura:** ninguno. **Elementos entregados a otra unidad:** ninguno.
