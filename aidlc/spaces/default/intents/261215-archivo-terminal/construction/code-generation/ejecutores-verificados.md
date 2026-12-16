# Ejecutores verificados

- Node: `v22.21.0`.
- Cucumber: `npx cucumber-js features/workspace-edit-drafts.feature`: 6 escenarios y 72 pasos correctos.
- Servidor: `node --require tsx/cjs --require ./server/tests/coverage-redirect.cjs --test server/tests/files-save.test.js`: 4 pruebas correctas.
- Angular: `npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts`: 5 pruebas correctas con Chrome Headless 159. El ejecutor informó 404 de fuentes y `/api/events` durante la ejecución.
- Comandos específicos previstos para las nuevas pruebas: los tres documentados en `unit-test-instructions.md`; dependen de que se creen sus respectivos archivos.
- La persona informó que las suites completas anteriores pasaron: BDD 119, servidor 89 y Angular 449. No se repitieron antes de los cambios.
