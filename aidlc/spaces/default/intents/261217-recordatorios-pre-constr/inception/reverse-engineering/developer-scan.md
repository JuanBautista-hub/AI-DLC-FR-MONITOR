## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - ./ (Full rescan del repositorio `aidlc-viewer`; snapshot `./`)
  - server.ts, server/app.ts, server/infra/config.ts, server/infra/db.ts
  - server/lib/http.ts, server/lib/fs-utils.ts
  - server/routes/routes.ts, server/routes/route-adapters.ts, server/routes/workspace-routes.ts, server/routes/approval-routes.ts, server/routes/ai-routes.ts, server/routes/artifact-history-routes.ts, server/routes/terminal-routes.ts, server/routes/terminal-file-routes.ts, server/routes/windows-terminal-routes.ts
  - server/adapters/ports.ts, server/adapters/mcp.ts, server/adapters/pty-adapter.ts
  - server/services/aidlc.ts, activity.ts, agent.ts, ai.ts, ai-providers.ts, ai-context.ts, ai-project-context.ts, approval-history.ts, approvals.ts, artifact-history.ts, file-service.ts, files.ts, git-edited-files.ts, project.ts, session-edits.ts, store.ts, terminal-files.ts, watcher.ts, windows-terminal.ts, edit-observer.ts
  - server/activity.d.ts, server/approvals.d.ts, server/approval-history.d.ts
  - src/main.ts, src/index.html, src/styles.css, src/app/app.config.ts, src/app/app.routes.ts
  - src/app/app-shell/, src/app/intents/, src/app/pipeline/, src/app/document/, src/app/workspace/, src/app/approvals/, src/app/activity/, src/app/ai/, src/app/project/, src/app/terminal/, src/app/shared/ (fuentes, modelos y servicios; las especificaciones se revisaron por inventario/estructura)
  - features/intents.feature, features/approvals.feature, features/pipeline.feature (contenido completo) y títulos de las 19 feature files
  - package.json, package-lock.json (cabecera), angular.json, tsconfig.json, tsconfig.server.json, eslint.config.js, .prettierrc.json, .prettierignore, cucumber.js, karma.conf.cjs, .gitignore (entradas propias), .gitattributes (entradas propias), opencode.json (solo entradas propias), README.md, .github/workflows/ci.yml
  - scripts/check-coverage.mjs, scripts/terminal-edits.mjs, scripts/karma.ai-actions.conf.cjs, scripts/karma.terminal-desktop.conf.cjs
  - web/tailwind.css (cabecera y tokens)
- **Skimmed only**:
  - features/ y features/steps/ (19 features y 19 step definitions; se leyeron 3 features completas y títulos del resto)
  - server/tests/ (inventario de 33 archivos de prueba y muestras de tests; no se leyó cada aserción)
  - src/app/**/*.spec.ts y src/app/terminal/terminal-view/acceptance/ (especificaciones de Angular; se revisaron por grep e inventario)
  - public/index.html y public/viewer.html (UI heredada vanilla; cabeceras leídas)
  - public/tailwind.css (CSS generado; no abierto)
  - package-lock.json (solo cabecera; lockfileVersion 3)
  - screenshots/full-2026-12-15T03-34-39-557Z.png (captura binaria; no abierta)
- **Left out**:
  - node_modules/ (dependencias)
  - dist/ (salida de compilación)
  - coverage/ (informe de cobertura)
  - .angular/ (caché de Angular)
  - backups/ (copias de seguridad; ignorado en .gitignore)
  - data/ (datos locales del visor; ignorado en .gitignore)
  - .git/ (metadatos de Git)
  - .playwright-mcp/ (caché de herramienta)
  - .aidlc/ (instalación de AI-DLC: agentes, hooks, skills, herramientas, knowledge y memoria activa)
  - aidlc/ (espacio de trabajo AI-DLC: intent, artifacts, auditoría y codekb)
  - .kiro/ y .opencode/ (directorios del harness AI-DLC)
  - AGENTS.md y .gitignore (secciones gestionadas por AI-DLC omitidas; el resto del proyecto sí se leyó)
  - server/tests/.activity-DQA7Im/, server/tests/.activity-GOa7ud/, server/tests/.activity-qLtsSZ/, server/tests/.activity-ZPIbkv/ (directorios temporales generados por pruebas; no abiertos)
  - public/tailwind.css (salida generada por `build:css`)
  - .github/ sin agentes/hooks/skills de AI-DLC (solo contiene `.github/workflows/ci.yml`, que sí se analizó)

