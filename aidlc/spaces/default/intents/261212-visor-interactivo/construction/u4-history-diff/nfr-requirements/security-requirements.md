# Security Requirements — u4-history-diff

> Sources: U4 `functional-spec.md`, `rules.md`, inception `requirements.md`, C2/C2b in `contract-summary.md`, CodeKB `technology-stack.md`.

## Requirements

| ID | Requirement | Verification |
|---|---|---|
| NFR2.1 | Only regular Markdown artifact files beneath the canonical `aidlc/` root may be queried; validate both normalized and resolved paths, including symlinks. | Tests reject absolute paths, `..`, encoded traversal, non-Markdown types, and symlinks that escape the root before Git is called. |
| NFR2.2 | Accept C2b revisions only as full commit hashes that are reachable in the requested path's history and contain that path. | Tests reject malformed hashes, unrelated-path commits, and revisions absent from that path's history. |
| NFR2.3 | Invoke Git using process arguments (no shell interpolation); pass the untrusted path only after `--`. | Tests cover paths beginning with `-` and confirm no shell is used. |
| NFR2.4 | Distinguish missing files/revisions from existing untracked files: missing resources return 404; an existing path with no history returns empty versions per Q1. | Handler tests verify 404 vs `200` with `versions: []`. |
| NFR2.5 | Return safe RFC 9457 Problem responses for invalid paths/revisions or unexpected Git failures; do not expose absolute filesystem paths, command lines, stack traces, or environment data. | Tests assert status/Problem shape and that details omit internal paths/secrets. |
| NFR2.6 | Preserve same-origin/local API controls and do not modify C1 write authorization. U4 also verifies protected C1 paths still return 403 before disk changes. | Extend `server/tests/files-save.test.js` to cover `memory.md`, `aidlc-state.md`, and `audit/` content preservation while retaining the existing handler. |

## Threat considerations

- Path traversal or Git option injection could expose repository content outside the allowed artifact; canonical containment and argv separation prevent it.
- A caller could supply a valid commit from another file; path-specific history membership and C2b path checks prevent cross-artifact content reads.
- Git being absent/unavailable or repository corruption is an operational failure, not proof that a file has no history; report a safe server error rather than silently returning empty history.
- Version lists, commit messages, and artifact contents are untrusted text. Render them as text/sanitized Markdown and never interpret them as HTML or instructions.

## Cross-cutting requirements

| ID | Requirement | Verification |
|---|---|---|
| NFR3.1 | The Diff tab and base/target selectors are keyboard-operable with visible focus and text contrast of at least 4.5:1. | Accessibility tests assert keyboard operation, focus visibility and token contrast. |
| NFR3.2 | Announce loading, no-history, missing artifact/revision, no-differences, truncated result and errors with accessible status/alert semantics; additions/removals are distinguishable by text as well as color. | Component tests assert roles/live-region text and non-color change labels. |
| NFR4.1 | U4 code and tests follow ESLint/Prettier and contribute to the project-wide 80% Angular/server line-coverage floor; no per-Unit percentage is introduced. | U4 tests run in the scoped suite; the complete coverage/lint/format gates remain Build and Test/CI responsibilities. |
| NFR5.1 | Use the existing Angular 20 + TypeScript UI and Express 5 + Node server. | Build/type-check using the existing project configuration. |
| NFR5.2 | Preserve the local-only host `127.0.0.1:5600`; do not add remote hosting or an infrastructure dependency. | Verify no deployment or infrastructure config is added. |
| NFR5.3 | Keep the Diff UI usable at the existing desktop-first minimum viewport of approximately 1024 px. | Component/layout test at the supported minimum viewport. |

## Upstream alignment

- U4 `functional-spec.md` WF1–WF4 and `rules.md` BR4.1/BR4.2/BR4.5/BR5.1 define boundaries and error behavior.
- `requirements.md` NFR2 and FR5.1 require path confinement and RFC 9457; `contract-summary.md` C2/C2b pins the API response shape.
- AC5.1.2 stays on existing C1; the U4 regression verifies the provider without changing its API or implementation.
