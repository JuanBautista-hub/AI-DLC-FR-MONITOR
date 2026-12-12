# Code Quality Assessment

## Tests and Validation Infrastructure

- Angular: co-located Jasmine specs for all feature components/services/models under `src/app`; `angular.json` uses Karma/ChromeHeadless, coverage disabled by default (`:71-83`). `package.json` defines full and feature-focused test scripts.
- Server: four Node test files (`aidlc.test.js`, `files-save.test.js`, `routes-intents.test.js`, `store-sync.test.js`) using built-in `node:test`.
- BDD: five Gherkin features and five TS step files cover intents, route entry, pipeline/documents, approvals/history, activity/toasts; Cucumber uses tsx (`cucumber.js:4-11`).
- Routing tests directly establish default redirect and legacy UI availability (`routes-intents.test.js:8-58`). Angular shell specs assert three tabs (`app-shell.component.spec.ts:21-38`) but do not test parity of feature surface; this is an integration coverage gap.
- No isolated AI/PTY/project picker server tests found in the inventoried tests; `features` exercises workspace root routing but not picker/terminal/AI browser operations.
- Tests, builds and programs were not run per instruction; no pass/fail or runtime behavior is inferred.

## Lint, Formatting, CI, Documentation

- ESLint flat config targets server JavaScript, `cucumber.js`, `server.js` (`eslint.config.js:1-35`); npm lint targets these.
- Prettier config enforces single quotes, semicolons, 120-column width, LF. `format:check` is an enumerated file list; `format:check:all` includes all app TS/server JS/feature TS.
- No `.github/` files found by pattern inventory; no CI workflow identified.
- README documents local startup, feature list and structure. It reflects legacy capabilities; does not call out that root now opens Angular without picker/AI/terminal, contributing to discoverability drift.

## Issue-specific Root Cause

**Confirmed:** default route mismatch hides existing controls. `/` -> `/app/intents` and `/legacy` -> legacy HTML are implemented in `server/routes.js:129-145`, and route test verifies it (`routes-intents.test.js:8-58`). Angular shell has only three links (`app-shell.component.ts:93-97`); five routes omit root picker, AI and terminal (`app.routes.ts:4-37`). `public/index.html` has the picker/AI/terminal controls and JavaScript. This directly explains “does not appear”.

**Separate possible operational issues, not confirmed incident causes:** PTY module unavailable -> 501 (`server/agent.js:10-13,163-167`); AI requires nonempty model/base URL and provider key except keyless providers (`server/ai.js:136-151`); missing files/unreadable extensions can reject analysis. These affect operation after opening legacy interface, not control visibility.

## Quality Signals and Risks

- Naming and module responsibilities: generally clear in inspected server and Angular component/service/model separation.
- Error handling: API uses RFC 9457 for newer endpoints and explicit validation; older API routes still return `{error}` in several paths, with frontend adapters accepting both.
- Security: safe path confinement, same-origin/token write protection, restricted editability and sandboxed raw HTML/MIME limits. AI text input has file/count/character caps.
- Architectural debt: legacy monolithic inline app and new Angular app overlap, but feature migration is incomplete. Route tests assert root to new Angular app without assertions that feature capabilities remain available; README's general picker promise no longer matches default shell.
- MCP auth is localhost host check and optional token. No MCP-specific tests were located.
