# Resumen de Build and Test

## Estado general

**Build correcto y suites automatizadas verdes; la matriz no pasa.** Node mide 46.51 % frente al piso NFR2 del 80 %, y no hay una medición combinada entre Angular y Node. La comprobación visual de escritorio/móvil también queda sin verificar. No se modificaron umbrales.

## Inventario de pruebas

- Angular/Jasmine: componentes shell, selector de carpeta, terminal, IA y suite completa.
- Node `node:test`: proyecto, IA, rutas, persistencia y servicios del visor.
- Cucumber.js: escenario de herramientas del workspace y suite BDD completa.
- Build: `npm run build` compila Tailwind y Angular.
- Lint/formato: comandos del proyecto y Prettier sobre los archivos de esta entrega.
- No se crean instrucciones adicionales de integración, rendimiento o seguridad: la estrategia activa es Minimal. Las pruebas de claves y de archivos `.env` se ejecutan con `server/ai.test.js`.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1-key-protection | `requirements.md` > NFR1 | La respuesta de configuración solo expone el indicador de clave; el secreto nunca se devuelve. | `publicConfig` expone `hasKey` sin `apiKey` ni `keys`; prueba con clave simulada aprobada. | `server/ai.test.js`; `server/ai.js` > `publicConfig` | build-and-test | Met |
| NFR2-angular-coverage | `requirements.md` > NFR2; Testing Contract | 80 % de líneas como mínimo en el conjunto Angular/Jasmine. | 88.41 % (1145/1295 líneas), 273 pruebas aprobadas. | `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| NFR2-node-coverage | `requirements.md` > NFR2; Testing Contract | Evidencia de cobertura de líneas para el código medido por Node, sin bajar el piso de 80 %. | 46.51 % en los 22 archivos del reporte: 16 módulos de servidor y 6 archivos de prueba. | `node --experimental-test-coverage --test server/aidlc.test.js server/files-save.test.js server/routes-intents.test.js server/store-sync.test.js server/ai.test.js server/project.test.js` | build-and-test | Not Met |
| NFR2-full-suite-floor | `requirements.md` > NFR2 | Demostrar al menos 80 % de cobertura de líneas para la suite completa sin cambiar umbrales. | Angular 88.41 %; Node 46.51 %; sin denominador combinado y con Node bajo el piso. | Reportes separados Angular y Node en `test-results.md` | build-and-test | Not Met |
| NFR2-regression-suite | `requirements.md` > NFR2 | Suites existentes y pruebas focalizadas sin regresiones. | 273 pruebas Angular, 14 pruebas Node y 70 escenarios BDD aprobados. | Comandos de `build-instructions.md` | build-and-test | Met |
| CI-test-execution | Testing Contract > obligaciones | Ejecutar en CI antes del merge cuando el plan incluye CI Pipeline. | El plan no ejecuta CI Pipeline; no aplica a esta etapa. | `aidlc-state.md` > Stages to Skip | build-and-test | N/A — el plan no ejecuta CI Pipeline |

## Evaluación de preparación

La compilación local termina correctamente. La suite Angular supera el objetivo de cobertura; Node está en 46.51 %, por debajo del 80 %, por lo que el piso de cobertura global no se demuestra. No existe un porcentaje combinado entre los dos runners. No se hizo una inspección visual interactiva de escritorio/móvil ni se abrió un PTY real; esa limitación se mostró en la aprobación de Code Generation.