### Packages Found
- aidlc-viewer — aplicación web local (backend + SPA Angular + UI heredada) — TypeScript/JavaScript — monitor/visor local de workspaces AI-DLC con edición opcional de `.md`, aprobaciones, actividad SSE, asistente IA, MCP y terminal PTY
- aidlc-viewer-app (proyecto Angular en `angular.json`) — aplicación Angular 20 standalone — TypeScript — frontend principal bajo `/app/`

### Build System
- **Type**: npm (package.json scripts) + Angular CLI (`@angular/build`) + TypeScript (`tsc -p tsconfig.server.json`) + Tailwind CSS CLI
- **Config Files**: package.json, package-lock.json (lockfileVersion 3), angular.json, tsconfig.json, tsconfig.app.json, tsconfig.server.json, tsconfig.spec.json, web/tailwind.css, karma.conf.cjs, cucumber.js, eslint.config.js, .prettierrc.json, .prettierignore, .github/workflows/ci.yml
- **Build Dependencies**: `build:css` (`tailwindcss` sobre `web/tailwind.css` → `public/tailwind.css`) y `build:app` (`ng build` → `dist/app/browser`) se ejecutan en `prestart`; `start` compila el servidor (`build:server` → `dist/`) y ejecuta `node dist/server.js`; el servidor sirve el build Angular desde `dist/app/browser` bajo `/app/` y los assets de vendor (mermaid, xterm, fontawesome) desde `node_modules/`.

### APIs Discovered
- HTTP REST (Express 5, `server/routes/`): ~41 endpoints bajo `/api/*`, más rutas estáticas/redirecciones (`/`, `/app/*`, `/legacy`, `/view`, `/viewer.html`, `/intents*`, `/raw/*`, `/vendor/*`).
- SSE: `GET /api/events` (eventos de visor: `snapshot`, `change`, `sync`, `approval`, `decision`, `notify`, `agent`), `POST /api/ai/analyze` (stream SSE de análisis IA: `start`, `delta`, `retry`, `done`, `notice`, `usage`, `aborted`, `error`).
- MCP Streamable HTTP: `/mcp` con 9 herramientas (`notify`, `request_approval`, `list_pending`, `list_approvals`, `resolve_approval`, `wait_for_decision`, `list_intents`, `get_intent`, `read_file`).
- API interna Angular: `ViewerDataService`, `ApprovalsDataService`, `ActivityDataService`, `VersionHistoryClient`, `AiViewComponent` (fetch/EventSource/HttpClient).
- Documentación detallada en `api-documentation.md` (artefacto CodeKB).

### Frameworks & Libraries
- Node.js (>= 18; CI usa Node 22), Express 5.3.0, TypeScript 5.9.3
- Angular 20.3.0 (core/common/compiler/platform-browser/router), @angular/cdk ~20.2.0, RxJS 7.8.2, zone.js ~0.15.0
- Tailwind CSS 4.3.5 + @tailwindcss/cli 4.3.5; Font Awesome Free 7.3.1
- Mermaid 12.4.1 (solo asset vendor `/vendor/mermaid.js`; no importado en Angular), @xterm/xterm 5.5.0 + @xterm/addon-fit 0.10.0
- @modelcontextprotocol/sdk 1.32.2, diff 9.0.0, node-pty 1.1.0
- Pruebas: node:test nativo, Karma 6.4 + Jasmine 5.12, @cucumber/cucumber 13.3 + tsx 4.23, karma-coverage 2.2
- Calidad: ESLint 10.16 + typescript-eslint 8.75, Prettier 3.10

