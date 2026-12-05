# Unit Test Instructions — U1 (u1-skeleton-intents)

## Frameworks

- **BDD**: Cucumber.js + Gherkin (`features/`).
- **Unitarias de componentes/servicios**: runner de Angular (Karma/Jasmine vía `ng test`).
- **Lógica pura** (si aplica): `node:test`.

## Comandos (scoped a esta unidad)

- BDD de esta unidad:
  `npx cucumber-js features/intents.feature`
- Unitarias de esta unidad:
  `npx ng test --watch=false --include='src/app/intents/**/*.spec.ts'`

Ambos se ejecutan desde la raíz del workspace y solo cubren los archivos de U1 (`src/app/intents/**` y `features/intents.feature`).

## Cobertura

- Piso del equipo: **80% de líneas para código nuevo**, medido por Build and Test sobre la **suite completa** del proyecto ensamblado. La ejecución unitaria de esta unidad no juzga ese piso por sí sola.
- Objetivo de esta unidad: cobertura de las rutas de los componentes/servicios de Intents.

## Mocking / datos

- `ViewerDataService` se mockea con respuestas de ejemplo (lista de intents, etapas, conflicto estado/audit).
- SSE se simula emitiendo eventos `sync` en el test.

## Orden (custom)

1. Escenarios BDD primero (Step 2).
2. Para cada servicio/componente, prueba unitaria antes del código (TDD).
3. Al final, BDD en verde + refactor.
