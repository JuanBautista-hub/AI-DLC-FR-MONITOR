# Instrucciones de pruebas — Code Generation

## Runner y configuración

- BDD existente: Cucumber 13, escenario del pipeline en `features/pipeline.feature` y pasos en `features/steps/pipeline.steps.ts`.
- Pruebas unitarias existentes: Angular/Karma con Jasmine, navegador `ChromeHeadless`; configuración en `angular.json` y `tsconfig.spec.json`.
- No se requiere añadir un runner ni dependencias para este cambio.

## Orden de ejecución y comandos

1. Escribir/actualizar primero los escenarios BDD Given/When/Then en `features/pipeline.feature`.
2. Verificar runner listo y ejecutar esos escenarios antes de la implementación:

   ```bash
   npm run test:bdd:pipeline
   ```

3. Después de los escenarios, escribir las pruebas unitarias de las funciones/componentes modificados antes de implementar su comportamiento, siguiendo el orden TDD del equipo.
4. Ejecutar el conjunto unitario del área:

   ```bash
   npm run test:pipeline-document
   ```

   Este script abarca `src/app/pipeline/**/*.spec.ts` y `src/app/document/**/*.spec.ts`; es el filtro más acotado que ofrece el proyecto para sus pruebas del pipeline.

5. Verificar la proyección de auditoría del servidor con el runner nativo de Node:

   ```bash
   node --test server/aidlc.test.js
   ```

   La prueba usa un workspace temporal dentro del proyecto, comprueba que los eventos de inicio no se pierdan por el límite de 400 filas del feed y que los metadatos de archivo permanezcan en la misma fila.

6. En Build and Test, volver a ejecutar los escenarios BDD, el conjunto unitario Angular, la prueba del servidor y el build definido para el proyecto. El cambio está exento del nuevo piso de cobertura de scopes feature/mvp/enterprise/infra; no bajar umbrales existentes.

## Cobertura requerida

- Al menos un caso verificable por requisito FR y un camino feliz por componente afectado, según la estrategia Minimal.
- Escenarios frontera: timestamps ausentes/invalidos/duplicados, pares no atribuibles a la misma ejecución, workflow abierto/cerrado, evento SSE que reancla el reloj, archivo ausente y archivo observado sin señal de operación activa.
- No presentar `mtime`, último evento general ni `updatedAt` como prueba de trabajo activo.

## Dobles y datos de prueba

- Usar eventos de auditoría sintéticos con campos y marcas de tiempo realistas; fijar el reloj en las pruebas Angular para que los ticks sean deterministas.
- Probar la adaptación del servidor con temporales/dobles de las funciones de lectura ya existentes, evitando escribir fuera del directorio temporal de pruebas.
- No depender de una auditoría de intent real o del reloj de pared del equipo.