### Test Coverage
- **Test Directories**: `server/tests/` (33 archivos `*.test.js` + `coverage-redirect.cjs` + `history-fixture.js`), `src/app/**/*.spec.ts` (incluye `src/app/terminal/terminal-view/acceptance/*.spec.ts`), `features/*.feature` + `features/steps/*.ts` (19 features y 19 steps)
- **Test Frameworks**: `node:test` (servidor), Karma + Jasmine (Angular), Cucumber + Gherkin en español (BDD)
- **Coverage Config**: presente — Angular: `karma.conf.cjs` con umbral global de líneas 80 y `scripts/check-coverage.mjs` (`verify:coverage`); servidor: `test:server:coverage` con `--experimental-test-coverage --test-coverage-lines=80` y `tsx/cjs` + `server/tests/coverage-redirect.cjs`. CI ejecuta lint, formato, BDD, unitarias Angular, cobertura Angular, verificación de umbral, cobertura de servidor, build Angular y build CSS.

### Code Quality Indicators
- **Linting**: ESLint 10 flat config en `eslint.config.js` (reglas `no-undef`, `no-unused-vars`, `eqeqeq`; parser TS para servidor y `src/**/*.ts`); script `npm run lint`.
- **Formatting**: Prettier 3.10 (`.prettierrc.json`: comillas simples, `;`, 2 espacios, 120 columnas, trailingComma all, LF); `format:check:all` cubre `src/app`, `server`, `features/steps`, configs y CI; `format:check` usa una lista explícita de archivos.
- **CI/CD**: `.github/workflows/ci.yml` (GitHub Actions, Ubuntu, Node 22, `CHROME_BIN`) en `pull_request` y push a `main`; sin pasos de despliegue.
- **Documentation**: README.md presente pero parcialmente desactualizado (menciona `server.js` y una lista antigua de módulos; no describe la app Angular `/app/`, workspace, asistente IA ni terminal). Comentarios de código en español, frecuentemente explicando contratos (C1–C4), decisiones de unidades previas y comportamiento de seguridad; documentación JSDoc en varias interfaces/puertos.

### Technical Debt Signals
- Doble UI mantenida: `public/index.html` y `public/viewer.html` (vanilla, heredada) conviven con la SPA Angular (`/app/`); la UI heredada sigue servida en `/legacy`, `/view` y `/viewer.html`.
- Estilo de módulos mixto en el servidor: archivos `.ts` que mezclan `import`/`export` con `require`/`module.exports`; `tsconfig.server.json` compila a CommonJS con `strict: false`.
- Archivos grandes (>300 líneas, riesgo de "god file"): `src/app/terminal/terminal-view/terminal-view.component.ts` (1226 líneas), `src/app/intents/models/intent-view.models.ts` (543), `src/app/workspace/tools-panel/tools-panel.component.ts` (459), `src/app/ai/ai-providers.ts` (447), `src/app/workspace/content-view/content-view.component.ts` (445), `server/services/approval-history.ts` (425), `server/services/aidlc.ts` (428), `src/app/workspace/workspace-view/workspace-view.component.ts` (464).
- Código muerto: `src/app/intents/intent-detail/intent-detail.component.ts` se conserva sin uso explícito según su propio comentario.
- Posible desajuste de estado: `server/services/aidlc.ts:394` calcula `workflowOpen: state.info.Status === 'In Progress'`, mientras `aidlc-state.md` de este intent usa `Status: Running`; puede marcar como cerrado un workflow abierto.
- `scripts/check-coverage.mjs` y `.prettierrc`/listas de `format:check` duplican listas de archivos que pueden desincronizarse (ya existe `format:check:all`).
- `server/services/project.ts` (`getProjectInfo`) asume una estructura de proyecto concreta (`frontend/`, `src/<módulo>/<capa>`, `src/migrations`, `docker-compose.yml`, `.nvmrc`) que no refleja la estructura real actual (`src/app/`, `server/`).
- Directorios temporales de pruebas presentes en `server/tests/` (`.activity-*`) sin ignorar en `.gitignore`.
- `node-pty` es dependencia nativa (puede fallar la instalación/compilación en algunos entornos); el servidor lo degrada con `available: false` y error 501.
- Claves API de proveedores IA persistidas localmente en `data/` (SQLite/JSON) vía `server/infra/db.ts` (`ai.config`); es almacenamiento local del usuario, pero no hay cifrado.
- `node:sqlite` se usa de forma opcional y experimental con fallback a JSON; `package.json` declara `node >= 18`, aunque el CI usa Node 22.

