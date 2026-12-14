# Reliability Design — u4-history-diff

> Sources: U4 `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` C2/C2b.

## Failure behavior

| Failure | Handler/client behavior | User-visible state |
|---|---|---|
| Existing untracked artifact | C2 returns 200, derived metadata, empty versions; branch is current or null outside Git. | `empty`: “Sin historial Git disponible”; document remains available. |
| No Git repository | Derive metadata from path; branch null; return empty versions. | Same no-history state, not a missing-file error. |
| Artifact absent | C2 returns 404 RFC 9457. | `missing`: safe message; Preview/Raw stay available if already loaded. |
| Invalid path/type/revision | Return 400 RFC 9457 without running unsafe Git operations. | `error`: safe validation message. |
| Revision absent or no longer available for that path | C2b returns 404 RFC 9457; discard this compare result. | `stale`: “La revisión ya no está disponible; actualiza el historial”. |
| Revision blob exceeds 512 KiB | Measure blob size with `git cat-file -s` before reading; C2b returns 400 RFC 9457 without a partial content body. | `error`: “La versión supera el límite de lectura y no se puede comparar”; retain Preview/Raw. |
| Git executable failure, timeout or corrupt repository | Return safe 500 RFC 9457; do not relabel as empty history. | `error`: retry history explicitly; preserve other workspace tabs. |
| Diff computation/response failure | Retain selected version IDs; do not show a partial result as complete. | `error`: retry after refreshing history/content. |

## Resilience choices

- No automatic retries or circuit breaker are needed for the local Git process. The UI offers a deliberate retry after a safe error.
- Keep failure scope to the History/Diff tab; preserve the current document and Preview/Raw modes.
- Empty history and partial diff are successful but distinct results; they are never reported as API errors.
- A truncated diff preserves full C2b content and carries `truncated` plus `totalLines`, so partial display cannot be mistaken for a complete comparison.

## Upstream alignment

- U4 `reliability-requirements.md` NFR4.1–NFR4.4 and `functional-spec.md` WF1–WF4 define the failure cases.
- U4 `security-requirements.md`, `scalability-requirements.md`, `performance-requirements.md`, `observability-requirements.md` and `tech-stack-decisions.md` constrain the response/recovery strategy to the local, path-scoped feature.
- `rules.md` BR4.2/BR4.4/BR4.5 define empty history, stale content and missing stage artifact behavior.
- C2/C2b in `contract-summary.md` define Problem response codes and content retrieval.
