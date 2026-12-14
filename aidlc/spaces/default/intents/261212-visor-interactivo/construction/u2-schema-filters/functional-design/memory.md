<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-12T18:00:44Z — al activar ambos filtros se aplica intersección (AND), siguiendo la recomendación elegida para continuar; cada filtro sigue siendo independiente y puede desactivarse.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-12T18:09:28Z — la primera revisión detectó que el diseño dejaba abiertas delimitación de marcas inválidas, mapeo a nodos renderizados e identidad por revisión. Se añadieron reglas de extracción, rangos de línea, wrapper trusted de AST y un contador monotónico por contenido/path.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-12T18:00:44Z — el contador suma todas las marcas `INVARIANT` detectadas, válidas e inválidas; la validación las separa y añade línea/motivo sin ocultar las que requieren corrección.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