## Handoff Summary
- **Intent-relevant finding**: No existe todavía ningún código de `optionalPreConstructionReminders`, vista/pestaña Pre-Construction, renderizado de diagramas Mermaid `erDiagram` en Angular ni banner de transición Inception→Construction. Puntos de extensión existentes: rutas Angular en `src/app/app.routes.ts` y pestañas del shell en `src/app/app-shell/app-shell.component.ts:231-238` (`tabs` con claves `intents`, `workspace`, `approvals`, `activity`, `project`, `terminal` y botón `IA`); renderizador Markdown escapado en `src/app/document/models/document-view.models.ts` (funciones `renderMarkdown`/`renderMarkdownBlocks`) y `aidlc-content-view`; asset Mermaid servido por `server/routes/routes.ts:70-75` (`/vendor/mermaid.js` desde `node_modules/mermaid/dist/mermaid.min.js`, dependencia `mermaid` 12.4.1 en `package.json`); lectura de estado/etapas del intent en `server/services/aidlc.ts` (`parseState`, `intentDetail`, `stageFiles`, `listIntents`); aprobaciones del motor en `server/services/approvals.ts` y `server/services/store.ts`; persistencia local clave/valor en `server/infra/db.ts` (`getJSON`/`setJSON` sobre SQLite o JSON en `data/`, con migración de estado legado); protección de archivos de solo lectura en `server/services/files.ts:9-16` (`isEditable` solo `.md`, excluye `aidlc-state.md`, `memory.md` y directorios `audit`) y en `server/services/terminal-files.ts:26-27`; API de guardado optimista `PUT /api/file` (baseMtime) y `POST /api/agent/file`.
- **Risks / follow-up**: el proyecto tiene doble UI (Angular en `/app/` y UI vanilla heredada en `public/`); el mandato de equipo indica que Angular es la dirección única para trabajo nuevo y `public/` es legado. `README.md` está desactualizado respecto a la entrada `server.ts`/Angular. Cualquier nueva configuración `optionalPreConstructionReminders` debe decidir si vive en archivos del intent (`aidlc/...`) o en la BD local del visor (`data/`), respetando que la fuente de verdad de AI-DLC es el árbol de archivos y que `aidlc-state.md`, `memory.md` y `audit/` no son editables desde el visor; el historial de aprobaciones/pendientes se deriva del audit y de `.aidlc-sessions/plan-approval`. La vista de diseño deberá renderizar Mermaid de forma segura (la CSP `sandbox` existente aplica a `/raw` y previsualizaciones, y Angular sanitiza `[innerHTML]`); Mermaid hoy solo está expuesto como script vendor y no importado en la app Angular. El chequeo `workflowOpen` de `server/services/aidlc.ts:394` (`Status === 'In Progress'`) no coincide con `Status: Running` del estado actual y conviene verificarlo antes de basar en él la lógica de transición a Construction. Las pruebas no se ejecutaron (escaneo de solo lectura).
