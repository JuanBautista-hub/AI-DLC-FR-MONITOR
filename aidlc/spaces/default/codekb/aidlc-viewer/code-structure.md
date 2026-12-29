# Code Structure

## Actualización focalizada — retorno-terminal

- `src/app/app.routes.ts` mantiene vistas lazy y guard de salida Terminal. Nuevas áreas visibles por listado/rutas: `cli/`, `codekb/`, `live/`, `pre-construction/`; no se certifica lectura de su contenido completo.
- `src/app/terminal/terminal-view/terminal-view.component.ts` tiene 2126 líneas y combina UI, árbol de archivos, edición, borradores, overview y SSE. `terminal-agents.component.ts` consulta actividad; `agent-terminal.component.ts` posee xterm, resize/drag y suscripción propia. Clasificación: controladores/componentes de UI.
- Servicios root (`ViewerDataService`, `ViewerStateService`, `ApprovalsStateService`, `PreConstructionRemindersService`) separan ACL y estado pero no centralizan el transporte SSE. Propiedad y relaciones actuales en `component-inventory.md` y `dependencies.md`.
- Backend focalizado: `app.ts` (arranque HTTP), `routes/*.ts` (handlers), `services/store.ts` (estado/SSE), `agent.ts` (sesión PTY), `git-edited-files.ts` (consulta Git). Clasificación: configuración/composición, controladores, servicios y acceso externo.
- Pruebas leídas completas: `terminal-navigation.spec.ts` y `agent-terminal.component.spec.ts`; features completas: `archivo-terminal.feature`, `rediseno-terminal.feature`. Otros archivos de pruebas se listaron o se leyeron parcialmente; no se confunden con cobertura profunda.

## Estructura histórica preservada

El resto conserva el escaneo del 2026-12-17, sin revalidación global. Los recuentos anteriores y afirmaciones de ausencia de ciclos/código muerto no constituyen comprobaciones actuales.

## Top-Level Layout

```text
.
|-- server.ts                 # Entrada: require('./server/app').start()
|-- server/                   # Backend Node/Express en TypeScript (compila a CommonJS en dist/)
|   |-- app.ts                # Creación de la app Express, arranque, parada
|   |-- infra/                # config.ts (configuración central), db.ts (SQLite/JSON)
|   |-- lib/                  # http.ts (RFC 9457, auth origen), fs-utils.ts (rutas seguras)
|   |-- adapters/             # ports.ts, pty-adapter.ts, mcp.ts
|   |-- routes/               # routes.ts + manejadores por dominio + route-adapters.ts
|   |-- services/             # Lógica de dominio (20 módulos)
|   +-- *.d.ts                # Tipos para pasos BDD (activity, approvals, approval-history)
|-- src/                      # SPA Angular 20
|   |-- main.ts               # bootstrapApplication(AppShellComponent)
|   |-- index.html, styles.css
|   +-- app/
|       |-- app.config.ts, app.routes.ts
|       |-- app-shell/        # Shell raíz, pestañas, panel IA
|       |-- intents/          # Lista/detalle de intents, estado y ACL
|       |-- pipeline/         # Timeline, artefactos, métricas de tiempos
|       |-- document/         # Visor de documentos, modelos de render, contenido
|       |-- workspace/        # Editor/index/filtros/bloques/diff de artefactos
|       |-- approvals/        # Pendientes, historial, estado y ACL
|       |-- activity/         # Feed de actividad, modelos de eventos/toasts
|       |-- ai/               # Asistente IA (vista, acciones, modelos)
|       |-- project/          # Selector de carpeta de proyecto
|       |-- terminal/         # Terminal PTY, archivos, agentes
|       +-- shared/           # Toast y diálogo de confirmación
|-- features/                 # Escenarios BDD (Gherkin en español) y steps TS
|-- public/                   # UI heredada (index.html, viewer.html) + tailwind.css generado
|-- web/                      # Fuente Tailwind (tokens claro/oscuro) + Tailwind v4
|-- scripts/                  # check-coverage.mjs, terminal-edits.mjs, perfiles Karma
|-- .github/workflows/ci.yml  # Pipeline de CI (lint, formato, BDD, tests, cobertura, builds)
|-- angular.json, tsconfig*.json, karma.conf.cjs, cucumber.js, eslint.config.js
|-- package.json, package-lock.json, README.md
+-- (ignorados/no escaneados) node_modules/, dist/, coverage/, .angular/, data/, backups/, aidlc/
```

