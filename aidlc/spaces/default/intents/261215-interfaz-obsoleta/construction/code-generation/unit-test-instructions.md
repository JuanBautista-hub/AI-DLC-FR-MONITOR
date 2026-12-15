# Instrucciones de pruebas — acceso al workspace interactivo

## Framework

- Angular 20 con Karma/Jasmine y Cucumber/Gherkin ya instalados.
- Ejecutar desde la raíz del workspace; no cambiar el runner ni añadir paquetes.

## Comandos dirigidos

```bash
npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts
npx cucumber-js features/workspace-navigation.feature
npx cucumber-js features/tailwind-component-styles.feature
npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/approvals/approvals-view/approvals-view.component.spec.ts --include=src/app/document/document-viewer/document-viewer.component.spec.ts --include=src/app/intents/intent-list/intent-list.component.spec.ts --include=src/app/pipeline/pipeline-timeline/pipeline-timeline.component.spec.ts --include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts --include=src/app/workspace/block-actions/block-actions.component.spec.ts --include=src/app/workspace/content-view/content-view.component.spec.ts --include=src/app/workspace/editor-panel/editor-panel.component.spec.ts --include=src/app/workspace/outline-panel/outline-panel.component.spec.ts --include=src/app/workspace/tools-panel/tools-panel.component.spec.ts --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts --include=src/app/ai/ai-view/ai-view.component.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
npm run build:css
npm run build:app
npm run lint
npx prettier --check --end-of-line auto "src/app/**/*.ts" "server/**/*.{js,ts}" "features/steps/**/*.ts" eslint.config.js karma.conf.cjs "scripts/**/*.mjs" package.json angular.json .github/workflows/ci.yml
```

`npm run format:check:all` se ejecuta también, pero en un checkout de Windows con `core.autocrlf=true` señala los finales de línea CRLF del árbol de trabajo; el comando con `--end-of-line auto` es el que mide el formato real.

## Criterios de regresión

- El enlace Workspace está en la navegación del shell, es accesible y abre `/workspace`.
- Seleccionar Markdown desde Intents/Pipeline abre el workspace con el path exacto y el contexto disponible de intent, fase, etapa y unidad.
- El retorno vuelve a la lista interna de origen; path ausente muestra un estado vacío útil y un origen no permitido cae a Intents.
- Los artefactos no Markdown conservan el lector existente y «Volver a artefactos».
- El workspace no activa automáticamente la Fullscreen API del navegador.
- Ningún componente de `src/app/**/*.component.ts` declara `styles`, `styleUrl` ni `styleUrls` (escenario BDD `tailwind-component-styles.feature`).
- El índice no lleva la clase `outline` (que en Tailwind dibuja un contorno), muestra el encabezado «Índice», diferencia niveles y marca la entrada activa con `aria-current` (spec de `outline-panel`); ninguna clase gancho conservada coincide sin intención con una utilidad de Tailwind.
- Al pulsar «Editar», el editor se abre dentro de la rejilla del workspace, en la columna del contenido y en lugar de la vista previa; al cerrarlo vuelve la vista previa. El `textarea` y la previa del editor usan los tokens del tema y la clase `md` (specs de `workspace-view` y `editor-panel`).
- Los botones y selects del panel de herramientas, de «Acciones de este bloque», del editor y de la barra del workspace usan los tokens del tema (`rounded-lg`, `border-border`, `bg-panel`/`bg-panel-2`, `text-ink`, foco `brand`) y no colores fijos (`#f4f7ff`, `#65778d`); el disparador de acciones de bloque solo se muestra con hover o foco del bloque y sigue alcanzable por teclado (specs de `tools-panel`, `block-actions` y `content-view`).
- Los specs existentes de los 14 componentes migrados (los 12 con `styles` más `ai-view` y `terminal-view`) siguen en verde sin cambiar sus aserciones de comportamiento.
- No se fijan nuevos umbrales de rendimiento ni se reduce el piso global de cobertura del 80 %; Build and Test verifica el conjunto completo.

## Datos y mocks

- El escenario de estilos lee los archivos fuente del disco; no necesita navegador ni datos.
- Los specs Angular usan sus fixtures y dobles existentes; la migración no añade mocks.
