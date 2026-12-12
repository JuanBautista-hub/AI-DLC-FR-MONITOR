# Component Inventory

## Angular Application Bootstrap and Routing
`src/main.ts` bootstraps `AppShellComponent` with `appConfig`; `src/app/app.config.ts` provides router, HTTP and zone event coalescing. `src/app/app.routes.ts` maps `/intents`, `/pipeline`, `/document`, `/activity`, `/approvals`; `src/index.html` mounts `app-shell`. This application is served under `/app/` with Angular baseHref `/app/` (`angular.json:16-34`).

## Angular Viewer Shell
`src/app/app-shell/app-shell.component.ts`: navigation tabs Intents/Aprobaciones/Actividad and router outlet; calls approvals load. The three-tab set is asserted by its spec. It has no folder picker, IA or terminal entry.

## Angular Intents and State
`src/app/intents/intents-view/intents-view.component.ts` composes `IntentListComponent` and embedded `PipelineViewComponent`, loading `ViewerStateService` and selecting active/first intent (`:22-36`). `intent-list/` presents searchable list/status/retry. `intent-detail/` is explicitly retained but unused by current shell. `models/intent-view.models.ts` defines API DTOs, view models, adapters, status, path-safety and event refresh logic. `services/viewer-data.service.ts` is HTTP ACL; `viewer-state.service.ts` owns signals/subscriptions and SSE refresh. Co-located specs and `src/app/intents/**/*.spec.ts` test these contracts.

## Angular Pipeline and Stage Artifacts
`pipeline-view/` coordinates selected intent, timeline, stage file loads and document viewer; `pipeline-timeline/` displays phases/stages/timing; `stage-artifacts/` lists readable outputs. `models/pipeline-view.models.ts` groups/statuses artifacts; `pipeline-timing.models.ts` calculates durations only with unambiguous audit markers. All components/models have co-located specs.

## Angular Document Viewer
`src/app/document/document-viewer/document-viewer.component.ts` handles path-confined render, image/HTML sandbox, Markdown/JSON/table/text presentation, zoom/fullscreen/bookmark and optimistic versioned editing/drafts. `document/models/document-view.models.ts` provides escaped Markdown/rendering utilities. Specs cover safety, file types and save conflict/draft behavior. It is a document viewer, not a workspace root picker.

## Angular Approvals
`approvals-view/` composes pending panel, decision history and document viewer; `approvals-panel/` is presentation for choices/docs; `approval-history/` presents paginated decisions. `approvals-state.service.ts` independently loads pending/history and refreshes via SSE; `approvals-data.service.ts` maps API responses; `models/approval-view.models.ts` adapts DTOs. All components/models/services have specs.

## Angular Activity and Toasts
`activity-view/` loads audit feed and receives SSE, inserting incremental events/toasts; `activity-feed/` presents states, actors and timestamps; `activity-data.service.ts` adapts `/api/activity`, falling back to notifications only on 404/503/network unavailable. `activity-view.models.ts` adapts feed/events and exports toast models. `shared/toast/` supplies pure queue/accessibility model, CDK overlay service and presentational component. Co-located specs cover both.

## Legacy Full Web Interface
`public/index.html` is the retained monolithic vanilla-JS UI: project picker, intents/pipeline/modules/activity/files/IA/config/terminal tabs, AI selection/streaming, xterm PTY, approvals/SSE. Served only at `/legacy` (`server/routes.js:133-135`). `public/viewer.html` is standalone legacy document viewer for `/view` and `/viewer.html`. `public/tailwind.css` is generated CSS; source styles are `web/tailwind.css`.

## HTTP Route Layer
`server/routes.js` dispatches static assets, root redirects, legacy/Angular UIs, approvals/activity/SSE, AI, agent PTY, AI-DLC data/file APIs, project info and root picker APIs. It delegates to project, aidlc, files, approvals, approvalHistory, activity, ai, agent, mcp, store and HTTP helpers. `routes-intents.test.js` specifically locks down root-vs-legacy routing.

## AI-DLC Workspace Domain
`server/aidlc.js` reads spaces/intents, parses state/audit, reconciles live stage, derives units and enumerates stage files. `server/project.js` scans project metadata and implements `listRoots`, `browseData`, `applyProjectRoot`; `server/config.js` selects initial/saved roots and feature limits. `server/lib/fs-utils.js` centralizes tolerant filesystem and root-confined path operations.

## File Service and HTTP Utilities
`server/files.js` limits edits to eligible Markdown, validates origin/token/base mtime, creates backup and serves bounded raw assets with CSP. `server/lib/http.js` provides JSON/problem responses, request body limits and same-origin/local-trust checks.

## Approval, Activity and Event Services
`server/approvals.js` gathers plan/open-question/state approvals across workspace or scoped intent. `server/approval-history.js` derives resolved decisions from full audit history, aggregates and paginates. `server/activity.js` adapts audit events and creates notable notifications. `server/store.js` holds in-memory approvals/notifications/SSE subscribers and long-poll waiters. `server/watcher.js` watches root/active space and schedules change/activity/approval refresh.

## AI Service
`server/ai.js` stores provider config and provider-specific credentials server-side, lists models and streams analysis against selected text files. Routes are `/api/ai/config`, `/api/ai/models`, `/api/ai/analyze`; legacy client is the UI caller found in scanned source.

## Terminal Agent Service
`server/agent.js` owns PTY state/output, session start/write/resize/stop, SSE publication and output file detection. `node-pty` is loaded optionally; unavailable support returns 501 at start; input without an active session returns 409. Legacy UI wires to `/api/agent*`.

## MCP Server
`server/mcp.js` exposes MCP Streamable HTTP on `/mcp`, host/token authorization, per-session transport and tools for notify/approvals/intents/file read. It is independent of whether the browser shows its legacy or Angular page.

## Persistence
`server/db.js` provides SQLite `node:sqlite` key/value configuration with JSON-file fallback; project roots and AI settings are stored there. Ignored `data/` runtime database was not inspected.

## Tests and BDD
Angular Jasmine/Karma unit specs are colocated under `src/app`; server Node test runner files: `server/aidlc.test.js`, `files-save.test.js`, `routes-intents.test.js`, `store-sync.test.js`; Cucumber/Gherkin features and steps live under `features/` and exercise pure models plus selected backend APIs. No test suite was executed in this scan.
