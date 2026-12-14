<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-12T19:32:52Z — `ViewerDataService` ya contiene un Map de borradores además de IO; para respetar el ownership aprobado, U3 trasladará ese estado a `ArtifactDraftService` y dejará `ViewerDataService` como ACL/API.
- 2026-12-12T19:32:52Z — en 409 se preserva el borrador y se ofrece copiarlo o recargar el disco explícitamente; no se añade un “force save” porque C1 solo permite `baseMtime` optimista y el backend conserva su protección.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
