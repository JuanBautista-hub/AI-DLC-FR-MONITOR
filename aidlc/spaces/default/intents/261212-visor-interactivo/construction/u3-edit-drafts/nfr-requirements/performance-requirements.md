# Performance Requirements — u3-edit-drafts

> Sources: `functional-spec.md`, `rules.md`, inception `requirements.md`, C1 in `contract-summary.md`, CodeKB `technology-stack.md`.

## Applicable targets

| ID | Requirement | Verification |
|---|---|---|
| NFR1 | Not applicable to U3: the less-than-three-second target is for locating/navigating to sections via the outline, implemented by U2. | U2 owns the section index; U3 does not implement navigation. |

## Not applicable

- NFR1's less-than-three-second section navigation target belongs to U2's outline/index behavior; U3 does not implement section lookup or navigation. U3 does not change that target.
- Inception's load-time and diff-render baseline remains an open question for the units that implement loading and diff; it does not establish an editor latency target.

## Constraints

- The editor performs no network request while typing; edits update in-memory state and preview locally.
- Save remains one synchronous C1 request per explicit action, carrying the current draft and original `baseMtime`; 403/409 never trigger a second request automatically.
- Saving uses existing `ViewerDataService.saveDocument` and C1; no new endpoint, cache, or client dependency is introduced.

## Upstream alignment

- U3 `functional-spec.md` WF1/WF3 and BR2.5: session-local edits and explicit save.
- U3 `rules.md` BR2.4/BR2.5: one draft per path; no autosave.
- `requirements.md` NFR1: U3 does not implement the outline navigation covered by its measured target.
- `contract-summary.md` C1: synchronous PUT with `baseMtime` and token.
- `technology-stack.md`: Angular 20, TypeScript, existing Angular HTTP stack.
