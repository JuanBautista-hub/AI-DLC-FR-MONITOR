# Instrucciones de pruebas — u3-edit-drafts

## Runner y configuración

- Angular: Karma + Jasmine, configurados en el proyecto existente; runner/configuración verificados antes del primer ciclo test-first. No cambiar el runner.
- BDD: Cucumber.js + Gherkin en español, con `tsx/cjs` y los pasos bajo `features/steps/**/*.ts`.
- Servidor: no se modifica en U3; sus contratos C1 quedan cubiertos por la suite existente.

## Comandos acotados a U3

Ejecutar desde la raíz del workspace:

```bash
npx ng test --watch=false --include='src/app/workspace/**/*.spec.ts' --include='src/app/document/**/*.spec.ts' --include='src/app/intents/services/viewer-data.service.spec.ts' --include='src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts'
```

```bash
npx cucumber-js features/workspace-edit-drafts.feature
```

El primer comando quedó verificado en Karma/Jasmine: línea base 114/114 PASS antes de modificar código.

## Alcance de pruebas

- `ArtifactDraftService`: 5–8 unitarias para inicialización, acceso y aislamiento por ruta, actualización/retención de `baseMtime`, errores, limpieza y descarte tras una instancia nueva.
- `EditorPanelComponent`: 5–8 unitarias para habilitación/read-only, preview, dirty/save, éxito 200, 403, 409, recuperación explícita, accesibilidad y foco.
- `WorkspaceViewComponent` y `DocumentViewerComponent`: pruebas de visibilidad/entrada de edición, conexión al único dueño de borradores y regresiones de render/guardado.
- Gherkin: 6 escenarios para AC2.3.1–AC2.3.2, AC2.4.1–AC2.4.3 y AC5.1.2.
- El test BDD se ejecuta por feature para no repetir toda la suite en cada Unit; no requiere navegador.

## Cobertura y fixtures

- No se fija un umbral de cobertura por Unit. El piso global de 80 % para Angular y servidor se mide y verifica sobre la suite completa en Build and Test/CI.
- Usar respuestas/fallos de `ViewerDataService` controlados en pruebas; simular `ViewerProblemError` con `status: 403` y `status: 409`.
- Fixtures Markdown mínimos con `editable`, `mtimeMs`, path válido y contenido con encabezados; no escribir a disco ni guardar drafts en browser storage.
- Verificar que las pruebas de guardado observen una sola llamada C1 por acción explícita, el `baseMtime` original y retención del draft ante error.