## File Classification

| Capa / Categoría | Ubicación | Archivos representativos | Responsabilidad |
|---|---|---|---|
| Model / Entity (frontend) | `src/app/**/models/`, `terminal-file.models.ts`, `ai-action.models.ts` | `intent-view.models.ts`, `approval-view.models.ts`, `activity-view.models.ts`, `document-view.models.ts`, `workspace.models.ts`, `artifact-history.models.ts`, `block-actions.models.ts`, `pipeline-view.models.ts`, `pipeline-timing.models.ts`, `editor-context.models.ts` | DTOs crudos, view models, adaptadores puros (`adapt*`, `parseProblem`, `renderMarkdown`, `calculateDiff`) |
| Controller / Handler (backend) | `server/routes/` | `routes.ts`, `workspace-routes.ts`, `approval-routes.ts`, `ai-routes.ts`, `artifact-history-routes.ts`, `terminal-routes.ts`, `terminal-file-routes.ts`, `windows-terminal-routes.ts`, `route-adapters.ts` | Enrutado HTTP, validación de método/cuerpo/origen, códigos y formatos de respuesta |
| Service / UseCase (backend) | `server/services/` | `aidlc.ts`, `activity.ts`, `approvals.ts`, `approval-history.ts`, `agent.ts`, `ai.ts`, `ai-providers.ts`, `ai-context.ts`, `ai-project-context.ts`, `artifact-history.ts`, `file-service.ts`, `files.ts`, `git-edited-files.ts`, `project.ts`, `session-edits.ts`, `store.ts`, `terminal-files.ts`, `watcher.ts`, `windows-terminal.ts`, `edit-observer.ts` | Reglas de dominio, lectura de árbol AI-DLC, streaming IA, archivos, Git, PTY, watcher, SSE store |
| Repository / Persistence | `server/infra/db.ts`, archivos AI-DLC | `data/viewer.db` o `data/viewer.json`; `aidlc/` como fuente de verdad | Persistencia clave/valor local y lectura de estado desde archivos |
| Adapter / Port | `server/adapters/`, `server/lib/` | `ports.ts`, `pty-adapter.ts`, `mcp.ts`, `http.ts`, `fs-utils.ts` | Interfaces de puerto, adaptador node-pty, servidor MCP, utilidades HTTP/FS seguras |
| Middleware / Pipeline | `server/app.ts`, `routes.ts`, `routes/approval-routes.ts` | wrappers `Promise.resolve(handle).catch(next)`, comprobaciones `sameOrigin`/`trustedLocal`, error handler Express | Pipeline HTTP, autorización de origen/token, captura de errores |
| Configuration | raíz, `server/infra/config.ts` | `config.ts`, `angular.json`, `tsconfig*.json`, `karma.conf.cjs`, `cucumber.js`, `eslint.config.js`, `.prettierrc.json`, `web/tailwind.css` | Configuración de ejecución, build, lint, formato, pruebas y estilos |
| Service (frontend) | `src/app/**/services/` | `viewer-data.service.ts`, `viewer-state.service.ts`, `approvals-data.service.ts`, `approvals-state.service.ts`, `activity-data.service.ts`, `selected-document.service.ts`, `ai-actions.service.ts`, `toast.service.ts`, `artifact-analyzer.service.ts`, `artifact-draft.service.ts`, `diff-engine.service.ts`, `markdown-render.service.ts`, `version-history-client.service.ts` | ACL HTTP/SSE, estado con signals, cachés, borradores, análisis Markdown, toasts |
| Component / UI (frontend) | `src/app/**/*.component.ts` | 28 componentes standalone (ver `component-inventory.md`) | Vistas, paneles, formularios, renderizado seguro, accesibilidad y `data-testid` |
| Test (servidor) | `server/tests/` | `*.test.js` (33), `history-fixture.js`, `coverage-redirect.cjs` | Pruebas unitarias/integración con `node:test` y fixtures |
| Test (Angular) | `src/app/**/*.spec.ts`, `terminal-view/acceptance/` | specs por componente/servicio/modelo y specs de aceptación | Pruebas Karma/Jasmine y verificación de layout/interacción |
| Test (BDD) | `features/`, `features/steps/` | 19 `.feature` + 19 `.steps.ts` | Escenarios Gherkin en español que validan modelos, ACL y backend sin navegador (vía tsx/cjs) |
| Migration | `server/infra/config.ts`, `server/infra/db.ts`, `server/services/ai.ts` | `migrateLegacyState`, `migrateLegacy`, `LEGACY_MODELS` | Migración de `.viewer-state.json`, `.viewer-ai.json` y modelos retirados |
| Static / Asset | `public/`, `web/`, `src/styles.css`, `src/index.html` | `public/index.html`, `public/viewer.html`, `public/tailwind.css`, `web/tailwind.css` | UI heredada vanilla, CSS generado y tokens Tailwind |
| Script / Tooling | `scripts/`, `.github/workflows/` | `check-coverage.mjs`, `terminal-edits.mjs`, perfiles Karma, `ci.yml` | Plugin opencode de ediciones, umbral de cobertura, perfiles de viewport y CI |

