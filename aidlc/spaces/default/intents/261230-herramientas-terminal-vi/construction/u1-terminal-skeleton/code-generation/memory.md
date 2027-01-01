<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T14:44:09Z — Reparación de la verificación del esqueleto: `npm run format:check:all` falló por finales de línea CRLF del checkout Windows frente a `endOfLine: lf` y una diferencia de estilo en `src/app/app.routes.ts` (archivo ajeno a la unidad); por indicación de la persona se ejecutó `npm run format:all`, que normalizó finales de línea en el árbol de trabajo y reformateó solo `src/app/app.routes.ts`; la verificación completa volvió a ejecutarse y pasó (exit 0).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
