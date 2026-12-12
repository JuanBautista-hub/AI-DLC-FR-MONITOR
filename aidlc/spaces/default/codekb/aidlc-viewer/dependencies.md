# Dependencies

## External Runtime Dependencies

- Angular browser stack: `@angular/common`, `compiler`, `core`, `platform-browser`, `router` (`^20.3.0`), CDK `~20.2.0`, RxJS, tslib, Zone.js.
- MCP SDK, xterm + fit addon, node-pty, Mermaid, Font Awesome.
- Server otherwise uses Node built-ins; `node:sqlite` is optional runtime capability (fallback JSON).

## Development Dependencies

Angular build/CLI/compiler, Tailwind CLI, TypeScript, Jasmine/Karma/Chrome launcher/coverage, Cucumber, tsx, ESLint, Prettier. See `technology-stack.md` for declared versions.

## Internal Dependency Graph

- `server.js` -> `server/app.js` -> `server/routes.js` -> `aidlc`, `project`, `files`, `approvals`, `approval-history`, `activity`, `ai`, `agent`, `mcp`, `store`, `lib/http`, `lib/fs-utils`.
- `watcher` -> `spaceDir`/`approvals.sync`/`activity.sync` -> `store.publish`; `mcp`, routes and watcher share `store`.
- `approval-history` -> `approvals.listIntentNames` + `aidlc.parseAudit`; `approvals` -> workspace state/audit/stage files + store.
- Angular `AppShell` -> approvals state; `IntentsView` -> intent list + pipeline + viewer state; viewer state -> viewer data + toast service; viewer data -> models/HTTP; Pipeline -> intent state/data + timeline/artifact/document components; Approvals view -> approval state, panel/history/document; Activity view -> activity data/model/toast; Toast service -> CDK Overlay + toast component/model.
- Cucumber steps import pure Angular view-model modules and selected server modules directly, not an HTTP test server, except `intents-entry.steps.ts` which calls `routes.handle`.

No circular dependency was established in the completed source review. Lockfile is intentionally treated as dependency resolution data, not human-authored application source.
