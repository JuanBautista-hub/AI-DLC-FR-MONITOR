# Unit Test Instructions — u2-pre-construction-banner

## Testing Contract (resumen)

- **Metodología**: `custom` — primero escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, la prueba unitaria antes del código (TDD).
- **Estrategia**: Standard — 5-8 pruebas por componente, unitarias + integración en fronteras clave; mantener la suite existente en verde.
- **Cobertura**: piso de 80 % de líneas en app Angular y servidor, verificado por Build and Test sobre la suite completa; los comandos unitarios de abajo no fijan umbral de cobertura (no fallan por el piso sobre código de otras unidades).

## Frameworks y configuración

- **BDD**: Cucumber + Gherkin en español (`cucumber.js`, `features/`, `features/steps/` con `tsx/cjs`).
- **Angular**: Karma + Jasmine + ChromeHeadless (`karma.conf.cjs`); specs `*.spec.ts` junto al código.
- **Servidor**: sin cambios de código de servidor en esta unidad; `npm run build:server` se comprueba como parte del build.

## Comandos exactos de esta unidad (desde la raíz del workspace)

Escenarios BDD:

```bash
npx cucumber-js features/pre-construction.feature
```

Pruebas Angular del servicio y del banner de la unidad:

```bash
npx ng test --watch=false --include="src/app/pre-construction/**/*.spec.ts"
```

Pruebas Angular del shell (integración del banner):

```bash
npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"
```

Comprobación de build/lint de la unidad (sin umbral de cobertura):

```bash
npm run build:app && npm run build:server
```

```bash
npx eslint src/app/pre-construction src/app/app-shell/app-shell.component.ts
```

```bash
npx prettier --check "src/app/pre-construction/**/*.ts" "src/app/app-shell/app-shell.component.ts" "features/steps/pre-construction.steps.ts"
```

## Orden de ejecución esperado

1. Verificar los runners existentes antes del primer ciclo test-first (ejecutar una prueba existente de cada uno).
2. Ampliar `features/pre-construction.feature` y sus steps y ejecutar el comando BDD: debe fallar (Red) antes de implementar.
3. Para el servicio Angular: ampliar primero la spec, ejecutarla y registrar el fallo (Red), implementar (Green) y re-ejecutar hasta verde.
4. Para el banner y el shell: ampliar primero las specs, ejecutarlas y registrar el fallo (Red), implementar (Green) y re-ejecutar hasta verde.
5. Re-ejecutar BDD y las pruebas Angular tras la implementación completa.

## Mocking / stubbing

- **Angular**: `HttpTestingController`/`provideHttpClientTesting` para la API; stub de `EventSource` para el SSE nuevo y el SSE existente del visor (`ViewerDataService`/`ViewerStateService`); `spyOn` para portapapeles (`navigator.clipboard.writeText`) y para el diálogo de confirmación del componente; reloj de Jasmine (`jasmine.clock()`) para backoff y timeout si `fakeAsync` no está disponible (`karma.conf.cjs` no carga `zone.js/testing`); sin llamadas reales a red.
- **BDD**: los steps usan los dobles de HTTP/EventSource/portapapeles/confirmación para ejercitar el servicio y el banner reales, no solo funciones puras.

## Datos de prueba y limpieza

- `RemindersState` y `DesignArtifacts` de ejemplo con `database` y `uiMockups` en todos los estados (`pending`, `drafted`, `approved`, `skipped`), `enabled` verdadero/falso, herramientas `penpot`, `figma`, `html-prototype` y `excalidraw`, y errores RFC 9457 (`application/problem+json`).
- Estados de intent en Inception y Construction para disparar la transición a Construction.
- Restaurar `spyOn`, cerrar `EventSource` simulados y limpiar `HttpTestingController` después de cada prueba; no dejar timers pendientes.
- No incluir secretos ni rutas absolutas fuera del proyecto en los datos de prueba.
