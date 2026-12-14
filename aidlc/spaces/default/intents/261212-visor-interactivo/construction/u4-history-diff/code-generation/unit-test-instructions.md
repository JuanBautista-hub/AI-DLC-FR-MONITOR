# Instrucciones de pruebas — u4-history-diff

## Framework y configuración

- Backend: `node:test`, TypeScript ejecutado por `tsx/cjs`; integración HTTP con `node:http` y fixtures temporales Git, siguiendo los patrones ya presentes en `server/tests/`.
- Frontend: Karma/Jasmine mediante Angular CLI; colocar pruebas junto a servicios/componentes (`*.spec.ts`).
- BDD: Cucumber.js/Gherkin español, TypeScript cargado por `tsx/cjs`; escenario U4 aislado en `features/history-diff.feature` con steps en `features/steps/history-diff.steps.ts`.
- Reusar la configuración existente (`package.json`, `cucumber.js`, Karma); no crear otro runner.

## Comandos exactos de esta Unit

Todos se ejecutan desde la raíz del workspace:

```bash
node --require tsx/cjs --test server/tests/artifact-history.test.js server/tests/files-save.test.js
npx cucumber-js features/history-diff.feature
ng test --watch=false --include='src/app/workspace/services/version-history-client.service.spec.ts' --include='src/app/workspace/services/diff-engine.service.spec.ts' --include='src/app/workspace/content-view/content-view.component.spec.ts'
npm run build:server
npm run build:app
```

En un checkout sin `dist/server/`, ejecutar primero `npm run build:server`: `files-save.test.js` importa los módulos compilados. Si el lanzador bloquea el comando combinado, el script existente `npm run test:server:coverage` ejecuta ambas suites sobre las fuentes TypeScript, sin depender de `dist/server/`; es una verificación global, no el comando acotado.

Verificar el runner Node existente antes del primer ciclo test-first con `node --require tsx/cjs --test server/tests/files-save.test.js`; verificar Jasmine con `ng test --watch=false --include='src/app/workspace/content-view/content-view.component.spec.ts'`. El runner BDD se comprueba al crear el escenario con el comando Cucumber acotado indicado arriba. Los comandos de implementación se amplían para los paths definitivos de pruebas si el diseño físico difiere, manteniendo siempre el filtro exclusivo de U4.

## Orden de ejecución

1. Crear y ejecutar primero el escenario BDD de U4; conservar su salida fallida antes de implementar.
2. Escribir pruebas unitarias para servidor, servicio/cliente, DiffEngine y UI antes de su código; guardar la salida Red para cada ciclo TDD.
3. Implementar el mínimo necesario, ejecutar los filtros específicos y refactorizar con las pruebas verdes.
4. Ejecutar todos los comandos unit-scoped de arriba. Ejecutar además `node --require tsx/cjs --test server/tests/artifact-history.test.js server/tests/files-save.test.js` tras los cambios de C2/C2b y C1.

## Cobertura esperada

- Mantener cobertura de línea global ≥80 % para Angular y servidor. Build and Test verifica este piso sobre la suite completa ensamblada; las pruebas aisladas de U4 no deben evaluarlo como cobertura global ni cambiar sus thresholds.
- C2b debe demostrar blob de exactamente 512 KiB íntegro y rechazo de 512 KiB + 1 sin contenido parcial; testear límites separados de stderr y streams y descarte ante overflow.
- `DiffEngine`: 1.000 líneas no truncadas; 1.001 con exactamente 1.000 visibles, `truncated=true`, `totalLines=1001`; hunk final recortado y sin hunks vacíos.
- C1: `memory.md`, `aidlc-state.md` y rutas `audit/` responden 403 y conservan exactamente los bytes originales.

## Dobles y datos de prueba

- Usar repositorios Git temporales con commits de dos paths, un archivo existente no trackeado, un path inexistente y hashes/revisiones controlados; no depender del historial real del workspace.
- Aislar `spawn`/errores inesperados con dobles deterministas donde no se requiera un Git real; no simular las pruebas de integración HTTP.
- Mockear `HttpClient` en Angular para códigos 200/400/404/500, sin realizar solicitudes de red. Comprobar que C2b recibe cada path y revisión seleccionados.
- Usar strings de texto, Markdown y HTML/script como fixtures; validar render inerte, nunca ejecutar contenido histórico.
- Mantener los fixtures temporales fuera de `aidlc/` real y limpiar únicamente los creados por las pruebas.
