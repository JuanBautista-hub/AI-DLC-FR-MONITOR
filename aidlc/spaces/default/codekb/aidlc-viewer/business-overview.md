# Business Overview

AI-DLC Viewer is a local developer-facing interface for observing AI-DLC project work. It combines workflow/intent browsing with pipeline, document, activity and approval views. `package.json` describes a read-only viewer, while separate local APIs also support ancillary AI, agent-terminal and approval operations.

## Current User-Facing Entry Points

- `http://127.0.0.1:5600/` is served by the Node server as `public/index.html` (`server/routes.js:103-105`), not by Angular.
- The Angular application is mounted under `/app/` with an SPA fallback (`server/routes.js:53-72,109-115`). `/intents` redirects to `/app/intents`.
- Angular's own empty route redirects to `intents`; routes for pipeline, document, activity and approvals exist (`src/app/app.routes.ts`). Shell navigation currently enables Intents and Pipeline but disables Aprobaciones and Actividad (`app-shell.component.ts:63-68`).

The server defaults to loopback port 5600 (`server/config.js:55-58`) and reads workspace data from the configured AI-DLC root.
