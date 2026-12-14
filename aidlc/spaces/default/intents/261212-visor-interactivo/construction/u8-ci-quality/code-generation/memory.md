<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-12T17:50:36Z — el primer verificador buscó LCOV sin configurar su emisor; se añadió `karma.conf.cjs` y `angular.json` para emitir LCOV y aplicar el umbral Angular de 80%.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-12T17:50:36Z — se conservó el builder `@angular/build:karma` y se configuraron los plugins Jasmine/Karma con sus reporters, en vez de cambiar de runner; así se fija la cobertura sin introducir dependencias.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
