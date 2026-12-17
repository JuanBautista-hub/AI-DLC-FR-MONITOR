# Compilación y comprobaciones

Requisitos: Node 22, dependencias instaladas con `npm ci` y Chrome disponible para Karma.

Ejecutar de forma aislada `npm run build:css`, `npm run build:app` y `npm run build:server`; `npm run lint`; `npm run format:check`; `npx cucumber-js`; `npx ng test --watch=false --browsers=ChromeHeadless --code-coverage`; y `npm run test:server:coverage`.

No ejecutar Angular/Karma en paralelo con otras tareas de compilación Angular: puede producirse un fallo de carga de specs (`Executed 0 of 0`). Repetir la suite de forma aislada.

Si Chrome no inicia, comprobar su instalación y `CHROME_BIN`. El aviso Angular NG8102 en `document-content.component.ts` no impide compilar.
