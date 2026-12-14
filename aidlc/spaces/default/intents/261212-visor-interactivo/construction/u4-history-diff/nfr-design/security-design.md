# Security Design — u4-history-diff

> Sources: U4 `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` C1/C2/C2b/C3.

## Trust boundaries and controls

| Boundary | Control |
|---|---|
| HTTP query to Git path | Parse a relative path under `aidlc/`; reject absolute paths, `..`, encoded traversal, unsupported extensions and non-regular files. Resolve canonical path and verify it remains within the canonical `aidlc/` root. |
| Handler to Git process | Use Node `spawn` with executable and argv separated and `shell=false`; validate revision hash/path first. `git cat-file -s <revision>:<path>` uses 1 KiB stdout/stderr caps. After checking size against `config.maxFile` (512 KiB), `git cat-file blob <revision>:<path>` uses a stdout byte counter capped at exactly 512 KiB and a separate stderr counter capped at 64 KiB; on overflow kill the child and discard buffered output. Accept content only when exit code is zero and stdout byte length equals the blob size. |
| Revision selection to C2b | Validate each `(path, revision)` against commits containing that exact path from HEAD and require the path to exist at that revision. C2b never returns arbitrary commit objects or another path's content. |
| Git error to API client | Map invalid input to 400 and absent artifact/revision to 404 Problem Details. Distinguish an existing untracked file (200 with empty history) from missing repo (branch null/empty history) and unexpected Git execution/corruption (safe 500 problem). |
| Historical Markdown to Diff UI | Treat content and commit messages as untrusted text; diff lines render as text, not injected HTML or executable markup. |
| C1 write security | Keep `/api/file` authorization and protected-file policy untouched. The C1 regression test verifies protected paths return 403 before changing disk; U3 retains the client draft. |

## Threat model

- A crafted path must not escape the workspace root or become a Git option; normalization, canonical containment and argv separation are applied on both C2 and C2b.
- A valid commit hash from a different file is not sufficient to read it: the handler checks path-specific history and path existence at the revision.
- C2b returns full content only when the Git blob is at most 512 KiB. A larger blob is rejected as an unsupported revision input with the contract's 400 Problem response before content retrieval; never truncate the C2b payload to make a diff appear complete. A stream overflow or size mismatch discards buffered bytes and returns a safe 500 problem.
- If a commit disappears between C2 and C2b, return 404 and let the UI refresh history; never silently compare current content instead.
- Error responses and logs must not include absolute paths, raw Git stderr, stack traces, artifact content, or secrets. Logs may include the normalized workspace-relative path and error category.
- Existing/untracked artifacts are not an authorization bypass: they produce no version entries; file access remains limited to allowed Markdown paths under `aidlc/`.

## No new trust store

The service reads Git history and contents from the existing local repository. It adds no database, token store, encryption scheme, background worker, or AI-DLC engine integration. Same-origin/local API controls remain in the existing server.

## Verification

- Test path traversal, encoded traversal, symlink escape, malformed hash, wrong-path commit, and revision disappearance.
- Test missing-file 404 separately from an existing untracked file's 200 empty history and an unexpected Git failure's sanitized 500.
- Verify a diff with HTML/script text renders inert and is not passed through unsafe HTML insertion.
- Run protected-file C1 regression tests and assert disk content is unchanged after 403.

## Upstream alignment

- U4 security requirements NFR2.1–NFR2.6 and functional-spec WF1–WF4 establish these controls.
- `rules.md` BR4.1/BR4.2/BR4.5/BR5.1 and `contract-summary.md` C1/C2/C2b/C3 preserve authorization, path and Problem contracts.
