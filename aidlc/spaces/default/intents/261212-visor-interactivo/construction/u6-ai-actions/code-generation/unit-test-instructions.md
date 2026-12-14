# Instrucciones de pruebas — U6: acciones de IA

## Framework y configuración

- Angular: Karma + Jasmine, configuración existente de `angular.json`/Karma.
- BDD: Cucumber + Gherkin en español, configuración existente en `cucumber.js`.
- No se añade ni cambia configuración global del runner.

## Comandos de esta unidad

Desde la raíz del workspace:

- Unitarias Angular de U6: `npx ng test --watch=false --include='src/app/ai/ai-actions.service.spec.ts'`
- Escenarios BDD de U6: `npx cucumber-js features/ai-actions.feature`
- Integración Angular, foco y recorrido Chrome: `npx ng test --watch=false --karma-config=scripts/karma.ai-actions.conf.cjs --browsers=ChromeHeadless1024 --include='src/app/ai/**/*.spec.ts' --include='src/app/app-shell/app-shell.component.spec.ts'`
- Privacidad del servidor: ejecutar `npm run build:server` y después `node --test server/tests/ai-privacy.test.js server/tests/ai.test.js`
- Cobertura ensamblada sin reducir el piso: `npx ng test --watch=false --code-coverage`, `npm run verify:coverage` y `npm run test:server:coverage`.

La prueba unitaria de U6 está en `src/app/ai/ai-actions.service.spec.ts`; el escenario BDD de U6 está en `features/ai-actions.feature`.

La integración C4 está en `src/app/ai/ai-view/ai-view.component.spec.ts`; conserva la prueba existente de configuración/documentos. `ai-actions-route.spec.ts` monta el shell y una ruta de documento con workspace/índice reales en Chrome. El contexto de Karma se ajusta a 1024×768 y se restaura después. El perfil local hereda el runner y el umbral global sin alterarlos. La prueba mide visibilidad real del encabezado tras el desplazamiento suave, mientras llegan 50 fragmentos de 256 caracteres cada 100 ms durante 5 segundos; no suplanta el DOM ni `scrollIntoView`. Es integración de navegador con HTTP/SSE simulados, no E2E contra un servidor/proveedor.

El escenario BDD integrado ejecuta esos specs en Chrome mediante el CLI Angular ya instalado; su éxito depende de las aserciones C4/DOM/foco/rendimiento, no de una segunda implementación auxiliar. Requiere Chrome, igual que Karma existente; no instala dependencias.

Para calidad: `npm run lint`, `npm run build:app` y Prettier sobre los archivos enumerados en `source-manifest.json`. `npm run format:check:all` también se ejecuta, pero su fallo global por archivos ajenos se informa sin reformatearlos.

## Volumen y cobertura

- Aplicar estrategia Standard: 5–8 pruebas por componente, unitarias más integración en límites clave, con pruebas adicionales de rendimiento/seguridad cuando lo exigen los requisitos.
- Mantener el piso de 80 % de líneas para el proyecto; Build and Test verifica el piso sobre la suite completa ensamblada, no sobre este comando unitario aislado.
- Incluir casos felices y al menos dos casos de error o borde por componente probado.

## Datos y dobles

- Simular la fuente de intenciones, el transporte SSE y la configuración del proveedor; no invocar un proveedor real.
- Usar bloque, prompt, respuesta y credenciales ficticios. Verificar que los marcadores sensibles no llegan a logs.
- Controlar determinísticamente secuencia y temporización de `start`, `delta`, terminal, cancelación y respuesta tardía; usar reloj/frame de prueba para `requestAnimationFrame`.
- Mantener casos de selección e historial previos no vacíos para comprobar que C4 recibe `paths: []` y `history: []`.

## Resultados esperados

- Validar acciones Preguntar/Resumir, envío explícito, estado del proveedor no configurado, fragmentos previos al terminal, cancelación, cierre incompleto, reintento y aislamiento de identificadores.
- Validar teclado/foco, anuncios de estado/error y el recorrido de rendimiento especificado en los artefactos de diseño.
