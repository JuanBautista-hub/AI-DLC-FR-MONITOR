# Code Structure

## Repository Layout and File Classification

- `src/`: Angular TypeScript application, standalone UI components, API/state services, pure DTO/model adapters, styles and co-located Jasmine specs. `main.ts` bootstrap; `app/` features grouped by intents, pipeline, document, approvals, activity, shared toast.
- `server/`: CommonJS Node modules, routes, domain/service logic, config/persistence/filesystem helpers and Node `node:test` tests. `.d.ts` declarations define contracts for JS modules consumed by BDD.
- `public/`: hand-authored `index.html` legacy application and `viewer.html`; `tailwind.css` is generated build output.
- `web/`: Tailwind source CSS with source scanning for both legacy and Angular.
- `features/`: Spanish Gherkin specifications and TS Cucumber step definitions. Step files import frontend pure models and selected server services directly.
- Root: `server.js` entry; package/build manifests; Angular/TypeScript/Cucumber/ESLint/Prettier configuration; README.

## Dependency/Control Flow

`server.js` -> `server/app.js` -> `server/routes.js` -> domain modules (`aidlc`, `project`, `files`, `approvals`, `approval-history`, `activity`, `ai`, `agent`, `mcp`, `store`). `routes.js` also serves Angular output and public pages. `watcher.js` schedules reloads and synchronizes approvals/activity via `store`.

Angular flow: `main.ts` -> `AppShellComponent` / router -> views -> state services -> data ACL -> HttpClient + model adapters. `IntentsViewComponent` composes intent list and embedded pipeline. Document viewer is reused by Pipeline and Approvals. Activity uses shared ToastService/CDK overlay.

Legacy client: one large inline script in `public/index.html` includes UI and browser services for route-specific tabs, project picker, IA streaming, xterm PTY and approvals/SSE. `public/viewer.html` is a separate read-only document client.

## Full-Scan Coverage

Deep read covered every human-authored application source and test under `src/app/`, all human-authored server `.js`/`.d.ts` and Node tests, `features/` and all step definitions, `public/index.html`/`viewer.html`, `web/tailwind.css`, app entry/styles, README and project build/test/lint/format configuration. Root/nested gitignore checked (only root `.gitignore` found). Exclusions: AI-DLC-owned `.aidlc/`, `aidlc/`, harness/marked integrations; ignored local `data/`, `backups/`, dependency `node_modules/`; generated `dist/`, `coverage/`, `.angular/`, compiled `public/tailwind.css`; lockfile omitted as dependency lock data. No tests/builds/programs were run.
