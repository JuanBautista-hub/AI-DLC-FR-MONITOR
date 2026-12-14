# Scalability Design — u4-history-diff

> Sources: U4 `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` C2/C2b.

## Applicability

U4 is a feature in the existing single-user, local Angular + Express monolith. There is no multi-tenant, remote, or concurrent user demand and no scalability NFR. Do not add a history database, search index, queue, cache cluster, load balancer, or horizontally scaled service.

## Bounded local workload

- Each query handles one artifact path; U7 sends explicit base/target paths rather than requesting repository-wide history.
- C2 returns only metadata and the path's commit list. C2b is called only for selected revisions.
- Each revision text obeys the existing 512 KiB limit. The Diff UI displays at most 1,000 logical lines and marks partial output; this bounds DOM rendering, not Git history correctness.
- Client history state is ephemeral and keyed by selected path; refresh invalidates it. Server handler remains stateless.

## Future boundary

If the application becomes multi-user, remote-hosted, or requires broad repository-wide history, revisit Git query cost, pagination, access controls, caching and concurrency limits. Those conditions are not present in this Unit.

## Upstream alignment

- `scalability-requirements.md` states no service-scale target applies.
- U4 `functional-spec.md` WF1/WF3/WF4 and `performance-requirements.md` NFR1.1 define per-path requests, revision fetches and display caps.
- U4 `logical-components.md` defines the local boundaries; `security-requirements.md`, `reliability-requirements.md`, `observability-requirements.md` and `tech-stack-decisions.md` confirm no multi-user service scaling or infrastructure.
- C2/C2b in `contract-summary.md` keep history/content reads synchronous and path-scoped.
