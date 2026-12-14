# Logical Components — u3-edit-drafts

> Sources: U3 `functional-spec.md`, `security-requirements.md`, `tech-stack-decisions.md`, and `components.md`; C1/C3 in `contract-summary.md`.

## Component inventory

| Component | Responsibility | State / boundary | Failure domain |
|---|---|---|---|
| `WorkspaceViewComponent` | Owns the document-level Editar control; selects editor visibility and passes path/document baseline and editability. | Angular view state; no durable draft ownership. | View lifecycle only; changing path hides the editor but does not clear drafts. |
| `EditorPanelComponent` | Edits source, renders the current draft preview, submits explicit saves, and presents conflict/error recovery. | UI state for current path; does not own the draft Map. | A save failure affects the current save operation; the draft remains recoverable. |
| `ArtifactDraftService` | Sole owner of drafts by path for the current application session. | Root-scoped in-memory map; no browser storage or server persistence. | Page reload clears the session drafts; one path's draft cannot overwrite another's. |
| `ViewerDataService` | Existing ACL for GET/PUT and normalization of API errors. | C3 reads and C1 writes; server remains authoritative. | HTTP/token/path failures surface to the editor without clearing a draft. |
| `MarkdownRenderService` | Existing safe Markdown renderer for draft preview. | Pure UI rendering boundary; accepts untrusted draft text. | Invalid rendering may show an error/empty preview; it must not execute source HTML. |

## Interactions and isolation

1. `WorkspaceViewComponent` opens `EditorPanelComponent` only when the active Markdown document is editable.
2. `EditorPanelComponent` reads/writes its path's draft through `ArtifactDraftService` and renders preview via `MarkdownRenderService`.
3. Save calls `ViewerDataService.saveDocument` once with current content and the original `baseMtime`; C1 handles token, path authorization, and conflict detection.
4. A 403, 409, or transient failure changes only the editor's status and draft error; `ArtifactDraftService` retains the content. Explicit copy/reload actions stay in the UI boundary.
5. U5's block action is an additional entry point to the same editor, not a second draft owner or a second save path.

## Resilience, scale, and operations

U3 is a client-side feature in the existing local application. It adds no deployable service, queue, database, shared remote resource, or multi-user workload. Circuit breakers, horizontal scaling, server observability infrastructure, and service-level availability targets do not apply. The UI degrades safely to read-only when eligibility is false and keeps local drafts accessible after save failures.

`scalability-requirements.md`, `reliability-requirements.md`, and `observability-requirements.md` were not produced for this UI Unit by NFR Requirements, so this design does not invent service-level targets or infrastructure for them.

## Upstream alignment

- U3 `functional-spec.md` and NFR requirements define draft ownership, explicit saves, safe preview, and recoverable errors.
- `components.md` owns the component catalogue; this file specializes U3 boundaries without changing shared component ownership.
- `contract-summary.md` C1/C3 define the existing API and ACL boundary; U3 adds no server contract.
