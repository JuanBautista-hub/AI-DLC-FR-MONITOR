# Architecture

## System Overview

Single local Node.js HTTP process serving static legacy pages, an Angular SPA under `/app`, and JSON/SSE APIs. Angular uses feature-oriented standalone components, services and view-model adapters; backend responsibilities are split into CommonJS modules. Activity is audit-derived; approval state is assembled from workflow ledgers/audit and synchronized into an in-memory store.

## Architectural Style

Modular monolith, client/server within one local process. Evidence: `server.js` starts `server/app.js`; `server/app.js` binds one HTTP server and delegates requests to `server/routes.js`; Angular routes lazy-load feature components.

## Component Relationships

```mermaid
flowchart LR
  Browser --> Angular[Angular SPA at /app]
  Browser --> Legacy[Static pages at / and /view]
  Angular --> Routes[server/routes.js]
  Angular --> SSE[GET /api/events]
  Routes --> Activity[server/activity.js]
  Routes --> Approvals[server/approvals.js]
  Routes --> Store[server/store.js]
  Activity --> Audit[AI-DLC audit files]
  Approvals --> Audit
  Approvals --> Store
  Store --> SSE
```

Text fallback: browser loads either legacy static HTML or Angular; API requests reach the same Node handler. Audit-backed activity is distinct from store events streamed over SSE.

## Data Flow

Activity view loads `/api/activity`, transforms the list, and connects to shared SSE. Activity-related notifications may trigger feed reload; other recognized SSE messages are prepended. `/api/activity` reads active-intent audit and sorts/transforms entries. Approvals load pending entries and paginated history separately; pending API synchronizes externally sourced approvals before returning. SSE sends initial pending approvals/recent notifications and later broadcasts store updates.

## Key Design Decisions

- Angular mounted at `/app`, with server-side SPA fallback; legacy root remains separate.
- Shared `ViewerDataService` SSE is reused by activity and approvals.
- Activity feed source is durable audit; notification feed is a compatibility fallback only for unavailable activity API.
- Approval pending store is in-memory; history derives from audit because external sync removes resolved entries.

## Improvement Opportunities

- Reconcile enabled navigation with available routes/views; make product entry path explicit so root and `/app/intents` are not conflated.
- Document SSE event types and distinguish snapshot/sync/notify/decision payloads from audit activity rows.

## Interaction Diagrams

```mermaid
sequenceDiagram
  participant User
  participant Angular as ActivityView
  participant API as routes.js
  participant Activity as activity.js
  participant Audit as AI-DLC audit
  User->>Angular: Open /app/activity
  Angular->>API: GET /api/activity
  API->>Activity: listActivity()
  Activity->>Audit: parse active intent audit
  Audit-->>Activity: Audit entries
  Activity-->>Angular: Adapted activity events
  Angular->>API: GET /api/events (EventSource)
  API-->>Angular: snapshot and live store events
```

Text fallback: opening Activity fetches audit events then listens for shared store events; selected events update or refresh the feed.

```mermaid
sequenceDiagram
  participant User
  participant Angular as ApprovalsView
  participant API as routes.js
  participant Approvals as approvals.js
  participant Audit as AI-DLC state/audit
  User->>Angular: Open /app/approvals
  Angular->>API: GET /api/approvals
  API->>Approvals: sync and collect pending
  Approvals->>Audit: Read pending ledgers and state/audit
  Audit-->>Approvals: Pending approval evidence
  Approvals-->>Angular: Pending approval list
  Angular->>API: GET /api/approvals/history
  API-->>Angular: Paginated decision history
```

Text fallback: approvals view requests pending and history independently; its client uses shared SSE for refresh behavior.
