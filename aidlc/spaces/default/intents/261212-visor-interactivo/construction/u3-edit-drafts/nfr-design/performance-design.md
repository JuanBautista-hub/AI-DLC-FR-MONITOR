# Performance Design — u3-edit-drafts

> Sources: U3 `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, and C1 in `contract-summary.md`.

## Design decisions

| Concern | Design | Rationale |
|---|---|---|
| Draft updates | Keep `ArtifactDraftService` root-scoped and in-memory, keyed by artifact path. Update local state on editor input; do not send network requests while typing. | Avoids network latency on keystrokes and preserves same-session drafts without a persistence layer. |
| Preview | Reuse `MarkdownRenderService` and render the current draft locally. Do not add a server render call or a second renderer. | Minimizes round trips and keeps preview behavior and sanitization consistent. |
| Save | Send one synchronous C1 PUT only after an explicit Save action, with the original `baseMtime` and current draft. | C1 detects concurrent writes with 409; no background traffic or duplicate writes. |
| Conflict/error | Do not auto-retry 403, 409, network failures, or other errors. Keep the draft and show explicit recovery actions. | Prevents repeated work and avoids silent overwrite. |
| Caching | Add no cache, prefetching, worker, CDN, or connection pool. | This is a local Angular UI with session memory and no measured editor latency threshold. |

## Performance boundary

The less-than-three-second section navigation requirement belongs to U2 and is not altered by U3. Inception set no numeric threshold for editor input or draft preview, so this design does not invent one. For representative Markdown, input and preview remain local operations and save latency is the existing C1 request latency.

## Applicability of other NFR inputs

`scalability-requirements.md`, `reliability-requirements.md`, and `observability-requirements.md` were not produced for this UI Unit by NFR Requirements. U3 introduces no service capacity, remote availability, or telemetry infrastructure; the applicable draft/error behavior is described in this design and `security-design.md`.

## Verification

- Verify typing and preview updates issue no HTTP request.
- Verify one explicit save issues one C1 request and success clears the draft.
- Verify 403/409/network failure issue no automatic second request and retain the draft.

## Upstream alignment

- U3 performance/security requirements and functional-spec WF1/WF3–WF5 define local editing, explicit save, and retained drafts.
- `contract-summary.md` C1 defines the synchronous PUT and `baseMtime` conflict check.
