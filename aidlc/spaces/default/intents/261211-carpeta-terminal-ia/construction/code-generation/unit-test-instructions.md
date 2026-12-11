# Instrucciones de pruebas — Code Generation

## Runners y configuración

- Angular: Jasmine/Karma con el runner ya configurado en `angular.json`; no instalar ni reemplazar el runner.
- Servidor: `node:test`, ejecutado con `node --test`.
- Cobertura del servidor: Node's built-in test coverage using `node --experimental-test-coverage --test` and explicit server test paths.
- Aceptación BDD: Cucumber.js con `tsx/cjs`, configurado en `cucumber.js` para cargar `features/steps/**/*.ts`.
- Verificar antes del primer ciclo de pruebas que los tres runners arrancan con los comandos exactos de abajo; escribir primero los escenarios BDD y las pruebas unitarias antes de implementar.

## Comandos focalizados de esta etapa

Ejecutar desde la raíz del workspace:

```text
npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/project/project-picker/project-picker.component.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts --include=src/app/ai/ai-view/ai-view.component.spec.ts
node --test server/project.test.js server/ai.test.js server/routes-intents.test.js
npm run test:bdd -- features/workspace-tools.feature
node --experimental-test-coverage --test server/aidlc.test.js server/files-save.test.js server/routes-intents.test.js server/store-sync.test.js server/ai.test.js server/project.test.js
```

Los archivos nuevos indicados por estos comandos se crearán en Code Generation. No reemplazar el test de la shell existente: ampliarlo para comprobar que las nuevas vistas tienen navegación disponible.

## Orden de prueba

1. Antes de modificar código de aplicación, registrar la línea base de las suites ya existentes según el plan.
2. Escribir y ejecutar los escenarios BDD para la navegación predeterminada, el selector, la terminal y la IA.
3. Para cada componente/servicio Angular y servicio de servidor aplicable, escribir la prueba unitaria antes de su código; el orden de pruebas debe respetar el contrato `custom` del equipo.
4. Ejecutar los comandos focalizados anteriores después de completar sus archivos.
5. Build and Test verifica las suites completas y cualquier prueba que no pueda ejecutarse aquí.

## Cobertura esperada

- Piso afirmado: **80 % de cobertura de líneas** en la suite completa antes de integrar a `main`.
- Los comandos focalizados de este documento no determinan el umbral global. Build and Test debe comprobar el piso con la suite completa; nunca reducir o desactivar umbrales para hacer pasar una prueba.
- Registrar por separado denominador y cobertura de líneas Angular/Jasmine y Node; no presentarlos como un porcentaje combinado.
- Añadir al menos un caso de éxito por componente y regresiones para cada requisito: navegación en Angular; selección válida/inválida de raíz; PTY disponible/no disponible; configuración y análisis IA; chat con documentos, sin documentos y con historial de turnos anteriores; privacidad de claves.
- Para selección IA, cubrir visibilidad de archivos elegidos al navegar, quitar una selección y el rechazo de `.env` por el servidor aunque se envíe una ruta manual.
- Para terminal, cubrir el orden de una ráfaga de entrada y que `stop` espere a que se resuelvan las escrituras aceptadas.
- Para la mejora visual, comprobar las interacciones y etiquetas accesibles de las vistas de terminal, IA y proyecto; verificar compilación y ajuste de xterm con sus estilos, y revisar la presentación adaptable en escritorio y móvil cuando haya navegador disponible.

## Aislamiento y datos

- Angular: usar `HttpTestingController`/dobles de servicio para las llamadas HTTP y un doble de xterm para entrada, salida, resize y dispose; no abrir un PTY ni llamar a proveedores externos desde las pruebas unitarias.
- Servidor: usar datos de prueba temporales y dobles de transporte/proveedor; no depender de credenciales, red o servicios IA reales.
- BDD: ejecutar escenarios contra los módulos locales del proyecto y limpiar el estado/datos temporales que cree cada escenario.
