# Resumen de generación — u3-edit-drafts

## Archivos creados o modificados

- Creados: `features/workspace-edit-drafts.feature`, `features/steps/workspace-edit-drafts.steps.ts`, `src/app/workspace/services/artifact-draft.service.ts`, `src/app/workspace/services/artifact-draft.service.spec.ts`, `src/app/workspace/editor-panel/editor-panel.component.ts`, `src/app/workspace/editor-panel/editor-panel.component.spec.ts`.
- Modificados: `src/app/workspace/models/workspace.models.ts`, `src/app/workspace/workspace-view/workspace-view.component.ts`, `src/app/workspace/workspace-view/workspace-view.component.spec.ts`, `src/app/document/document-viewer/document-viewer.component.ts`, `src/app/document/document-viewer/document-viewer.component.spec.ts`, `src/app/intents/services/viewer-data.service.ts`.
- Artefactos de unidad: `code-generation-plan.md`, `code-summary.md`, `source-manifest.json`, `traceability.json` y las instrucciones de prueba aprobadas, todos bajo este directorio.

## Decisiones

- `ArtifactDraftService` es el único propietario del Map en memoria; conserva `baseMtime` inicial ante actualizaciones, errores y conflictos. No usa almacenamiento del navegador.
- `EditorPanelComponent` usa `MarkdownRenderService` para la vista previa y `ViewerDataService.saveDocument` para guardado C1 explícito. Un 403 conserva el borrador y ofrece comprobación GET de permisos; un 409 conserva la versión original y ofrece copiar o recargar con confirmación.
- El workspace ofrece Editar solo en Markdown confirmado editable. `DocumentViewerComponent` conserva la edición usada por Pipeline/Aprobaciones mediante el servicio compartido. No hubo cambios al servidor, endpoints ni motor.

## Verificación

- BDD rojo antes de implementar: `npx cucumber-js features/workspace-edit-drafts.feature` — 6 escenarios fallaron por capacidades/archivos todavía ausentes (escenarios creados primero).
- Angular en rojo del ciclo de servicio: comando U3 acotado — error TS2307 esperado al faltar la implementación.
- Angular U3 final: `npx ng test --watch=false --include='src/app/workspace/**/*.spec.ts' --include='src/app/document/**/*.spec.ts' --include='src/app/intents/services/viewer-data.service.spec.ts' --include='src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts'` — 132/132 PASS.
- BDD final: `npx cucumber-js features/workspace-edit-drafts.feature` — 6/6 escenarios, 66/66 pasos PASS.
- Build: `npm run build:app` — PASS; advertencias preexistentes por los módulos CommonJS de xterm.
- Lint: `npm run lint` — PASS.
- Formato: `npx prettier --check` sobre los 12 archivos de código/BDD modificados — PASS.
- Cobertura global de 80 %: no medida en esta ejecución acotada; corresponde a Build and Test/CI sobre suite Angular/servidor completa.

## Diferencias y pruebas pendientes

- No se añadió acción de edición por bloque de U5 ni cambios al backend. `ViewerDataService` queda limitado a ACL/C1 y ya no guarda borradores.
- No se ejecutó la suite BDD completa, la suite servidor ni la cobertura global, por corresponder a Build and Test y no a esta unidad.
