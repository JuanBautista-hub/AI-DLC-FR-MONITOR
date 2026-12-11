## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - All `src/app/**/*.ts` and `src/app/**/*.spec.ts` (Angular bootstrap/routes/shell; intents, pipeline, document, approvals, activity, toast services/models/views and their tests).
  - All human-authored `server/**/*.js` and `server/**/*.d.ts`, including route/domain/project/config, AI, agent/PTy, MCP, approvals/history/activity, file/persistence/store/watcher and HTTP helpers; all `server/*test.js` files.
  - All `features/**/*.feature` and `features/steps/**/*.ts`.
  - `public/index.html` complete inline application JS (picker/IA/terminal), `public/viewer.html`, `web/tailwind.css`.
  - Root `server.js`, `package.json`, README, Angular and TypeScript configs, `cucumber.js`, ESLint/Prettier configs, `.gitignore` and `.prettierignore`.
- **Skimmed only**: None of the in-scope human-authored application source. `.github/` was checked by file inventory and contains no files.
- **Left out**:
  - AI-DLC-owned `.aidlc/`, `aidlc/`, harness integrations and marked AI-DLC sections.
  - `backups/`, `node_modules/`, `data/`, `.viewer-state.json*`, `.viewer-ai.json*` (ignored/local).
  - `dist/`, `coverage/`, `.angular/`, `public/tailwind.css` (generated/build/cache).
  - `package-lock.json` (dependency lock/resolution data, not application source).
  - No nested `.gitignore` files found; root `.gitignore` was read before source traversal.

### Packages Found
- `src/` — Angular browser client, TypeScript.
- `public/` — legacy browser client and standalone document page, HTML/vanilla JS.
- `server/` — Node CommonJS HTTP/API/domain services.
- `features/` — Cucumber/Gherkin BDD and TypeScript steps.
- `web/` — Tailwind source stylesheet.

### Build System
- **Type**: npm scripts; Angular CLI, Tailwind CLI, Node.js server, Jasmine/Karma, Cucumber.
- **Config Files**: `package.json`, `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json`, `cucumber.js`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`.
- **Build Dependencies**: `build` -> CSS build + Angular build; `prestart` runs both before `server.js`.

### APIs Discovered
- HTTP route handler: `server/routes.js`; project/files, intent/stage, approvals/history/activity/SSE, AI, terminal and MCP routes inventoried and traced in `api-documentation.md`.
- MCP Streamable HTTP `/mcp`, tools listed in `server/mcp.js:23-113`; no dedicated MCP test found.

### Frameworks & Libraries
- Angular `^20.3.0`, CDK `~20.2.0`, RxJS `^7.8.2`; Node `>=18`; MCP SDK `^1.32.2`; node-pty `^1.1.0`; xterm `^5.5.0` + fit `^0.10.0`; Mermaid `^12.4.1`; Tailwind `^4.3.5`; TypeScript `~5.9.3`.
- Jasmine/Karma, Cucumber/tsx, ESLint, Prettier.

### Test Coverage
- **Test Directories**: all Angular co-located specs under `src/app/`; server Node tests; `features/` Gherkin/steps.
- **Test Frameworks**: Jasmine/Karma ChromeHeadless, Node `node:test`, Cucumber.
- **Coverage Config**: Karma coverage dependency present; `angular.json` default `codeCoverage: false`.
- Tests/builds/programs were not run.

### Code Quality Indicators
- ESLint flat config targets `server/**/*.js`, `cucumber.js`, `server.js`.
- Prettier uses single quotes, semicolons, 120-column width and LF. Both a selected file-list check and all app/server/BDD-steps check are defined.
- No `.github/` CI files found. README describes product use and architecture.

### Technical Debt Signals
- Confirmed default-route feature mismatch: `/` redirects to `/app/intents`, while `/legacy` serves complete `public/index.html` (`server/routes.js:129-145`; route tests `server/routes-intents.test.js:8-58`). Angular shell has only three tabs (`src/app/app-shell/app-shell.component.ts:93-97`) and route table lacks picker/AI/terminal (`src/app/app.routes.ts:4-37`). Legacy picker (`public/index.html:1373-1414`) connects to project APIs (`server/project.js:77-110`); legacy IA (`:817-1104`) connects to `server/ai.js`/routes; terminal (`:1106-1308`) connects to PTY service and `/api/agent*`.
- `node-pty` optional load failure produces terminal start 501 (`server/agent.js:10-13,163-167`); AI configuration/key/provider requirements can independently block analysis (`server/ai.js:136-151`). Neither explains feature controls missing in Angular.
- Two clients duplicate functionality; no explicit migration/parity test protects the root UI from losing legacy features.

## Handoff Summary
- **Intent-relevant finding**: Root cause for all three features not appearing is confirmed routing/client divergence: default path enters Angular subset, but picker, terminal and IA exist in legacy UI. Use `/legacy` or port features into Angular/default navigation. Evidence and endpoint-level traces are in the nine artifacts.
- **Risks / follow-up**: Full deep rescan of in-scope human-authored application source/tests/config is complete, with generated/ignored/AI-DLC-owned areas excluded as listed. Fingerprint is intentionally left for caller mint. No app code changed; no tests/builds/programs run. Snapshot HEAD `08fe63f87630ac333885f8d4c4bd689ea73b24a7`; source fingerprint supplied in brief `git:47e59c51bc1ba41cb14009ffd0e872db7864c0a9`; snapshot paths `./`.
