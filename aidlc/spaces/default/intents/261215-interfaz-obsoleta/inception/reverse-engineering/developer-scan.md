## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `./src/app/app.routes.ts`, `./src/app/app.config.ts`, `./src/main.ts`
  - `./src/app/app-shell/app-shell.component.ts`
  - `./src/app/intents/intents-view/intents-view.component.ts`
  - `./src/app/pipeline/pipeline-view/pipeline-view.component.ts`
  - `./src/app/pipeline/stage-artifacts/stage-artifacts.component.ts`
  - `./src/app/document/document-viewer/document-viewer.component.ts`
  - `./src/app/workspace/workspace-view/workspace-view.component.ts`
  - `./src/app/workspace/content-view/content-view.component.ts`
  - `./src/app/intents/intent-list/intent-list.component.ts`, `./src/app/intents/intent-detail/intent-detail.component.ts`
  - `./src/app/intents/services/viewer-state.service.ts`, `./src/app/intents/services/viewer-data.service.ts`
  - `./server/routes/routes.ts`, `./server/routes/workspace-routes.ts`, `./server/app.ts`
  - `./package.json`, `./angular.json`, `./tsconfig.json`, `./tsconfig.server.json`, `./.gitignore`
- **Skimmed only**: remaining `./src/app/` Angular feature modules/specs, `./server/` services/adapters/tests, `./features/`, `./public/`, `./web/`, `./scripts/`, `./.github/workflows/`, root configuration and documentation.
- **Left out**: `.aidlc/`, `aidlc/`, `.angular/`, `node_modules/`, `dist/`, `backups/`, `data/`, ignored files, generated bundles and caches. No nested project `.gitignore` exists outside the root ignore file.

### Packages Found
- `aidlc-viewer` — Angular frontend + local Express server — TypeScript/JavaScript — observability and interactive review of AI-DLC records.

### Build System
- **Type**: npm scripts; Angular CLI frontend, TypeScript server build, Tailwind CSS.
- **Config Files**: `package.json`, `angular.json`, `tsconfig.json`, `tsconfig.server.json`, `eslint.config.js`, `.prettierrc.json`.
- **Build Dependencies**: `npm start` builds CSS and Angular then server; server serves built frontend and local APIs.

### APIs Discovered
- HTTP JSON APIs in `./server/routes/`; workspace document/version endpoints in `./server/routes/workspace-routes.ts`; frontend adapter in `ViewerDataService`.
- Angular client routes: `/` redirects to `/intents`; `/workspace` lazy-loads the interactive workspace; `/document` loads the legacy document reader.

### Frameworks & Libraries
- Angular `^20.3.0`, Angular Router, TypeScript `~5.9.3`, Express `^5.3.0`, RxJS `^7.8.2`, Tailwind CSS `^4.3.5`, Mermaid `^12.4.1`.

### Test Coverage
- **Test Directories**: `./src/app/**`, `./server/tests/`, `./features/`.
- **Test Frameworks**: Karma/Jasmine, Node test runner, Cucumber.
- **Coverage Config**: Angular coverage script and server coverage with 80% line threshold declared; no tests were run in this scan.

### Code Quality Indicators
- **Linting**: ESLint flat config and Prettier scripts in package manifest.
- **CI/CD**: `.github/workflows/ci.yml`; local-only deployment described in project practices, no deploy pipeline observed.
- **Documentation**: root README and Spanish inline documentation in key Angular modules.

### Technical Debt Signals
- Two distinct artifact reading routes exist: `/document` renders the older generic Markdown reader, while `/workspace` hosts the newer interactive Markdown workspace.
- `app-shell.component.ts` navigation tabs omit `workspace`; there is no visible shell navigation link to it.
- `stage-artifacts` and intent detail routes open artifact paths in the document reader. This path, not routing fallback, accounts for the screenshot's artifact-reading appearance.

## Handoff Summary
- **Intent-relevant finding**: Concrete wiring mismatch: `app.routes.ts:5` directs `/` to `/intents`, not `/workspace`; `/workspace` is separately registered at lines 22–25, but the shell's `tabs` (`app-shell.component.ts:255–261`) do not expose it. Existing artifact links render via `/document` and `DocumentViewerComponent`, including the “Volver a artefactos” return from an opened artifact; that reader is independent of the interactive workspace. The screenshot's navigation and artifact-reader control therefore match current `/intents` → artifact → `/document` behavior, not evidence of a stale URL. Today the workspace is reachable by direct URL `/workspace` (no shell entry; the reader does not redirect there). Smallest likely follow-up fix: expose an intentional workspace entry in the shell navigation and/or change the artifact-open action in `stage-artifacts` to route Markdown to `/workspace` with intent/stage/path inputs. Do not blindly redirect every start to `/workspace`, which expects a document context and would bypass the intent landing view.
- **Risks / follow-up**: Confirm desired product default and which Markdown links should open the interactive workspace; keep JSON/image/HTML and artifact-list return semantics deliberate. No application code changed.