## Code Patterns and Conventions

- **Backend**:
  - Archivos CommonJS/TS híbridos: cabecera `'use strict';` y habitualmente `export {};` + `require(...)` para módulos Node y `import`/`export` para tipos y algunos módulos; al final suelen declarar `export { ... }` y `module.exports = { ... }` a la vez.
  - Factorías con inyección de dependencias para testabilidad: `createStore(persistence)`, `createFileService(fs, isEditable, maxBytes)`, `createAiService(deps)`, `createProviderGateway(deps)`, `createProjectService(deps)`, `createTerminalService(pty, publish, config, statFile)`, `createWorkspaceHandler(deps)`, `createApprovalHandler(deps)`, `createTerminalHandler(deps)`, `createWindowsTerminalHandler(getHost)`, `createMcpAdapter(deps)`.
  - Configuración centralizada en `server/infra/config.ts` (`config` mutable para `root`/`projectRoot`, con `port`, `host`, límites, tipos MIME, fases, unidades, listas de protección).
  - Errores con `status` adjunto (`Object.assign(new Error(msg), { status })`) y mapeo centralizado a RFC 9457 en `lib/http.ts`.
  - Acceso al sistema de archivos siempre mediante `lib/fs-utils.ts` (`resolveSafe`, `readText`, `statSafe`, `listDir`, `collectFiles`) o comprobaciones explícitas de symlink/nlink en `terminal-files.ts`.
- **Frontend**:
  - Angular 20 standalone, `inject()` en lugar de constructores en su mayoría, signals (`signal`, `computed`, `effect`, `input`, `output`) y `takeUntilDestroyed`.
  - ACL pura en modelos (`Raw*` → `*View`, `parseProblem`, `eventTriggersRefresh`, `isSafeDocumentPath`) reutilizada por componentes, servicios y BDD.
  - Estado por feature: `ViewerStateService` (intents/pipeline), `ApprovalsStateService` (pendientes/historial), `ActivityDataService` (feed); servicios root `providedIn: 'root'`.
  - Renderizado seguro: `renderMarkdown`/`renderMarkdownBlocks` escapan HTML; `DocumentContentComponent` usa `iframe sandbox=""` y rutas `/raw`; `SourceViewerComponent` escapa y resalta tokens; Angular sanitiza `[innerHTML]`.
  - Convenciones de accesibilidad y test: `data-testid` semánticos en kebab-case, `aria-*`, estados `loading/empty/partial/error/success` y mensajes en español.
  - Convenciones de nombres: archivos y selectores kebab-case (`app-*`, `aidlc-*`), clases PascalCase + sufijo `Component`/`Service`, identificadores en inglés/semi-inglés, textos de UI y comentarios en español.

