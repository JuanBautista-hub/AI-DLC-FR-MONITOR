<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T04:18:14Z — Q6 fija la integración final como API HTTP más SSE dedicado; Q4 = B se interpreta junto con esta aclaración posterior, no como sustitución de la API. La topología utiliza el SSE existente para estado del intent y el stream nuevo solo para cambios de Pre-Construction.
- 2026-12-18T04:18:14Z — Se aplica la opción A de Q1: tres unidades por capacidad, cada una con sus propios límites. El alcance activo `refactor` declara `skeleton: off`, por lo que la primera unidad no es un walking skeleton.
- 2026-12-17T21:54:46Z — Q4 = B (SSE nuevo dedicado) contradecía el diseño de dominio; Q6 = A lo concilió manteniendo la API HTTP para leer/actualizar y añadiendo un stream SSE nuevo de Pre-Construction para notificar cambios.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T04:18:14Z — U3 depende de U2 y alcanza U1 transitivamente a través del servicio compartido. Se evita declarar una dependencia redundante directa con el backend, manteniendo explícita la topología mínima real.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
