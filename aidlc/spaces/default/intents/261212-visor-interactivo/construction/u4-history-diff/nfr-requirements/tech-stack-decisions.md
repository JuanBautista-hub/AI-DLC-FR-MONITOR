# Technology Stack Decisions — u4-history-diff

> Sources: U4 `functional-spec.md`, `rules.md`, inception `requirements.md`, `contract-summary.md` C2/C2b/C5, CodeKB `technology-stack.md`.

## Decisions

| Area | Decision | Rationale / constraint |
|---|---|---|
| Server | Use existing Express 5 + TypeScript server and Node's `child_process`/`path`/`fs` APIs. | Keeps C2/C2b inside the current local monolith; Git runs with argv arrays and no shell interpolation. |
| Git history | Invoke the installed Git CLI against the existing workspace repository. | Git is already the version source of truth for AI-DLC artifacts; no database or history index is added. |
| Diff algorithm | Add npm package `diff` (MIT license) for deterministic line-diff calculation. | Satisfies FR5.3; the dependency is limited to U4's `DiffEngine`. |
| Angular client | Use existing Angular 20 standalone components, TypeScript and HTTP stack for `VersionHistoryClient` and the Diff tab. | Matches the established application and shared component boundaries. |
| Models | Extend U4-owned `DiffResult` with `truncated` and `totalLines`; preserve existing `VersionInfo`/`ArtifactMeta`/`DiffHunk` fields and ignore unknown additive C5 fields in other consumers. | The UI needs to identify the 1,000-line partial-display outcome without changing C2/C2b HTTP response contracts. |
| Persistence/infrastructure | No history database, remote service, cache tier, or deployable infrastructure. | Local-only workspace; Git remains authoritative. |

## Compatibility and quality

- Keep C2/C2b request and response shapes from `contract-summary.md`; additions require coordination if they alter a declared shape.
- Preserve the `aidlc/` path confinement, local runtime and RFC 9457 error handling.
- U4 adds server and Angular tests; the project-wide Angular/server 80% coverage, lint and formatting gates remain global Build and Test/CI checks.

## Upstream alignment

- U4 `functional-spec.md` and `rules.md` define C2/C2b, safe Git access, DiffEngine and truncation behavior.
- `requirements.md` FR5.3 requires a permissively licensed diff library and NFR5 keeps the deployment local.
- `technology-stack.md` records the existing Express/Angular versions and Git workflow; `contract-summary.md` assigns model ownership to U4.
