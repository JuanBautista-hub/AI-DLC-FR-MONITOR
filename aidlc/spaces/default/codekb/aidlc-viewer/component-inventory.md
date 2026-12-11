# Component Inventory

## Browser application

- `AppShellComponent` — navigation and router outlet; Intents/Pipeline enabled, Approvals/Activity disabled in current tab configuration.
- `IntentsViewComponent`, intent list/detail and viewer state/data services — intent browsing.
- `PipelineViewComponent`, timeline and stage-artifact components — pipeline visualization.
- `DocumentViewerComponent` — document display, reused from approvals.
- `ActivityViewComponent` / `ActivityFeedComponent` — audit activity list and live updates; `ActivityDataService` fetches activity and reuses viewer SSE.
- `ApprovalsViewComponent` — pending panel, approval history, document viewer; state/data services load endpoints and reuse viewer SSE.
- `ToastComponent` / `ToastService` — transient notification presentation.
- Feature model files — API/view-model types and adaptation functions; corresponding specs are present.

## Server

- `server.js` — application entry; invokes `server/app.start()`.
- `server/app.js` — creates/listens HTTP server and starts watcher.
- `server/routes.js` — static, app, API, file, MCP, AI and agent route dispatch.
- `server/activity.js` — audit event conversion/listing and notable-event notification synchronization.
- `server/approvals.js` — pending plan approvals/open questions/state-awaiting discovery and workspace scoping.
- `server/approval-history.js` — durable decision history adapter (referenced by routes).
- `server/store.js` — process-memory approvals and notifications, SSE subscriptions/broadcasts.
- `server/config.js` — roots, port/host, limits and protected paths.
- Additional inventoried server modules: `watcher.js`, `aidlc.js`, `project.js`, `files.js`, `db.js`, `mcp.js`, `ai.js`, `agent.js`, `lib/http.js`, `lib/fs-utils.js` (not deeply read in this focused evidence review).

## Runtime dependency paths

- Angular activity/approvals → `ViewerDataService` for SSE.
- Routes → activity, approvals, approval-history, store and other server services.
- Activity and approvals → AI-DLC audit/state data via `aidlc.js` helpers.
