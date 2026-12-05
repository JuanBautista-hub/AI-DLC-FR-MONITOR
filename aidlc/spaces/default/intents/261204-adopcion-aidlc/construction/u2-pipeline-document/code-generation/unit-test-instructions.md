# Unit Test Instructions — U2 (u2-pipeline-document)

## Frameworks

- **BDD**: Cucumber.js + Gherkin (`features/pipeline.feature`).
- **Unitarias**: TestBed (Karma/Jasmine vía `ng test`).

## Comandos (scoped a esta unidad)

- BDD de esta unidad:
  `npx cucumber-js features/pipeline.feature`
- Unitarias de esta unidad:
  `npx ng test --watch=false --include='src/app/pipeline/**/*.spec.ts' --include='src/app/document/**/*.spec.ts'`

Desde la raíz del workspace; solo cubren los archivos de U2.

## Cobertura

- Piso del equipo: 80% de líneas para código nuevo, medido por Build and Test sobre la suite completa.

## Mocking / datos

- `ViewerDataService`/`ViewerStateService` de U1 mockeados con etapas, artefactos y contenido de documento.
- SSE simulado emitiendo `sync`.

## Orden (custom)

1. Escenarios BDD primero.
2. Prueba unitaria antes de cada componente.
3. BDD en verde + refactor.
