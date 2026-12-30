# Code Structure

## Actualización focalizada — herramientas-terminal-vi (2026-12-30)

- `src/app/terminal/terminal-view/` contiene la UI de terminal partida en:
  - `terminal-view.component.ts` — 2146 líneas; controlador/componente standalone con plantilla extensa, árbol de archivos del intent, pestañas, editor, borradores en `localStorage`, vista previa Markdown/HTML/tabla/PDF/imagen/código, Mermaid, referencias relativas, zoom/pantalla completa, diálogo de intent y lógica de eventos SSE.
  - `agent-terminal.component.ts` — 882 líneas; componente flotante de xterm con `FitAddon`, `ResizeObserver`, suscripción SSE, arrastre/resize/maximizar/minimizar, Picture-in-Picture y menús de launcher/comandos rápidos.
  - `terminal-agents.component.ts` — 138 líneas; componente que consulta actividad histórica de agentes y se actualiza con eventos SSE.
  - `terminal-file.models.ts` — 142 líneas; modelos/adaptadores puros (`FileEditor`, `FileTabs`, `allowedTransitionActions`, `createStoredDraft`, `parseStoredDraft`, `recordAgentEdit`, `fileList`).
  - `terminal-launchers.ts` — 38 líneas; catálogo estático de launchers de UI (`opencode`, `claude`, `kiro-cli`, `other`).
  - `quick-commands.ts` — 158 líneas; catálogo de comandos rápidos de AI-DLC agrupados por gate/flujo/sesión/utilidad.
  - Specs unitarios: `terminal-view.component.spec.ts` (1614 líneas), `agent-terminal.component.spec.ts` (509), `terminal-agents.component.spec.ts` (146), `terminal-file.models.spec.ts` (114), `terminal-launchers.spec.ts` (20), `quick-commands.spec.ts` (31), `terminal-navigation.spec.ts` (176).
  - `acceptance/` contiene 11 specs de aceptación listados (no leídos íntegros en esta pasada).
- `src/app/intents/services/`:
  - `shared-event-stream.ts` — 105 líneas; clase `SharedEventStream` con Subjects `events`/`openings`, contador de consumidores, apertura/cierre único de `EventSource` y cambio de space sin callbacks tardíos.
  - `viewer-data.service.ts` — 246 líneas; ACL HTTP/SSE con `SharedEventStream`, signals de space activo, persistencia `aidlc-viewer.space` y errores `ViewerProblemError` (RFC 9457).
  - `viewer-state.service.ts` — 271 líneas; estado de intents/spaces con signals, suscripción SSE y toasts.
  - Specs completos: `shared-event-stream.spec.ts` (93), `viewer-data.service.spec.ts` (376), `viewer-state.service.spec.ts` (313).
- `src/app/shared/confirmation-dialog/confirmation-dialog.component.ts` — 48 líneas; `<dialog>` modal compartido con `cancelled`/`confirmed`.
- `src/app/cli/models/launch.models.ts` — 65 líneas; modelos/adaptadores de runners y `TerminalInfo`, compartido con `AgentTerminalComponent` (`adaptTerminalInfo`).
- Backend focalizado:
  - `server/routes/terminal-routes.ts` — 68 líneas; handler HTTP de `GET /api/agent`, `GET /api/agent/files` y cuatro `POST /api/agent/*`; autorización `trustedLocal` o `sameOrigin` + `x-viewer-token`; lectura de cuerpo con límites 64 KB/256 KB/4 KB; reenvía cuerpo a `agent.start(body || {})`.
  - `server/routes/terminal-file-routes.ts` — 60 líneas; `POST /api/agent/file` y `POST /api/agent/edited`; verifica `sameOrigin` + token o `edits.accepts`; confina a `config.projectRoot`; usa `terminalFiles`/`publishEdits`.
  - `server/routes/routes.ts` — 170 líneas; enrutador de assets (`/app/*`, `/vendor/*`, `/raw/*`), redirecciones y despacho a handlers de dominio; `handleTerminalFile` y `handleTerminal` se invocan en ese orden.
  - `server/services/agent.ts` — 349 líneas; fábrica `createTerminalService` con sesión PTY única, buffer circular de 400 KB, throttle 25 ms, detección de archivos en salida, `start/write/resize/stop/getBuffer/getFiles` y publicación SSE `agent`; `start` acepta `command` libre y lo inyecta tras 400 ms.
  - `server/services/command-catalog.ts` — 105 líneas; catálogo allowlisted de runners de `/aidlc` (`RUNNERS`: feature, bugfix, express, mvp, security-patch, compose), normalización de descripción y `buildLaunchCommand`; no se referencia desde terminal.
  - `server/services/terminal-files.ts` — 147 líneas; `terminalFiles(project, limit)` con `resolve`, `read`, `preview`, `write`, `modified`; confinamiento, rechazo de symlinks/nlink≠1/hidden/secretos, versión SHA-256, escritura atómica con temporal y `linkSync`/`renameSync`.
  - `server/adapters/pty-adapter.ts` — 82 líneas; `createNodePty` con carga opcional de `node-pty`, shell `ComSpec`/`cmd.exe` o `SHELL`/`bash -l`, inyección de `OPENCODE_CONFIG_CONTENT`, `VIEWER_EDIT_SESSION`, `VIEWER_EDIT_PORT` y cierre por `taskkill` en Windows.
  - `server/lib/http.ts` — 119 líneas; `send`, `PROBLEMS`, `problemBody`, `sendProblem`, `sendFailure`, `readBody`, `hostAllowed`, `sameOrigin`, `trustedLocal`; normaliza `{ error }` a `application/problem+json`.
  - `server/infra/config.ts` — 122 líneas; `APP_DIR`, `root`/`projectRoot` mutables, `port`, `token` aleatorio, `maxFile`, `maxRaw`, tipos MIME, `textExt`, listas `protectedNames`/`protectedDirs`, claves de recordatorios.
