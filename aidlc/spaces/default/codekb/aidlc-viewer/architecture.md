# Architecture

## System Overview

Local single-process Node HTTP service serves two clients: a broad vanilla-JS legacy UI (`/legacy`) and an Angular observability UI (`/app/`). Root requests choose Angular, not the broad client. Backend domain and integration modules expose project selection, workspace data, file access, approvals/history/activity/SSE, AI streaming, PTY terminal, and MCP.

## Architectural Style

Modular monolith/client-server. `server/app.js:createServer` calls `routes.handle`; startup starts watcher; close stops watcher and agent. Angular is standalone and lazy-loads its views via `src/app/app.routes.ts`. Legacy JavaScript remains embedded in `public/index.html`.

## Component Relationships

```mermaid
flowchart LR
  User --> Entry[GET /]
  Entry -->|302 /app/intents| Angular[Angular observability UI]
  User -->|explicit /legacy| Legacy[Legacy full UI]
  Angular -->|HTTP + SSE| Routes[Node HTTP routes]
  Legacy -->|HTTP + SSE| Routes
  Routes --> Workspace[AI-DLC + project + file services]
  Routes --> Approvals[Approvals/history/activity + store]
  Routes --> AI[AI provider streaming]
  Routes --> PTY[Terminal agent]
  Routes --> MCP[MCP Streamable HTTP]
  Workspace --> Disk[Workspace filesystem]
  Workspace --> DB[(SQLite or JSON config store)]
  PTY -->|agent events| Store[SSE event store]
  Approvals --> Store
  Store -->|SSE| Legacy
  Store -->|SSE| Angular
```
Text fallback: The home URL redirects to Angular while `/legacy` exposes the older full interface. Both call the same local Node routes. Server routes delegate workspace, approval, AI, PTY and MCP requests to separate modules; watcher and event store send updates to clients.

## Data Flow

Angular Intents view loads `ViewerStateService` (`intents-view.component.ts:22-36`); state uses `ViewerDataService` for `/api/overview`, `/api/intent` and `/api/events` (`viewer-data.service.ts:34-60`). Legacy picker calls `/api/fs` and `/api/root` (`public/index.html:1377-1414`); IA calls `/api/ai/*`; terminal calls `/api/agent/*`. The watcher emits change/approval/activity SSE. MCP exposes tools to external local clients.

## Key Design Decisions

- Dual-client transition: root is deliberately redirected to Angular (`routes.js:129-145`); legacy is separately served (`:133-135`). The feature gap is client integration rather than missing backend APIs.
- Workspace roots resolve from saved state, process argument, environment (`config.js:31-53`) and can be switched live (`project.js:94-110`).
- Static Angular build uses baseHref `/app/` and output `dist/app` (`angular.json:16-34`); route fallback serves its `index.html` (`routes.js:65-83`).
- API uses localhost host/origin checks, per-process write token and safe workspace-relative file paths (`server/lib/http.js`, `server/lib/fs-utils.js`, routes `canWrite`).

## Improvement Opportunities

Make the transitional UI explicit: either direct users to `/legacy` while Angular lacks functions or port folder picker, IA and terminal into Angular. Add route-level acceptance coverage for feature access. Check PTY availability and provider configuration separately as runtime concerns.

## Interaction Diagrams

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as Node routes
  participant A as Angular client
  participant L as Legacy client
  B->>R: GET /
  R-->>B: 302 Location /app/intents
  B->>R: GET /app/intents
  R-->>A: Angular SPA fallback document
  Note over B,L: GET /legacy serves public/index.html with folder, IA and terminal controls
```
Text fallback: The normal URL routes into the subset Angular app. `/legacy` serves the older full UI. `routes-intents.test.js` asserts the redirects and that `/legacy` returns HTML.

```mermaid
sequenceDiagram
  participant U as User
  participant L as Legacy UI
  participant R as HTTP routes
  participant P as Project service
  participant C as Shared config
  participant W as Watcher
  U->>L: Open picker and choose folder
  L->>R: GET /api/fs?path=...
  R->>P: browseData(path)
  P-->>L: directories and aidlc indicator
  L->>R: POST /api/root {path, viewer token}
  R->>P: applyProjectRoot(path)
  P->>C: update root/projectRoot and persist
  P->>W: restart watcher
  R-->>L: selected project and space
```
Text fallback: The picker browses directories via project service, posts selected root, which updates saved root state and restarts watcher.

```mermaid
sequenceDiagram
  participant U as User
  participant L as Legacy UI
  participant R as HTTP routes
  participant A as AI or PTY service
  participant P as Provider or shell
  U->>L: Select IA or Terminal tab
  L->>R: GET config / GET agent status
  R-->>L: provider state / PTY state
  U->>L: Submit analysis or start shell
  L->>R: POST /api/ai/analyze or /api/agent/start
  R->>A: validate request and stream/start
  A->>P: provider API or local pseudo-terminal
  P-->>A: response deltas or terminal output
  A-->>R: SSE deltas or agent events
  R-->>L: stream response / shared SSE events
```
Text fallback: Legacy IA uses a POST SSE stream to the server-side provider integration; terminal uses POST start/input/resize/stop routes while agent output is published through shared SSE. These controls are only in the legacy page, which is not the `/` default.
