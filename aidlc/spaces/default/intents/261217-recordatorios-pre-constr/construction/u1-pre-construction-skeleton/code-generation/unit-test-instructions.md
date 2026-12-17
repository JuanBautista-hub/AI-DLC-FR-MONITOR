# Unit Test Instructions — u1-pre-construction-skeleton

## Testing Contract (resumen)

- **Metodología**: `custom` — primero escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, la prueba unitaria antes del código (TDD).
- **Estrategia**: Standard — 5-8 pruebas por componente, unitarias + integración en fronteras clave.
- **Cobertura**: piso de 80 % de líneas en app Angular y servidor, verificado por Build and Test sobre la suite completa; los comandos unitarios de abajo no fijan umbral de cobertura (no fallan por el piso sobre código de otras unidades).

## Frameworks y configuración

- **Servidor**: `node:test` nativo con Node 22; los tests requieren el build `dist/server` (`npm run build:server`). Sin configuración nueva de runner.
- **BDD**: Cucumber + Gherkin en español (`cucumber.js`, `features/`, `features/steps/` con `tsx/cjs`).
- **Angular**: Karma + Jasmine + ChromeHeadless (`karma.conf.cjs`); specs `*.spec.ts` junto al código.

## Comandos exactos de esta unidad (desde la raíz del workspace)

Escenarios BDD:

```bash
npx cucumber-js features/pre-construction.feature
```

Pruebas de servidor (unitarias de dominio, lectura de artefactos e integración de rutas/SSE):

```bash
npm run build:server && node --test server/tests/pre-construction-reminders.test.js server/tests/pre-construction-design.test.js server/tests/pre-construction-routes.test.js
```

Pruebas Angular de la unidad:

```bash
npx ng test --watch=false --include="src/app/pre-construction/**/*.spec.ts"
```

Comprobación de build/lint de la unidad (sin umbral de cobertura):

```bash
npm run build:server && npm run build:app
```

```bash
npx eslint server/services/pre-construction-reminders.ts server/services/pre-construction-design.ts server/routes/pre-construction-routes.ts server/routes/route-adapters.ts server/routes/routes.ts src/app/pre-construction
```

## Orden de ejecución esperado

1. Verificar los runners existentes antes del primer ciclo test-first (ejecutar una prueba existente de cada uno).
2. Escribir `features/pre-construction.feature` y sus steps y ejecutar el comando BDD: debe fallar (Red).
3. Para cada capa (dominio, lectura de artefactos, rutas/SSE, Angular): escribir primero la prueba unitaria, ejecutarla y registrar el fallo (Red), implementar (Green) y re-ejecutar hasta verde.
4. Re-ejecutar BDD y las pruebas unitarias tras la implementación completa.

## Mocking / stubbing

- **Servidor**: inyectar dependencias/stubs de persistencia (`server/infra/db.ts`) y del árbol de archivos; usar directorios temporales dentro del proyecto para configurar un `AIDLC_ROOT`/`AIDLC_DATA_DIR` de prueba y limpiarlos al terminar. Las pruebas de rutas llaman a `handle` con objetos `req`/`res` simulados como el resto de `server/tests`.
- **Angular**: `HttpTestingController`/`provideHttpClientTesting` para la API; stub de `EventSource` para el SSE nuevo y el SSE existente del visor; `spyOn` para portapapeles y confirmación; sin llamadas reales a red.

## Datos de prueba y limpieza

- Configuraciones JSON de ejemplo con `database` y `uiMockups` (incluidos valores inválidos para defaults/validación), artefactos `database-schema.md` y `ui-mockups.md` en `<record>/inception/pre-construction/` y configuraciones de intent en estado Inception/Construction.
- Restaurar `config.root`/`config.projectRoot` y limpiar los directorios temporales después de cada prueba para no dejar estado en `data/`.
- No incluir secretos ni rutas absolutas fuera del proyecto en los datos de prueba.
