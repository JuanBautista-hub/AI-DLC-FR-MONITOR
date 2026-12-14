# Technology Stack Decisions — u3-edit-drafts

> Sources: `functional-spec.md`, `rules.md`, inception `requirements.md`, `contract-summary.md`, CodeKB `technology-stack.md`.

## Decisions

| Area | Decision | Rationale / constraint |
|---|---|---|
| UI framework | Use existing Angular 20 standalone components and TypeScript. | Required by project practice and the existing application; no alternate frontend is introduced. |
| Draft state | Implement `ArtifactDraftService` as an Angular root-scoped service using the project's existing signals/state conventions and an in-memory map keyed by path. | Matches U3 ownership; survives view changes within the application session and is discarded on reload. |
| File I/O | Use existing `ViewerDataService` for C3 reads and C1 writes. | Preserves ACL, token, `baseMtime`, and RFC 9457 error normalization; no server or `aidlc` changes. |
| Preview | Reuse `MarkdownRenderService` for sanitized preview rendering. | Avoids a second Markdown renderer and keeps the security boundary consistent with U1/U2. |
| Styling | Use existing Tailwind CSS 4 tokens/utilities and Angular component styles. | Consistent with the established workspace stack and design system. |
| Persistence | No database, browser storage, or draft persistence dependency. | Drafts are explicitly session-memory-only; only explicit C1 save writes the artifact. |
| New packages | None. | Existing Angular, RxJS/HTTP, renderer, and clipboard/browser APIs cover U3. |

## Compatibility and quality

- **NFR3.1**: All editor controls, including Save, copy, reload, and permission refresh, are keyboard-operable.
- **NFR3.2**: Opening/closing the editor and error/conflict actions preserve a visible, predictable keyboard focus; focus is moved into the editor on open and returned to the invoking control on close.
- **NFR3.3**: Editor text and controls retain the required minimum 4.5:1 text contrast and a visible focus indicator.
- **NFR3.4**: Use semantic buttons and a status/live region to announce saving, unsaved changes, conflict, and save errors.
- **NFR4.1**: U3 supplies unit/behavior tests for draft ownership, explicit saves, conflict/error retention, and editor accessibility; the project-wide 80% Angular and server coverage floor is enforced in CI, not as a per-unit percentage. U8 owns the CI pipeline.
- **NFR5.1**: Implement with Angular 20 and the existing TypeScript application.
- **NFR5.2**: Use Tailwind CSS 4 and existing project styles.
- **NFR5.3**: Preserve local-only execution at `127.0.0.1:5600`; no remote hosting or extra service is introduced.
- **NFR5.4**: Preserve desktop-first usability at the existing approximate 1024 px minimum viewport.
- **NFR6.1**: Present clear, non-empty state feedback for editing, saving, unsaved changes, conflict, read-only eligibility, and save error.
- **NFR6.2**: Convert C1 Problem responses to user-facing messages without exposing raw server internals; retain enough context to copy or recover a draft.

## Upstream alignment

- U3 `functional-spec.md` and `rules.md` specify the draft owner, API contract, and preview behavior.
- `requirements.md` FR2/FR5 and NFR4/NFR5 define Angular, Tailwind, local runtime, test, and compatibility constraints.
- `contract-summary.md` C1/C3 are consumed as-is; C5 assigns `Draft` ownership to U3.
- `technology-stack.md` records exact installed versions and existing test/format tools.
