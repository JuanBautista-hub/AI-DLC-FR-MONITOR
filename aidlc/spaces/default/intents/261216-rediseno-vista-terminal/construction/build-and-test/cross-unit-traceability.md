# Trazabilidad final

`aidlc engine sensor-traceability --stage build-and-test`: **pasa**. Sin elementos sin cubrir.

| ID | Cubierto | Evidencia / destino |
|---|---|---|
| FR1 | Sí | `src/app/terminal/terminal-view/acceptance/activity-history.spec.ts` |
| FR2 | Sí | `src/app/terminal/terminal-view/terminal-agents.component.spec.ts` |
| FR3 | Sí | `src/app/terminal/terminal-view/acceptance/path-terminal-controls.spec.ts` |
| FR4 | Sí | `src/app/terminal/terminal-view/terminal-view.component.spec.ts` |
| FR5 | Sí | `src/app/terminal/terminal-view/acceptance/markdown-layout.spec.ts` |
| FR6 | Sí | `src/app/terminal/terminal-view/acceptance/draft-reload-project-change.spec.ts` |
| FR7 | Sí | `src/app/terminal/terminal-view/acceptance/viewer-actions-formats.spec.ts` |
| FR8 | Sí | `src/app/terminal/terminal-view/acceptance/viewer-actions-formats.spec.ts` |
| FR9 | Sí | `aidlc/spaces/default/intents/261216-rediseno-vista-terminal/construction/code-generation/referencia-visual.md` — criterio absoluto sustituto aprobado por la persona el 17 dic 2026, con evidencia en Chromium real |
| NFR1 | Sí | `src/app/terminal/terminal-view/acceptance/workspace-change-dialog.spec.ts` y verificación real de teclado/foco |
| NFR2 | Sí | `features/steps/rediseno-terminal.steps.ts` |

**Nota de honestidad sobre FR9:** no existe una captura o checkout congelado del estado anterior al rediseño. La persona aprobó explícitamente el criterio absoluto de `referencia-visual.md` como sustituto verificable; no se afirma una comparación histórica «mayor que antes» que no se midió.