## Internal Dependency Graph (resumen)

```mermaid
flowchart LR
    app["app.ts"] --> routesR["routes/routes.ts"]
    app --> watcher["services/watcher.ts"]
    app --> agent["services/agent.ts"]
    app --> config["infra/config.ts"]
    app --> http["lib/http.ts"]
    routesR --> routeAdapters["routes/route-adapters.ts"]
    routesR --> artifactHistoryRoutes["routes/artifact-history-routes.ts"]
    routesR --> terminalFileRoutes["routes/terminal-file-routes.ts"]
    routesR --> windowsRoutes["routes/windows-terminal-routes.ts"]
    routeAdapters --> wsRoutes["routes/workspace-routes.ts"]
    routeAdapters --> aiRoutes["routes/ai-routes.ts"]
    routeAdapters --> apprRoutes["routes/approval-routes.ts"]
    routeAdapters --> termRoutes["routes/terminal-routes.ts"]
    routeAdapters --> mcpAdapter["adapters/mcp.ts"]
    wsRoutes --> aidlc["services/aidlc.ts"]
    wsRoutes --> project["services/project.ts"]
    wsRoutes --> files["services/files.ts"]
    wsRoutes --> gitEdited["services/git-edited-files.ts"]
    wsRoutes --> sessionEdits["services/session-edits.ts"]
    apprRoutes --> approvals["services/approvals.ts"]
    apprRoutes --> approvalHistory["services/approval-history.ts"]
    apprRoutes --> store["services/store.ts"]
    apprRoutes --> activity["services/activity.ts"]
    aiRoutes --> ai["services/ai.ts"]
    ai --> aiProviders["services/ai-providers.ts"]
    ai --> aiContext["services/ai-context.ts"]
    ai --> aiProjectContext["services/ai-project-context.ts"]
    terminalFileRoutes --> terminalFiles["services/terminal-files.ts"]
    terminalFileRoutes --> editObserver["services/edit-observer.ts"]
    watcher --> approvals
    watcher --> activity
    watcher --> store
    watcher --> editObserver
    agent --> pty["adapters/pty-adapter.ts"]
    agent --> store
    project --> aidlc
    project --> watcher
    project --> db["infra/db.ts"]
    approvals --> aidlc
    approvals --> store
    activity --> aidlc
    activity --> store
    approvalHistory --> aidlc
    approvalHistory --> approvals
    editObserver --> sessionEdits
    editObserver --> terminalFiles
    editObserver --> store
    gitEdited --> terminalFiles
    files --> fileService["services/file-service.ts"]
    mcpAdapter --> store
    mcpAdapter --> aidlc
    mcpAdapter --> fsUtils["lib/fs-utils.ts"]
```

<!-- Text fallback: app compone routes, watcher y agent; routes delega en handlers; handlers llaman servicios; agent publica en store; archivos y proyecto acceden a FS, Git y persistencia. Grafo histórico, no revalidado por completo. -->

Las dependencias del frontend se organizan por feature: `app.routes.ts` carga perezosamente las vistas; las vistas consumen servicios de su feature y modelos; `ViewerDataService` (intents) actúa como ACL compartida y es reutilizada por `ApprovalsDataService` y `ActivityDataService` para SSE. `intent-view.models.ts` es el modelo transversal más consumido (intents, pipeline, document, approvals, activity, workspace, terminal). No se detectaron ciclos de importación directos problemáticos; `session-edits.ts` referencia `aidlc` de forma perezosa mediante `require` dentro de `editContext()`.
