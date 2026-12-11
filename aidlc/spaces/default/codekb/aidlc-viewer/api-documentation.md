# API Documentation

All API routes are handled by `server/routes.js`; browser-facing GETs generally require same-origin. Mutation routes require trusted local access or same-origin plus viewer token (`canWrite`). No route-level rate limiting was observed.

## Activity and event stream

| Method/path | Purpose / response | Access |
|---|---|---|
| `GET /api/events` | SSE `snapshot` then live store broadcasts | Same-origin |
| `GET /api/activity` | Flat activity event list, active-intent audit-derived | Same-origin; RFC 9457 errors |
| `GET /api/notifications` | `{notifications}` recent notification list | Same-origin |

Activity client fetches `/api/activity`; for 404, 503, or network status 0 it falls back to `/api/notifications`. SSE does not itself equal the audit feed; it drives reload/incremental updates.

## Approvals

| Method/path | Purpose / response | Access |
|---|---|---|
| `GET /api/approvals[?status=]` | `{approvals}`; syncs AI-DLC pending approvals first | Same-origin |
| `GET /api/approvals/history?limit=&offset=` | Paginated durable decisions | Same-origin |
| `GET /api/aidlc-approvals` | AI-DLC pending list | Same-origin |
| `POST /api/approvals` | Creates approval `{ok, approval}` | `canWrite`; JSON title required |
| `POST /api/approvals/{id}` | Resolves with `decision` approved/rejected | `canWrite`; 404 if missing |

AI-DLC-sourced items are read-only and resolved in their originating harness; the UI component displays pending approvals/history.

## UI routing and hosting

Angular: `/intents`, `/pipeline`, `/document`, `/activity`, `/approvals`; empty route redirects to `intents`, wildcard also redirects there. HTTP `/app` and `/app/*` serve Angular build with SPA fallback. HTTP `/` and `/index.html` serve `public/index.html`; `/view` and `/viewer.html` serve `public/viewer.html`. `/intents` redirects to `/app/intents` (same-origin only).

## Errors

Routes use a mixture of `{error:string}` and RFC 9457 `application/problem+json` helpers; activity/history use problem responses. Exact response contracts for unrelated APIs were not exhaustively analyzed.