- `features/` y `features/steps/` leídos íntegros en su parte de terminal: `rediseno-terminal.feature`, `archivo-terminal.feature`, `retorno-terminal.feature`, `windows-terminal.feature` y sus steps; el resto de features/steps solo se listaron.
- `package.json` releído completo: scripts de build/test/lint/format, dependencias Angular 20 + Express 5 + `@xterm/xterm`/`@xterm/addon-fit` + `node-pty` + MCP + diff; no incluye Playwright ni addons search/links/serialize de xterm.
- Clasificación de los archivos focalizados: modelos/adaptadores puros (frontend), componentes UI (frontend), servicios/estado (frontend), handlers HTTP (backend), servicios de dominio (backend), adaptador de puerto (backend), utilidades HTTP/FS y configuración (backend), pruebas unitarias y BDD.

## Estructura histórica preservada

El resto conserva el escaneo del 2026-12-17, sin revalidación global. Los recuentos anteriores y afirmaciones de ausencia de ciclos/código muerto no constituyen comprobaciones actuales. Las líneas de los archivos del área focalizada se actualizaron en la sección anterior.

## Top-Level Layout

```text
.
|-- server.ts                 # Entrada: require('./server/app').start()
|-- server/                   # Backend Node/Express en TypeScript (compila a CommonJS en dist/)
|   |-- app.ts                # Creación de la app Express, arranque, parada
|   |-- infra/                # config.ts (configuración central), db.ts (SQLite/JSON)
|   |-- lib/                  # http.ts (RFC 9457, auth origen), fs-utils.ts (rutas seguras)
|   |-- adapters/             # ports.ts, pty-adapter.ts, mcp.ts
|   |-- routes/               # routes.ts + manejadores por dominio + route-adapters.ts + cli-routes.ts
|   |-- services/             # Lógica de dominio (20+ módulos, incluye command-catalog.ts y terminal-files.ts)
|   +-- *.d.ts                # Tipos para pasos BDD (activity, approvals, approval-history)
|-- src/                      # SPA Angular 20
|   |-- main.ts               # bootstrapApplication(AppShellComponent)
|   |-- index.html, styles.css
|   +-- app/
|       |-- app.config.ts, app.routes.ts
|       |-- app-shell/        # Shell raíz, pestañas, panel IA
|       |-- intents/          # Lista/detalle de intents, estado y ACL (incluye SharedEventStream)
|       |-- pipeline/         # Timeline, artefactos, métricas de tiempos
|       |-- document/         # Visor de documentos, modelos de render, contenido
|       |-- workspace/        # Editor/index/filtros/bloques/diff de artefactos
|       |-- approvals/        # Pendientes, historial, estado y ACL
|       |-- activity/         # Feed de actividad, modelos de eventos/toasts
|       |-- ai/               # Asistente IA (vista, acciones, modelos)
|       |-- project/          # Selector de carpeta de proyecto
|       |-- terminal/         # Terminal PTY, archivos, agentes (terminal-view/, terminal-launchers.ts, quick-commands.ts)
|       |-- cli/models/       # Modelos/adaptadores de runners y TerminalInfo
|       +-- shared/           # Toast y diálogo de confirmación
|-- features/                 # Escenarios BDD (Gherkin en español) y steps TS
|-- public/                   # UI heredada (index.html, viewer.html) + tailwind.css generado
|-- web/                      # Fuente Tailwind (tokens claro/oscuro) + Tailwind v4
|-- scripts/                  # check-coverage.mjs, terminal-edits.mjs, perfiles Karma
|-- .github/workflows/ci.yml  # Pipeline de CI (lint, formato, BDD, tests, cobertura, builds)
|-- angular.json, tsconfig*.json, karma.conf.cjs, cucumber.js, eslint.config.js
|-- package.json, package-lock.json, README.md
+-- (ignorados/no escaneados) node_modules/, dist/, coverage/, .angular/, .playwright-mcp/, data/, backups/, aidlc/
```

