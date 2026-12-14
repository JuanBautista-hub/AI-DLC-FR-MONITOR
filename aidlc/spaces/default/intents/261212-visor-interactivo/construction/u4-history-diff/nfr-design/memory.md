<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-13T00:30:21Z — Oversized revisions are measured before content retrieval and rejected without partial C2b payloads; exact-size blobs are read under explicit stdout/stderr bounds. The Diff UI uses textual hunk labels and a theme-token contrast check for NFR3.
- 2026-12-12T21:56:09Z — The selected 512 KiB revision bound is enforced before content retrieval: measure the Git blob with `git cat-file -s`, return a safe RFC 9457 400 for oversized revisions, and never truncate C2b content. The 1,000-line policy applies only to the Diff display.
- 2026-12-12T21:49:53Z — NFR design uses the explicit two-path comparison contract from U7, validates each revision against its own path, preserves full C2b content, and truncates only rendered diff output to 1,000 logical lines with `truncated`/`totalLines` signaling. Local Git failure states remain distinct from an existing untracked file.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
