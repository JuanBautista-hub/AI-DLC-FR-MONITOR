<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-15T01:11:01Z — Build and Test found NFR6.3 without an implementing Unit; the approved functional specification assigns SSE refresh failures to a `partial` view state. The loop-back fix adds this behavior to the workspace Unit and validates the failure path without changing the backend contract.
- 2026-12-15T01:19:00Z — El evento SSE real `change` es una invalidación global pathless, así que provoca la recarga únicamente del documento activo. En un refresco fallido la vista conserva su contenido y la selección de modo, y solo cambia a `partial` con un aviso accesible.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
