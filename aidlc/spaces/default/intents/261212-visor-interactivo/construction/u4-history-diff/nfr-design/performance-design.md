# Performance Design — u4-history-diff

> Sources: U4 `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Design decisions

| Concern | Design | Rationale |
|---|---|---|
| History loading | `VersionHistoryClient` loads C2 once per selected artifact path while the Diff selection remains active; an explicit refresh replaces that result. No cross-request persistent cache. | Avoids repeating Git traversal during one selection without stale history across view changes. |
| Revision content | Fetch full content through C2b only for selected base/target revisions. First run `git cat-file -s <revision>:<path>` with a 1 KiB stdout/stderr cap; reject sizes above `config.maxFile` (512 KiB) with C2b's safe 400 Problem. Then run `git cat-file blob <revision>:<path>` with `shell=false`, collect stdout up to exactly `config.maxFile` bytes and stderr up to 64 KiB, and verify stdout length equals the reported blob size before decoding. Kill the child and discard buffered bytes on overflow. | Accepts an exact 512 KiB blob in full, bounds both process streams and preserves C2b's full-content contract. |
| Diff calculation | Use `diff` in-process against the two complete C2b strings. Count every logical line in the full ordered `DiffHunk.lines` arrays; hunk headers/UI separators are excluded. | Produces deterministic `totalLines` and a stable display cut point. |
| Diff presentation | If `totalLines <= 1,000`, render every line. If `totalLines > 1,000`, return/render exactly the first 1,000 logical lines, trimming the last visible hunk and dropping empty trailing hunks; set `truncated=true` and retain the full `totalLines`. | Implements Q2 without changing the full C2b content contract; the UI can accurately label the displayed prefix. |
| C2b result race | If a revision is no longer reachable after history load, show stale-history state and require explicit refresh. Do not fetch the current file as a substitute. | Preserves correctness rather than rendering a diff from mismatched snapshots. |

## Performance boundary

The selected 1,000-line cap is a presentation bound, not a latency SLO. The full diff is still calculated from both complete revision contents to compute the exact total. Inception left the history/diff baseline open; U4 establishes no additional response-time target or network cache.

## Verification

- Test exactly 1,000 logical output lines (`truncated=false`) and 1,001 (`truncated=true`, 1,000 shown, `totalLines=1001`).
- Test the cut through a hunk: last visible hunk contains only the remaining lines and no empty hunk follows.
- Test no C2b request occurs before a base/target selection.
- Test an exactly 512 KiB blob returns full content; a 512 KiB + 1 blob is rejected before content output with RFC 9457 400, never truncated. Test exact stdout length, the independent 64 KiB stderr cap, and overflow termination/discard.
- Test a stale C2b 404 never falls back to current document content.

## Upstream alignment

- U4 performance/security requirements NFR1.1–NFR2.6 and functional-spec WF1/WF3/WF4 define these boundaries.
- `contract-summary.md` C2/C2b define history/content response and repository access.
