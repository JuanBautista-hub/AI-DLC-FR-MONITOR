<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-12T20:46:19Z — `.gitignore` excludes AI-DLC runtime paths such as per-intent `.aidlc-engine/` and runtime graphs, so Git history does not cover every path beneath `aidlc/`. C2 leaves the no-history behavior for existing files open; resolve whether U4 should return an empty history with a clear UI notice or treat it as an error before defining the contract implementation.
- 2026-12-12T20:52:27Z — The person chose an empty history for an existing file with no Git revisions: return its metadata with `versions: []` and show “Sin historial Git disponible” in the UI. This keeps missing-file errors distinct from existing-but-untracked files.
- 2026-12-12T21:15:19Z — The person chose to calculate the complete diff and display at most the first 1,000 output lines, with a visible partial-result notice and the total line count. Historical C2b content remains complete; the limit applies only to display.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions

<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
