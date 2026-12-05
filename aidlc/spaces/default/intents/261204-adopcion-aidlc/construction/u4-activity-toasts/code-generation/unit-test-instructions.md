# Unit Test Instructions — U4 (u4-activity-toasts)

## Frameworks

- **BDD**: Cucumber.js (`features/activity.feature`).
- **Unitarias**: TestBed (Karma/Jasmine).

## Comandos (scoped a esta unidad)

- BDD: `npx cucumber-js features/activity.feature`
- Unitarias: `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`

Desde la raíz; solo cubren U4.

## Cobertura

- Piso del equipo: 80% de líneas para código nuevo (Build and Test sobre la suite completa).

## Mocking / datos

- Servicios de U1 mockeados con eventos (actor, hora, nivel).
- SSE simulado emitiendo eventos.

## Orden (custom)

1. BDD primero.
2. Prueba unitaria antes de cada componente.
3. BDD en verde + refactor.
