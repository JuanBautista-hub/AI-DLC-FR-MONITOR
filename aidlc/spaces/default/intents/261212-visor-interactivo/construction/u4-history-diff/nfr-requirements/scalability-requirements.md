# Scalability Requirements — u4-history-diff

> Sources: U4 `functional-spec.md`, `rules.md`, inception `requirements.md`, C2/C2b in `contract-summary.md`, CodeKB `technology-stack.md`.

## Requirements

No dedicated inception scalability target applies to this Unit. It is a single-user, local monolith with no multi-user or remote workload. U4 adds no index store, shared cache, queue, or horizontally scaled service; its input/output bounds are in `performance-requirements.md`, not a scale target.

## Capacity context

U4 runs inside the existing single-user local Express + Angular monolith. There is no multi-user concurrency, remote hosting, or growth target in the inception requirements. Git remains the version source; U4 introduces no index or persistent history store.

## Upstream alignment

- U4 `functional-spec.md` WF1–WF4 and `rules.md` BR4.2–BR4.4 define the local flow, no-history behavior and display limit.
- `requirements.md` NFR5 defines local-only operation; `contract-summary.md` C2/C2b defines synchronous repository reads.
- `technology-stack.md` confirms existing Express/Angular deployment; no deployment topology is added.
