# Performance Requirements — u4-history-diff

> Sources: U4 `functional-spec.md`, `rules.md`, inception `requirements.md`, C2/C2b in `contract-summary.md`, CodeKB `technology-stack.md`, Q2 in `functional-design-questions.md`.

## Requirements

| ID | Requirement | Verification |
|---|---|---|
| NFR1.1 | The Diff UI renders no more than 1,000 logical diff lines per result. Count each line in the full ordered `DiffHunk.lines` arrays once; hunk headers and UI separators are not counted. `totalLines` is that full count. If it exceeds 1,000, set `truncated=true`, return the first 1,000 logical lines, trim the final visible hunk to the remaining line count, omit empty trailing hunks, and announce that the result is partial. C2b content itself is never truncated. | A 1,001-line diff reports `totalLines=1001`, displays 1,000 lines, and marks truncated; a diff of exactly 1,000 lines displays all lines with `truncated=false`. Verify a hunk split at the limit and that no empty hunk is emitted. |

No history/diff latency SLO is introduced: the inception baseline remains open for measurement with a reference artifact.

## Performance boundaries

- History is limited to the current textual Markdown path; return versions newest first and do not fetch content until a comparison is requested.
- C2b returns complete revision content within the existing 512 KiB text-file limit in `server/infra/config.ts`; the 1,000-line cap applies only to rendered diff output.
- Reuse one C2 history response per selected path while the selection remains active; refresh explicitly after a stale/missing revision response. No cross-request persistent cache is added.
- `npm` package `diff` calculates changes locally from the two fetched revision contents; the frontend does not request a server-computed diff.

## Upstream alignment

- U4 `functional-spec.md` WF1/WF3/WF4 and `rules.md` BR4.3/BR4.4 define history and comparison.
- `requirements.md` NFR1 leaves history/diff latency baseline open; Q2 sets the observable 1,000-line display limit.
- `contract-summary.md` C2/C2b defines version/content retrieval; `technology-stack.md` defines the local Node/Angular stack.
