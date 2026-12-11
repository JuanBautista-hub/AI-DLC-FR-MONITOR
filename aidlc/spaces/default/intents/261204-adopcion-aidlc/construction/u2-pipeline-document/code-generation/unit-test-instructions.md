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

## Aserciones de presupuesto de latencia (NFR4.2 · reparación Loop-back 5)

Las tres se ejecutan dentro de las suites de esta unidad, en el runner real (Chrome Headless), y fallan si se supera el umbral. El tiempo medido se imprime en la salida del runner (`LOG: '[NFR4.2 · …] … ms (presupuesto < 1000 ms)'`).

| Aserción | Archivo | Qué mide | Umbral |
|---|---|---|---|
| T-RENDER | `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` | `performance.now()` desde antes de crear el componente hasta el primer render con datos (timeline con etapa activa y artefactos de la etapa activa) | < 1000 ms |
| T-SSE | `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` | desde `events$.next({ type: 'sync' })` hasta que la vista refleja el cambio (etapa activa movida y artefactos recargados) | < 1000 ms |
| T-DOC | `src/app/document/document-viewer/document-viewer.component.spec.ts` | desde que se fija el input `path` hasta el primer render del contenido del documento | < 1000 ms |

Los dobles de prueba responden de forma síncrona: miden el trabajo de navegador (creación, efectos, render), no la latencia de red ni el presupuesto de API (< 200 ms), que es otro. No se relaja ningún umbral: si una aserción no pasa, se investiga el componente o el servicio.
