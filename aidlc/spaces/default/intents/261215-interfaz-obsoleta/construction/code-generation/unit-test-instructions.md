# Instrucciones de pruebas — acceso al workspace interactivo

## Framework

- Angular 20 con Karma/Jasmine y Cucumber/Gherkin ya instalados.
- Ejecutar desde la raíz del workspace; no cambiar el runner ni añadir paquetes.

## Comandos dirigidos

```bash
npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts
npx cucumber-js features/workspace-navigation.feature
npm run build:app
npm run lint
npm run format:check:all
```

## Criterios de regresión

- El enlace Workspace está en la navegación del shell, es accesible y abre `/workspace`.
- Seleccionar Markdown desde Intents/Pipeline abre el workspace con el path exacto y el contexto disponible de intent, fase, etapa y unidad.
- El retorno vuelve a la lista interna de origen; path ausente muestra un estado vacío útil y un origen no permitido cae a Intents.
- Los artefactos no Markdown conservan el lector existente y «Volver a artefactos».
- El workspace no activa automáticamente la Fullscreen API del navegador.
- No se fijan nuevos umbrales de rendimiento ni se reduce el piso global de cobertura del 80 %; Build and Test verifica el conjunto completo.
