# Pruebas de U5

Usar Cucumber y Karma/Jasmine existentes. Ejecutar desde la raíz. Antes del primer ciclo, comprobar la configuración con la prueba ya existente de `content-view.component.spec.ts`. Tras crear los archivos nuevos, usar los filtros U5:

```bash
npx cucumber-js features/workspace-block-actions.feature
npm run ng -- test --watch=false --include=src/app/workspace/block-actions/block-actions.component.spec.ts --include=src/app/workspace/content-view/content-view.component.spec.ts --include=src/app/workspace/editor-panel/editor-panel.component.spec.ts
```

Registrar Red esperado antes de cambiar código, luego Green y refactorización. Usar Markdown determinista con secciones anidadas y títulos duplicados, CRLF, revisiones sucesivas, marcas válidas e inválidas, y borradores divergentes. Simular el consumidor U6; verificar que recibe únicamente el texto autorizado al pulsar la acción. No usar proveedores reales ni tocar archivos del usuario. Confirmar comportamiento de solo lectura y ausencia de escrituras hasta Guardar. La cobertura global del 80 % se mide con las suites completas de Angular y servidor.
