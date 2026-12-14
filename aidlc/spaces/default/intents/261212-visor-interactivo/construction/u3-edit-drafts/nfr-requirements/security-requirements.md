# Security Requirements — u3-edit-drafts

> Sources: `functional-spec.md`, `rules.md`, inception `requirements.md`, C1/C3 in `contract-summary.md`, CodeKB `technology-stack.md`.

## Requirements

| ID | Requirement | Verification |
|---|---|---|
| NFR2.1 | Treat GET's `editable` and `kind` as the UI eligibility signal. The editor is offered only for Markdown with `editable=true`; this is a usability boundary, not an authorization boundary. The server remains authoritative on PUT. | Test editable and protected documents, including a direct attempted save rejected by the existing backend. |
| NFR2.2 | Save only through existing `ViewerDataService.saveDocument`/C1 with its same-origin viewer token and original `baseMtime`. U3 adds no write endpoint, authorization bypass, or force-save path. | Verify the service call uses the C1 contract; a 403/409 never reports success or clears the draft. |
| NFR2.3 | Keep drafts in the root-scoped in-memory `ArtifactDraftService` only. Do not write drafts or tokens to localStorage, sessionStorage, URLs, or logs. | Inspect storage/network behavior and test that drafts disappear on page reload while remaining available during the session. |
| NFR2.4 | Render the editor preview through the existing sanitized `MarkdownRenderService`; treat Markdown as untrusted input and do not use `bypassSecurityTrustHtml` or direct unsanitized HTML insertion. | Security-focused render test with script/event-handler HTML confirms it is inert. |
| NFR2.5 | On 403 or other save failure, preserve draft content and `baseMtime`, show a safe user-facing error, and never include secrets, raw stack traces, or server internals. For 403, require an explicit permission refresh before re-enabling Save. | Tests assert retained draft, no automatic retry, and sanitized error presentation. |
| NFR2.6 | Keep path validation, intent-root confinement, and protected-file policy in the existing server/ACL. The client must not construct an alternate path or treat a hidden/disabled button as security enforcement. | Verify all file operations use the existing path-aware `ViewerDataService` and backend response. |

## Threat considerations

- Malicious Markdown can attempt script execution in preview; the existing sanitized renderer remains mandatory.
- A stale or invalid token and a path that is no longer editable both produce C1 403. U3 applies one safe response to either: preserve the draft, disclose no internals, and require an explicit eligibility refresh before another save.
- A concurrent file edit is handled as 409, retaining the draft and original `baseMtime`; U3 never silently overwrites it.
- There is no multi-user or remote deployment requirement. Local-only operation does not replace the server's authorization checks.

## Upstream alignment

- U3 `functional-spec.md` WF3–WF5 and `rules.md` BR2.3–BR2.6/BR5.1 define editability, token, conflict, and error handling.
- `requirements.md` NFR2 and FR5.1 define sanitized Markdown, path confinement, RFC 9457 errors, and protected files.
- `contract-summary.md` C1/C3 define the existing GET/PUT contract; C1 is consumed without modification.
- `technology-stack.md` confirms the existing Angular 20/TypeScript stack and no need for a new security dependency.
