# Unit Test Instructions — u3-pre-construction-design-view

## Testing Contract (resumen)

- **Metodología**: `custom` — primero escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, la prueba unitaria antes del código (TDD).
- **Estrategia**: Standard — 5-8 pruebas por componente, unitarias + integración en fronteras clave; mantener la suite existente en verde.
- **Cobertura**: piso de 80 % de líneas en app Angular y servidor, verificado por Build and Test sobre la suite completa; los comandos unitarios de abajo no fijan umbral de cobertura (no fallan por el piso sobre código de otras unidades).

## Frameworks y configuración

- **BDD**: Cucumber + Gherkin en español (`cucumber.js`, `features/`, `features/steps/` con `tsx/cjs`).
- **Angular**: Karma + Jasmine + ChromeHeadless (`karma.conf.cjs`); specs `*.spec.ts` junto al código.
- **Servidor**: sin cambios de código de servidor en esta unidad; `npm run build:server` se comprueba como parte del build.

## Comandos exactos de esta unidad (desde la raíz del workspace)

Escenarios BDD de la vista de Diseño:

```bash
npx cucumber-js features/design-view.feature
```

Escenarios BDD de Pre-Construction existentes (no romperlos):

```bash
npx cucumber-js features/pre-construction.feature
```

Pruebas Angular de la vista y del renderer de la unidad:

```bash
npx ng test --watch=false --include="src/app/pre-construction/mermaid-renderer/**/*.spec.ts" --include="src/app/pre-construction/design-view/**/*.spec.ts"
```

Pruebas Angular del shell (pestaña «Diseño»):

```bash
npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"
```

Comprobación de build/lint de la unidad (sin umbral de cobertura):

```bash
npm run build:app && npm run build:server
```

```bash
npx eslint src/app/pre-construction src/app/app-shell/app-shell.component.ts src/app/app.routes.ts
```

```bash
npx prettier --check "src/app/pre-construction/**/*.ts" "src/app/app-shell/app-shell.component.ts" "src/app/app.routes.ts" "features/steps/design-view.steps.ts"
```

## Orden de ejecución esperado

1. Verificar los runners existentes antes del primer ciclo test-first (ejecutar una prueba existente de cada uno).
2. Crear `features/design-view.feature` y sus steps y ejecutar el comando BDD: debe fallar (Red) antes de implementar.
3. Para `MermaidRenderer`: escribir primero la spec, ejecutarla y registrar el fallo (Red), implementar (Green) y re-ejecutar hasta verde.
4. Para `DesignView` (y ruta/shell): escribir primero la spec, ejecutarla y registrar el fallo (Red), implementar (Green) y re-ejecutar hasta verde.
5. Re-ejecutar BDD (Design View y Pre-Construction) y las pruebas Angular tras la implementación completa.

## Mocking / stubbing

- **Angular**: `PreConstructionRemindersService` con dobles/espías para las señales (`databaseArtifact`, `uiMockupsArtifact`, `configuration`, `applicability`, `loading`, `error`) y `approveReminder`/`load`; stub del vendor `/vendor/mermaid.js` (objeto global `mermaid` con `render` simulado, éxito y error) sin cargar el vendor real; reloj de Jasmine si hace falta; sin llamadas reales a red.
- **BDD**: los steps ejercitan `DesignView` y `MermaidRenderer` reales con dobles del servicio y del vendor Mermaid; sin navegador real ni red.

## Datos de prueba y limpieza

- Contenidos de `database-schema.md` con: bloque `mermaid` `erDiagram` válido; bloque `mermaid` que no es `erDiagram` (p. ej. `graph TD`); bloque `erDiagram` con sintaxis inválida; contenido sin bloques `mermaid`; contenido vacío/nulo.
- Contenidos de `ui-mockups.md` con `externalUrl` vacío, `https://ejemplo.test/mockups`, `http://ejemplo.test/mockups`, `javascript:alert(1)` y texto inválido.
- Estados de `applicability` (`applies` / `not-applicable`), de `status` (`pending`, `drafted`, `approved`, `skipped`) y un `Problem` RFC 9457 de ejemplo (409).
- Restaurar todo `spyOn`/stub global (`mermaid`), limpiar timers y efectos tras cada prueba; no incluir secretos ni rutas absolutas fuera del proyecto.
