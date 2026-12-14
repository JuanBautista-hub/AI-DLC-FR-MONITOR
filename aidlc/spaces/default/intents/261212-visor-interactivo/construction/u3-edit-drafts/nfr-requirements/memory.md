<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-12T19:54:34Z — NFR1's measured section-navigation target does not apply to U3; the feature is owned by U2. Existing requirements establish no numeric editor-latency threshold, so the NFR design keeps editing local and saves only on explicit action without inventing a target.
- 2026-12-12T19:54:34Z — NFR2's C1 403 response intentionally remains ambiguous between authorization/token and protected-path causes. U3's uniform response preserves the draft and `baseMtime`, then requires an explicit eligibility refresh before saving again.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
