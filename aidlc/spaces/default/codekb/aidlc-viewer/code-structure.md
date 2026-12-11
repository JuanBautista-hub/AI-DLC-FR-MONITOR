# Code Structure

## Packages

- `src/`: Angular client, split by feature (`intents`, `pipeline`, `document`, `activity`, `approvals`) and shared toast.
- `server/`: CommonJS HTTP/domain-support modules; `server.js` is the entry point.
- `features/`: Cucumber Gherkin feature files and TypeScript step definitions.
- `public/`, `web/`: static public content and Tailwind input styles.

## Classification (key inspected files)

| File | Category | Responsibility |
|---|---|---|
| `src/app/app.routes.ts` | Configuration | Angular route table and root redirect |
| `src/app/app-shell/app-shell.component.ts` | UI | Shared navigation and route outlet |
| `src/app/activity/activity-view/activity-view.component.ts` | UI | Activity loading, SSE updates and rendering |
| `src/app/activity/services/activity-data.service.ts` | Service | Activity API and notification fallback |
| `src/app/approvals/approvals-view/approvals-view.component.ts` | UI | Pending approvals, history and document opening |
| `src/app/approvals/services/approvals-data.service.ts` | Service | Pending/history API adaptation |
| `server/routes.js` | Controller/handler | HTTP route dispatch and response boundaries |
| `server/activity.js` | Service/utility | Audit parsing, notification sync, activity adaptation |
| `server/approvals.js` | Service | AI-DLC pending approval discovery |
| `server/store.js` | Repository/state service | In-memory approvals, notifications and SSE subscribers |
| `server/config.js` | Configuration | Host, port, paths and limits |

## Patterns

Angular standalone components, lazy-loaded routes, injectable services, RxJS and signals; backend CommonJS modules grouped by responsibility; in-memory store publishes SSE; frontend adapters translate API payloads to view models. `server/routes.js` delegates to modules and validates at HTTP boundaries.

## Navigation Finding

Angular route table exposes `/activity` and `/approvals`, but shell renders disabled spans for those tabs. The server serves legacy content at `/`; `/intents` redirects to `/app/intents`. Therefore `:5600/` is not Angular root. `/app/intents` is the Angular app's Intents route.
