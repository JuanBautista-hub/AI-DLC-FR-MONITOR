# Logical Components — u4-history-diff

> Sources: U4 `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, domain `components.md`, C2/C2b/C5 in `contract-summary.md`.

## Component inventory

| Component | Responsibility | State / boundary | Failure domain |
|---|---|---|---|
| `ArtifactHistoryHandler` | Own C2/C2b routes, validate paths/revisions, query Git and map to C2/C2b/Problem responses. | Server-side stateless boundary; accepts explicit relative `path` and `revision`. | Git/path failure affects one history/content request; no effect on file editing C1 or the rest of the app. |
| `VersionHistoryClient` | Fetch C2 history and C2b content for selected revision/path pairs. | Angular API adapter; records history by path for the current selection. | HTTP/Problem failures become safe History/Diff UI states. |
| `DiffEngine` | Validate selected revisions against their own path histories, compare full contents, map changes to hunks, count full logical output lines, cap visible output at 1,000. | Pure computation over two `(path, revision, content)` values; returns `DiffResult` including `truncated` and `totalLines`. | A bad/stale revision fails the current comparison; no current-file fallback. |
| `ContentViewComponent` (U1 extended by U4) | Own the Diff tab surface and render hunk lines plus empty/missing/stale/truncated/error state. | View state only; consumes explicit base and target paths/versions from U7. | Diff failure does not replace Preview/Raw or blank the document. |
| `ToolsPanelComponent` (U7) | Resolve a selected stage's artifact path and emit base/target selection. | Cross-Unit interface: `{basePath, baseVersion, targetPath, targetVersion}`. | Missing target path becomes an explicit Diff `missing` state. |
| `ViewerDataService` (existing) | Continue C3 current-document reads. | Existing ACL; not responsible for C2 history metadata or C2b revision content. | Existing read behavior unchanged. |

## Interaction and dependencies

1. U7 sends explicit base/target artifact paths and version IDs to the U4-owned Diff surface.
2. `DiffEngine` checks each version against the history for its own path before requesting content.
3. `VersionHistoryClient` fetches each full C2b response; `DiffEngine` computes the complete diff and returns a capped presentation result.
4. `ArtifactHistoryHandler` validates each path and revision and reads Git; it owns no durable state and never writes the repository.
5. `ContentViewComponent` presents statuses and keeps the existing document view available on failure.

## Failure domains and scale

The feature adds no deployable component or shared data store. Git subprocess, C2/C2b and the Diff tab are isolated behind the current local Express process and Angular client. The single-user local scope has no remote scaling/availability assumptions. The Diff presentation cap and statuses are explicit, and only the handler communicates with Git.

## Cross-cutting design mappings

| Requirement | Design mapping |
|---|---|
| NFR3.1 | Use native selector/buttons and keyboard focus; Diff text uses `--color-ink` on `--color-panel` in both themes. A contrast test computes WCAG relative luminance from the actual light/dark token values and asserts at least 4.5:1. |
| NFR3.2 | Before each hunk, render a visible text label by type: `Añadidas`, `Eliminadas`, or `Contexto`; line prefixes and color are supplemental. Component tests assert all three labels and live/status announcements. |
| NFR4.1 | Add U4 Angular and server unit/integration tests; include them in the existing global full-suite 80% line-coverage and lint/format CI gate. No per-Unit threshold. |
| NFR5.1 | Keep the current Angular 20 client and Express 5/TypeScript server in the same `aidlc-viewer` artifact. |
| NFR5.2 | The handler runs in the existing local process at `127.0.0.1:5600`; no remote service or infrastructure resource. |
| NFR5.3 | The selector and Diff view remain usable in the desktop-first 1024 px minimum viewport. |
| NFR6.1 | `ContentViewComponent` exposes loading, empty, missing, stale, truncated and error states. |
| NFR6.2 | `ArtifactHistoryHandler` logs sanitized unexpected Git failures with relative path/category; no content or secrets. |

## Upstream alignment

- `components.md` assigns `ArtifactHistoryHandler`, `VersionHistoryClient`, and `DiffEngine` to U4; `ContentViewComponent` remains U1-owned and U4 extends its Diff tab.
- U4 NFR requirements and `functional-spec.md` define the component controls and failure semantics.
- C2/C2b/C5 in `contract-summary.md` define API and model boundaries.