## File Classification

| Capa / Categoría | Ubicación | Archivos representativos | Responsabilidad |
|---|---|---|---|
| Model / Entity (frontend) | `src/app/**/models/`, `terminal-file.models.ts`, `ai-action.models.ts`, `cli/models/launch.models.ts` | `intent-view.models.ts`, `approval-view.models.ts`, `activity-view.models.ts`, `document-view.models.ts`, `workspace.models.ts`, `artifact-history.models.ts`, `block-actions.models.ts`, `pipeline-view.models.ts`, `pipeline-timing.models.ts`, `editor-context.models.ts`, `launch.models.ts`, `terminal-file.models.ts` | DTOs crudos, view models, adaptadores puros (`adapt*`, `parseProblem`, `renderMarkdown`, `calculateDiff`, `allowedTransitionActions`) |
| Controller / Handler (backend) | `server/routes/` | `routes.ts`, `workspace-routes.ts`, `approval-routes.ts`, `ai-routes.ts`, `artifact-history-routes.ts`, `terminal-routes.ts`, `terminal-file-routes.ts`, `windows-terminal-routes.ts`, `cli-routes.ts`, `route-adapters.ts` | Enrutado HTTP, validación de método/cuerpo/origen, códigos y formatos de respuesta |
| Service / UseCase (backend) | `server/services/` | `aidlc.ts`, `activity.ts`, `approvals.ts`, `approval-history.ts`, `agent.ts`, `command-catalog.ts`, `terminal-files.ts`, `ai.ts`, `ai-providers.ts`, `ai-context.ts`, `ai-project-context.ts`, `artifact-history.ts`, `file-service.ts`, `files.ts`, `git-edited-files.ts`, `project.ts`, `session-edits.ts`, `store.ts`, `watcher.ts`, `windows-terminal.ts`, `edit-observer.ts` | Reglas de dominio, lectura de árbol AI-DLC, catálogo CLI allowlisted, archivos, Git, PTY, watcher, SSE store |
| Repository / Persistence | `server/infra/db.ts`, archivos AI-DLC | `data/viewer.db` o `data/viewer.json`; `aidlc/` como fuente de verdad | Persistencia clave/valor local y lectura de estado desde archivos |
| Adapter / Port | `server/adapters/`, `server/lib/` | `ports.ts`, `pty-adapter.ts`, `mcp.ts`, `http.ts`, `fs-utils.ts` | Interfaces de puerto, adaptador node-pty, servidor MCP, utilidades HTTP/FS seguras |
| Middleware / Pipeline | `server/app.ts`, `routes.ts`, `routes/approval-routes.ts` | wrappers `Promise.resolve(handle).catch(next)`, comprobaciones `sameOrigin`/`trustedLocal`, error handler Express | Pipeline HTTP, autorización de origen/token, captura de errores |
| Configuration | raíz, `server/infra/config.ts` | `config.ts`, `angular.json`, `tsconfig*.json`, `karma.conf.cjs`, `cucumber.js`, `eslint.config.js`, `.prettierrc.json`, `web/tailwind.css` | Configuración de ejecución, build, lint, formato, pruebas y estilos |
| Service (frontend) | `src/app/**/services/` | `viewer-data.service.ts`, `shared-event-stream.ts`, `viewer-state.service.ts`, `approvals-data.service.ts`, `approvals-state.service.ts`, `activity-data.service.ts`, `selected-document.service.ts`, `ai-actions.service.ts`, `toast.service.ts`, `artifact-analyzer.service.ts`, `artifact-draft.service.ts`, `diff-engine.service.ts`, `markdown-render.service.ts`, `version-history-client.service.ts` | ACL HTTP/SSE, multiplexación SSE compartida, estado con signals, cachés, borradores, análisis Markdown, toasts |
| Component / UI (frontend) | `src/app/**/*.component.ts` | 30+ componentes standalone (ver `component-inventory.md`) | Vistas, paneles, formularios, renderizado seguro, accesibilidad y `data-testid` |
| Test (servidor) | `server/tests/` | `*.test.js`, `history-fixture.js`, `coverage-redirect.cjs` | Pruebas unitarias/integración con `node:test` y fixtures (fuera del foco focalizado) |
| Test (Angular) | `src/app/**/*.spec.ts`, `terminal-view/acceptance/` | specs por componente/servicio/modelo y specs de aceptación | Pruebas Karma/Jasmine y verificación de layout/interacción |
| Test (BDD) | `features/`, `features/steps/` | 23 `.feature` y 22 steps, incluyendo `rediseno-terminal`, `archivo-terminal`, `retorno-terminal` y `windows-terminal` | Escenarios Gherkin en español que validan modelos, ACL, transporte SSE y backend sin navegador (vía tsx/cjs) |
| Migration | `server/infra/config.ts`, `server/infra/db.ts`, `server/services/ai.ts` | `migrateLegacyState`, `migrateLegacy`, `LEGACY_MODELS` | Migración de `.viewer-state.json`, `.viewer-ai.json` y modelos retirados |
| Static / Asset | `public/`, `web/`, `src/styles.css`, `src/index.html` | `public/index.html`, `public/viewer.html`, `public/tailwind.css`, `web/tailwind.css` | UI heredada vanilla, CSS generado y tokens Tailwind |
| Script / Tooling | `scripts/`, `.github/workflows/` | `check-coverage.mjs`, `terminal-edits.mjs`, perfiles Karma, `ci.yml` | Plugin opencode de ediciones, umbral de cobertura, perfiles de viewport y CI |

