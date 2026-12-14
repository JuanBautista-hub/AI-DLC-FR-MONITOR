# Reliability Requirements — u4-history-diff

> Sources: U4 `functional-spec.md`, `rules.md`, inception `requirements.md`, C2/C2b in `contract-summary.md`, CodeKB `technology-stack.md`.

## Requirements

No dedicated inception reliability NFR applies to this local read-only service. The functional acceptance behavior still requires the following recoverable outcomes:

| Behavior | Handling | Verification |
|---|---|---|
| History or diff request fails | Keep Preview/Raw usable and present the corresponding loading/empty/missing/truncated/error state. | Component tests cover each state; a missing target never throws or blanks the document. |
| No Git repo vs existing untracked file vs missing file | First two return metadata with `branch=null` or the current branch and empty versions; a missing file returns 404; unexpected Git failures return safe RFC 9457. | Handler tests exercise each branch. |
| Revision disappears between C2 and C2b | Stop comparison, show a refresh notice, and do not substitute current content or present a partial comparison. | Test C2b 404 after successful C2. |
| Path is renamed | History is limited to the exact current path; prior-path identity is not followed automatically. | Test a rename boundary. |

## Recovery behavior

No automatic retries are added for invalid paths, missing revisions, or Git failures. A user can retry a safe error explicitly; a refreshed history replaces stale selections. No replica, backup, failover, RPO, or RTO requirement applies to this local read-only history feature.

## Upstream alignment

- U4 `functional-spec.md` WF1–WF4 and `rules.md` BR4.2–BR4.5 define no-history, missing-artifact and stale-revision recovery.
- `requirements.md` NFR6 defines explicit UI state feedback; `contract-summary.md` C2/C2b defines expected 400/404/500 outcomes.
- `technology-stack.md` records the local workspace and existing server process.
