# Instrucciones de build y verificación

## Requisitos previos

- Node.js `>=18` y npm.
- Las dependencias del repositorio están disponibles en `node_modules`. En una instalación limpia, ejecutar `npm ci` antes de las verificaciones.
- El visor y las pruebas usan servicios locales; las pruebas no requieren claves reales de IA ni una sesión PTY interactiva.

## Build

Desde la raíz del repositorio:

```text
npm run build
```

El comando regenera Tailwind (`public/tailwind.css`) y compila la aplicación Angular para `/app/`.

## Suites de pruebas

Ejecutar una vez cada comando:

```text
npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/project/project-picker/project-picker.component.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts --include=src/app/ai/ai-view/ai-view.component.spec.ts
node --test server/project.test.js server/ai.test.js server/routes-intents.test.js
npm run test:bdd -- features/workspace-tools.feature
npm run test:bdd
npx ng test --watch=false --code-coverage
node --experimental-test-coverage --test server/aidlc.test.js server/files-save.test.js server/routes-intents.test.js server/store-sync.test.js server/ai.test.js server/project.test.js
```

El reporte Angular cubre el conjunto Jasmine; el reporte Node incluye todos los archivos que Node cargue en la ejecución indicada. Registrar ambos como mediciones separadas y no sumarlos ni promediarlos sin un denominador común.

## Calidad y formato

```text
npm run lint
npx prettier --check src/app/app-shell/app-shell.component.ts src/app/app-shell/app-shell.component.spec.ts src/app/app.routes.ts src/app/project/project-picker/project-picker.component.ts src/app/project/project-picker/project-picker.component.spec.ts src/app/terminal/terminal-view/terminal-view.component.ts src/app/terminal/terminal-view/terminal-view.component.spec.ts src/app/ai/ai-view/ai-view.component.ts src/app/ai/ai-view/ai-view.component.spec.ts src/styles.css server/ai.js server/ai.test.js
```

## Verificaciones visuales y manuales

- Las pruebas Jasmine se ejecutan en Chrome Headless pero verifican los componentes de forma automatizada; no sustituyen una inspección visual de escritorio/móvil.
- La terminal PTY real y un proveedor remoto de IA no se inician durante estas pruebas. Registrar esas limitaciones sin presentar los dobles de prueba como una sesión real.
