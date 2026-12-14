# Security Design — u3-edit-drafts

> Sources: U3 `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `rules.md`, and C1/C3 in `contract-summary.md`.

## Trust boundaries and controls

| Boundary | Control |
|---|---|
| Markdown source to editor preview | Pass draft text through the existing `MarkdownRenderService` sanitization path. Never render raw HTML directly or use `bypassSecurityTrustHtml`. Treat file contents as untrusted data. |
| Angular UI to file API | Use only `ViewerDataService` C1/C3 operations. Preserve same-origin behavior, viewer token handling, and `baseMtime`; do not expose the token to editor state or logs. |
| User edit to protected artifact | Offer the editor only for Markdown whose GET response has `editable=true`; the server remains authoritative and rejects unauthorized PUTs with 403. UI gating is not a substitute for backend authorization. |
| Draft state to browser lifecycle | Keep content only in root-scoped in-memory `ArtifactDraftService`. Do not serialize drafts to localStorage, sessionStorage, URLs, or telemetry. Discard on page reload/close. |
| API failure to user | Normalize through `ViewerProblemError`; display a concise safe message without response dumps, stack traces, draft content, or credentials. Do not log draft content or token. |

## Save failure policy

- **403:** C1 does not distinguish a missing/invalid token from a protected path. Apply a uniform response: retain content and original `baseMtime`, keep it recoverable/copyable, and do not retry automatically. Require an explicit GET eligibility refresh; if `editable=false`, show read-only while retaining the draft for copying; if `editable=true`, allow another explicit Save, which again uses C1 token handling.
- **409:** retain content and `baseMtime`; offer copy or an explicitly confirmed reload from disk. Never force-save or retry with a refreshed `baseMtime`.
- **Network/other errors:** retain the draft, present a safe message, and require an explicit retry or copy action.

## Security scope

The application is local-only at `127.0.0.1:5600`, with no multi-user or remote hosting requirement. U3 adds no server endpoint, storage layer, encryption scheme, or dependency. The existing server-side path confinement and protected-file policy remain the write authorization controls; any future remote deployment or change to C1's 403 semantics requires fresh security review.

## Applicability of other NFR inputs

`scalability-requirements.md`, `reliability-requirements.md`, and `observability-requirements.md` were not produced for this UI Unit by NFR Requirements. U3's resilience is limited to preserving an in-memory draft across C1 failures; there is no separate server scaling, availability, logging, or tracing control to design.

## Verification

- Test that malicious Markdown remains inert in the editor preview.
- Test protected-path 403 and stale-version 409 paths preserve the draft and do not auto-retry.
- Verify draft contents and viewer tokens are absent from browser persistence and logs.

## Upstream alignment

- U3 `security-requirements.md` NFR2.1–NFR2.6 and functional-spec WF3–WF5 establish these controls.
- `rules.md` BR2.3–BR2.6/BR5.1 and C1/C3 in `contract-summary.md` preserve the existing ACL and API contract.