## Code Patterns and Conventions

- **Backend**:
  - Archivos CommonJS/TS híbridos: cabecera `'use strict';` y habitualmente `export {};` + `require(...)` para módulos Node y `import`/`export` para tipos y algunos módulos; al final suelen declarar `export { ... }` y `module.exports = { ... }` a la vez.
  - Factorías con inyección de dependencias para testabilidad: `createStore(persistence)`, `createFileService(fs, isEditable, maxBytes)`, `createAiService(deps)`, `createProviderGateway(deps)`, `createProjectService(deps)`, `createTerminalService(pty, publish, config, statFile)`, `createTerminalHandler(deps)`, `createWindowsTerminalHandler(getHost)`, `createMcpAdapter(deps)`.
  - Configuración centralizada en `server/infra/config.ts` (`config` mutable para `root`/`projectRoot`, con `port`, `host`, límites, tipos MIME, fases, unidades, listas de protección).
  - Errores con `status` adjunto (`Object.assign(new Error(msg), { status })`) y mapeo centralizado a RFC 9457 en `lib/http.ts`.
  - Acceso al sistema de archivos siempre mediante `lib/fs-utils.ts` (`resolveSafe`, `readText`, `statSafe`, `listDir`, `collectFiles`) o comprobaciones explícitas de symlink/nlink en `terminal-files.ts`.
- **Frontend**:
  - Angular 20 standalone, `inject()` en lugar de constructores en su mayoría, signals (`signal`, `computed`, `effect`, `input`, `output`) y `takeUntilDestroyed`.
  - ACL pura en modelos (`Raw*` → `*View`, `parseProblem`, `eventTriggersRefresh`, `isSafeDocumentPath`) reutilizada por componentes, servicios y BDD.
  - Estado por feature: `ViewerStateService` (intents/pipeline), `ApprovalsStateService` (pendientes/historial), `ActivityDataService` (feed); servicios root `providedIn: 'root'`.
  - Transporte SSE centralizado: `SharedEventStream` mantiene un `EventSource` por propietario/space y `ViewerDataService.subscribeEvents()` lo comparte; no hay replay de mensajes.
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
    routeAdapters --> cliRoutes["routes/cli-routes.ts"]
    routeAdapters --> mcpAdapter["adapters/mcp.ts"]
    cliRoutes --> commandCatalog["services/command-catalog.ts"]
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

<!-- Text fallback: app compone routes, watcher y agent; routes delega en handlers (incluido cli-routes con command-catalog); handlers llaman servicios; agent publica en store; archivos y proyecto acceden a FS, Git y persistencia. Grafo actualizado en la ruta CLI/terminal según lectura focalizada; el resto proviene del grafo histórico, no revalidado por completo. -->

Las dependencias del frontend se organizan por feature: `app.routes.ts` carga perezosamente las vistas; las vistas consumen servicios de su feature y modelos; `ViewerDataService` (intents) actúa como ACL compartida y es reutilizada por `ApprovalsDataService` y `ActivityDataService` para el stream SSE compartido (`SharedEventStream`). `TerminalViewComponent` usa `HttpClient` directo, `ViewerDataService`, `ApprovalsStateService`, `SelectedDocumentService`, `AiActionsService`, `TerminalAgentsComponent`, `AgentTerminalComponent`, `ConfirmationDialogComponent` y `MermaidRendererComponent`. `AgentTerminalComponent` usa `HttpClient`, `ViewerDataService`, `@xterm/xterm`, `@xterm/addon-fit`, `ConfirmationDialogComponent`, `quick-commands.ts` y `terminal-launchers.ts`. `intent-view.models.ts` es el modelo transversal más consumido (intents, pipeline, document, approvals, activity, workspace, terminal). No se detectaron ciclos de importación directos problemáticos; `session-edits.ts` referencia `aidlc` de forma perezosa mediante `require` dentro de `editContext()`.
