<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-12T21:36:29Z — NFR3 accessibility, NFR4 global test/quality, and NFR5 compatibility are captured as cross-cutting requirements because the stage has no dedicated artifact for those categories. U4 does not invent a scalability target; the global 80% coverage floor remains suite-wide.
- 2026-12-12T21:30:25Z — U4 takes the Q2 1,000-line presentation cap as its measurable performance bound, while leaving history/diff latency without a numeric SLO because the inception baseline remains open. Accessibility, global quality, local compatibility and UI state feedback are carried as detailed NFRs; no service scaling requirement applies to this local feature.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
