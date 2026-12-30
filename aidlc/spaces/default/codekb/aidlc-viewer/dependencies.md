# Dependencies

## Dependencias focalizadas vigentes — herramientas-terminal-vi (2026-12-30)

Versiones declaradas revalidadas en `package.json`; no se verificó lockfile ni instalación. El grafo siguiente representa llamadas/imports leídos en el área focalizada:

```text
TerminalViewComponent -> HttpClient + ViewerDataService + ApprovalsStateService + SelectedDocumentService
TerminalViewComponent -> AiActionsService + TerminalAgentsComponent + AgentTerminalComponent + ConfirmationDialogComponent
TerminalViewComponent -> MermaidRendererComponent + SourceViewerComponent + MediaViewerComponent + DocumentContentComponent
TerminalViewComponent -> terminal-file.models (FileEditor, FileTabs, StoredDraft) + localStorage(DRAFT_STORAGE_KEY)
TerminalViewComponent -> Router (cambio de espacio) + /api/overview?edited=1 + /api/ls + /api/agent/file + /api/windows-terminal
TerminalAgentsComponent -> ActivityDataService -> ViewerDataService
AgentTerminalComponent -> HttpClient + ViewerDataService + @xterm/xterm + @xterm/addon-fit + ConfirmationDialogComponent
AgentTerminalComponent -> quick-commands + terminal-launchers + cli/models/launch.models (adaptTerminalInfo)
AgentTerminalComponent -> /api/agent (GET) + /api/agent/start|input|resize|stop (POST)
ViewerDataService -> SharedEventStream (una conexión compartida por space) + HttpClient + intent-view.models
ViewerStateService -> ViewerDataService + ToastService + Router + activity-view.models
SharedEventStream -> EventSource nativo + RxJS Subject/Observable
terminal-routes.ts -> agent.ts -> pty-adapter.ts (node-pty) + store.publish
terminal-file-routes.ts -> terminal-files.ts + session-edits.ts (edits) + edit-observer.ts (publishEdits) + infra/config.ts + lib/http.ts
routes.ts -> handleTerminalFile + handleTerminal + handleCli + otros handlers
handleCli (fuera del foco) -> command-catalog.ts (listRunners, buildLaunchCommand)
http.ts -> infra/config.ts (hostAllowed/sameOrigin usan config.port)
```

- `SharedEventStream` mantiene una conexión física por propietario/space y la cierra solo cuando el contador de consumidores llega a cero; `ViewerDataService.subscribeEvents()` devuelve `this.eventStream.events` (no crea conexiones por suscriptor). Esto corrige la afirmación histórica de fan-out.
- `terminal-launchers.ts` y `quick-commands.ts` son datos estáticos de UI sin dependencia del backend; `command-catalog.ts` es la allowlist de runners de `/aidlc` y no está importado por `terminal-routes.ts` ni por `agent.ts`.
- `agent.ts` depende de `pty-adapter.ts`, `store.publish`, `infra/config.ts`, `node:fs`/`node:path`; `start` acepta `command` libre y lo escribe en el shell tras 400 ms.
- `terminal-files.ts` depende de `intent-location.ts` (fuera del snapshot focal) y de `node:fs`/`node:path`/`node:crypto`; no depende de `aidlc.ts` ni de `store`.
- `pty-adapter.ts` depende de `session-edits.ts`, `infra/config.ts`, `node:child_process`, `node:url`, `node:path` y `node-pty` opcional.
- En el área focalizada no se detectaron ciclos directos: `SharedEventStream` no depende de Angular; `terminal-file-routes` importa `edits`/`publishEdits` y `terminal-files` es independiente; `agent.ts` importa `createNodePty` y `store` sin retorno hacia `terminal-routes`.

## Conocimiento histórico preservado

Tablas del 2026-12-17; fuera del foco no se revalidan imports, herramientas externas ni versiones resueltas. Las rutas de terminal resumidas abajo son históricas; el detalle vigente está arriba y en `api-documentation.md`.

## External Dependencies

### Runtime (`dependencies` de `package.json`)

| Paquete | Versión declarada | Uso |
|---|---|---|
| express | ^5.3.0 | Servidor HTTP de la aplicación |
| @modelcontextprotocol/sdk | ^1.32.2 | Implementación del servidor MCP Streamable HTTP en `/mcp` |
| node-pty | ^1.1.0 | Sesión PTY para la terminal embebida (nativa; carga opcional con fallback a `available: false`) |
| diff | ^9.0.0 | Cálculo de diferencias (usado en el modelo de diff del frontend y disponible en el servidor) |
| @angular/core, @angular/common, @angular/compiler, @angular/platform-browser, @angular/router | ^20.3.0 | Framework SPA Angular 20 |
| @angular/cdk | ~20.2.0 | Overlay/Portal (toasts) y estilos base |
| rxjs | ^7.8.2 | Programación reactiva en Angular (también `SharedEventStream`) |
| zone.js | ~0.15.0 | Detección de cambios Angular |
| tslib | ^2.8.1 | Helpers de compilación TypeScript |
| @fortawesome/fontawesome-free | ^7.3.1 | Iconos (CSS local y vendor) |
| @xterm/xterm | ^5.5.0 | Emulador de terminal web |
| @xterm/addon-fit | ^0.10.0 | Ajuste del terminal al contenedor (único addon xterm declarado) |
| mermaid | ^12.4.1 | Renderizado de diagramas en Angular mediante `MermaidRendererComponent` y asset vendor `/vendor/mermaid.js` |

### Desarrollo (`devDependencies` de `package.json`)

| Paquete | Versión declarada | Uso |
|---|---|---|
| @angular/build, @angular/cli, @angular/compiler-cli | ^20.3.0 | Build y pruebas de la SPA |
| @cucumber/cucumber | ^13.3.0 | Runner BDD Gherkin |
| tsx | ^4.23.15 | Ejecución/carga de TypeScript en steps BDD y cobertura de servidor |
| @tailwindcss/cli, tailwindcss | ^4.3.5 | Compilación y utilidades Tailwind CSS |
| typescript | ~5.9.3 | Compilador TypeScript (servidor y Angular) |
| karma, karma-chrome-launcher, karma-coverage, karma-jasmine, karma-jasmine-html-reporter, jasmine-core, @types/jasmine | ^6.4.0 / ^3.2.0 / ^2.2.1 / ^5.1.0 / ^2.1.0 / ^5.12.0 / ^5.1.0 | Pruebas unitarias Angular y cobertura en ChromeHeadless |
| eslint, typescript-eslint, @typescript-eslint/parser | ^10.16.0 / ^8.75.0 | Lint (flat config) |
| prettier | ^3.10.2 | Formato de código |
| @types/express | ^5.0.6 | Tipos de Express para el servidor |

### Transitive/Indirect Dependency Notes

- Lockfile: `package-lock.json` con `lockfileVersion: 3`.
- `@typescript-eslint/parser` se usa directamente en `eslint.config.js` pero no figura como dependencia directa explícita en `package.json` (viene transitivamente por `typescript-eslint`); conviene declararlo si se quiere fijar la versión.
- `@angular/cdk` está en `~20.2.0` mientras el resto de Angular está en `^20.3.0`; es alineable si se requiere uniformidad de versión menor.
- `node-pty` requiere compilación nativa/herramientas de compilación en la máquina; el servidor tolera su ausencia (`server/adapters/pty-adapter.ts` captura el error de `require`).
- `node:sqlite` no es dependencia npm: es módulo nativo de Node (experimental en Node 22), usado si está disponible con fallback a JSON (`server/infra/db.ts`).
- GitHub Actions usa `actions/checkout@v4` y `actions/setup-node@v4` (Node 22, caché npm).
- No hay `@playwright/test`, ni addons `@xterm/addon-search`/`@xterm/addon-links`/`@xterm/addon-serialize`, ni librería de SSE externa; el intent los necesitaría añadir si se eligen esas vías.

## Internal Cross-Module Dependencies

### Backend (`server/`)

| Módulo | Dependencias internas principales |
|---|---|
| `server.ts` | `server/app.ts` |
| `server/app.ts` | `infra/config.ts`, `lib/fs-utils.ts`, `lib/http.ts`, `routes/routes.ts`, `services/watcher.ts`, `services/agent.ts` |
| `routes/routes.ts` | `infra/config.ts`, `lib/fs-utils.ts`, `lib/http.ts`, `routes/route-adapters.ts`, `routes/artifact-history-routes.ts`, `routes/terminal-file-routes.ts`, `routes/windows-terminal-routes.ts` |
| `routes/route-adapters.ts` | `routes/ai-routes.ts`, `routes/approval-routes.ts`, `routes/terminal-routes.ts`, `routes/workspace-routes.ts`, `routes/cli-routes.ts`, `adapters/mcp.ts`, `lib/http.ts`, `infra/config.ts`, `services/store.ts`, `services/aidlc.ts`, `lib/fs-utils.ts`, `services/ai.ts`, `services/agent.ts`, `services/approvals.ts`, `services/approval-history.ts`, `services/activity.ts`, `services/project.ts`, `services/files.ts`, `services/command-catalog.ts` |
| `routes/workspace-routes.ts` | `services/session-edits.ts`, `services/git-edited-files.ts`, `adapters/pty-adapter.ts`, `services/files.ts` (vía deps), `services/aidlc.ts` (vía deps), `services/project.ts` (vía deps) |
| `routes/approval-routes.ts` | `services/store.ts`, `services/approvals.ts`, `services/approval-history.ts`, `services/activity.ts` (vía deps), `lib/http.ts`, `infra/config.ts` |
| `routes/ai-routes.ts` | `services/ai.ts` (vía deps), `adapters/ports.ts`, `lib/http.ts` |
| `routes/artifact-history-routes.ts` | `infra/config.ts`, `lib/http.ts`, `services/artifact-history.ts` |
| `routes/terminal-file-routes.ts` | `infra/config.ts`, `lib/http.ts`, `services/terminal-files.ts`, `services/session-edits.ts`, `services/edit-observer.ts` |
| `routes/terminal-routes.ts` | `services/agent.ts` (vía deps), `lib/http.ts`, `adapters/ports.ts` |
| `routes/cli-routes.ts` (fuera del foco) | `services/command-catalog.ts`, `lib/http.ts`, `services/agent.ts` (por lectura de `routes.ts`/grep) |
| `routes/windows-terminal-routes.ts` | `infra/config.ts`, `lib/http.ts`, `services/windows-terminal.ts` |
| `services/aidlc.ts` | `infra/config.ts`, `lib/fs-utils.ts` |
| `services/activity.ts` | `infra/config.ts`, `lib/fs-utils.ts`, `services/aidlc.ts`, `services/store.ts` |
| `services/approvals.ts` | `infra/config.ts`, `lib/fs-utils.ts`, `services/aidlc.ts`, `services/store.ts`, `node:crypto` |
| `services/approval-history.ts` | `infra/config.ts`, `lib/fs-utils.ts`, `services/aidlc.ts`, `services/approvals.ts`, `node:crypto` |
| `services/store.ts` | `infra/db.ts`, `node:crypto`, `node:util` |
| `services/files.ts` | `services/file-service.ts`, `infra/config.ts`, `lib/fs-utils.ts`, `lib/http.ts`, `node:crypto` |
| `services/terminal-files.ts` | `services/intent-location.ts`, `node:fs`, `node:path`, `node:crypto` |
| `services/git-edited-files.ts` | `services/terminal-files.ts`, `node:child_process`, `node:fs`, `node:path` |
| `services/session-edits.ts` | `node:crypto`; `require('./aidlc')` perezoso en `editContext()` |
| `services/edit-observer.ts` | `infra/config.ts`, `services/session-edits.ts`, `services/terminal-files.ts`, `services/store.ts`, `node:fs`, `node:path` |
| `services/watcher.ts` | `infra/config.ts`, `services/store.ts`, `services/aidlc.ts`, `services/approvals.ts`, `services/activity.ts`, `services/edit-observer.ts`, `node:fs` |
| `services/project.ts` | `infra/config.ts`, `infra/db.ts`, `lib/fs-utils.ts`, `services/aidlc.ts`, `services/watcher.ts`, `adapters/ports.ts` |
| `services/agent.ts` | `adapters/pty-adapter.ts`, `adapters/ports.ts`, `infra/config.ts`, `services/store.ts`, `node:fs`, `node:path` |
| `services/command-catalog.ts` | `node` puro (sin imports internos); `export type RunnerKind/RunnerOption/LaunchResult` |
| `services/ai.ts` | `infra/config.ts`, `infra/db.ts`, `lib/fs-utils.ts`, `services/ai-providers.ts`, `services/ai-context.ts`, `services/ai-project-context.ts`, `adapters/ports.ts`, `node:crypto`, `node:path` |
| `services/ai-providers.ts` | `services/ai-context.ts` (`httpError`) |
| `services/ai-context.ts` | `node:path` |
| `services/ai-project-context.ts` | `node:fs`, `node:path` |
| `services/artifact-history.ts` | `node:child_process`, `node:fs/promises`, `node:path` (independiente) |
| `services/windows-terminal.ts` | `node:child_process`, `node:path` |
| `adapters/pty-adapter.ts` | `infra/config.ts`, `services/session-edits.ts`, `node:child_process`, `node:url`, `node:path`, `node-pty` opcional |
| `adapters/mcp.ts` | `infra/config.ts`, `lib/http.ts`, `@modelcontextprotocol/sdk` (import dinámico) |
| `lib/http.ts` | `infra/config.ts` (`hostAllowed`/`sameOrigin`), `node:http` tipos |

### Frontend (`src/app/`)

| Módulo | Dependencias internas principales |
|---|---|
| `app.config.ts` | `app.routes.ts`, `@angular/common/http`, `@angular/router` |
| `app.routes.ts` | Componentes de vista perezosos (`intents-view`, `pipeline-view`, `document-viewer`, `workspace-view`, `activity-view`, `approvals-view`, `project-picker`, `terminal-view`, vistas live/codekb/design) |
| `app-shell.component.ts` | `ApprovalsStateService`, `AiActionsService`, `AiViewComponent`, `viewer-state`, router |
| `intents/services/viewer-data.service.ts` | `intents/models/intent-view.models.ts`, `shared-event-stream.ts`, `HttpClient`, `EventSource` |
| `intents/services/shared-event-stream.ts` | `rxjs`, `intent-view.models.ts` (`ViewerEvent`) |
| `intents/services/viewer-state.service.ts` | `ViewerDataService`, `ToastService`, `activity-view.models.ts` (`toastFromViewerEvent`), `Router` |
| `approvals/services/approvals-data.service.ts` | `approvals/models/approval-view.models.ts`, `ViewerDataService`, `intent-view.models.ts` |
| `approvals/services/approvals-state.service.ts` | `ApprovalsDataService`, `ToastService`, `approval-view.models.ts` |
| `activity/services/activity-data.service.ts` | `activity/models/activity-view.models.ts`, `ViewerDataService` |
| `workspace/**` | `ViewerDataService`, `AiActionsService`, `SelectedDocumentService`, `VersionHistoryClient`, `DiffEngine`, `MarkdownRenderService`, `ArtifactAnalyzerService`, `ArtifactDraftService`, `document/models/document-view.models.ts`, `document/models/markdown-file-reference.ts` |
| `workspace/services/version-history-client.service.ts` | `HttpClient`, `workspace/models/artifact-history.models.ts` |
| `workspace/services/diff-engine.service.ts` | `VersionHistoryClient`, `workspace/models/artifact-history.models.ts` (`calculateDiff`) |
| `workspace/services/markdown-render.service.ts` | `document/models/document-view.models.ts` (`renderMarkdownBlocks`) |
| `document/document-viewer.component.ts` | `ViewerDataService`, `ArtifactDraftService`, `SelectedDocumentService`, `DocumentContentComponent`, `document/models/*` |
| `terminal/terminal-view/terminal-view.component.ts` | `HttpClient`, `Router`, `ViewerDataService`, `ApprovalsStateService`, `SelectedDocumentService`, `AiActionsService`, `ApprovalsPanelComponent`, `SourceViewerComponent`, `MediaViewerComponent`, `DocumentContentComponent`, `TerminalAgentsComponent`, `AgentTerminalComponent`, `ConfirmationDialogComponent`, `MermaidRendererComponent`, `terminal-file.models.ts`, `document/models/*` |
| `terminal/terminal-view/agent-terminal.component.ts` | `HttpClient`, `ViewerDataService`, `ConfirmationDialogComponent`, `@xterm/xterm`, `@xterm/addon-fit`, `quick-commands.ts`, `terminal-launchers.ts`, `cli/models/launch.models.ts` |
| `terminal/terminal-view/terminal-agents.component.ts` | `ActivityDataService`, `activity/models/activity-view.models.ts`, `intents/models/intent-view.models.ts` |
| `ai/ai-view.component.ts` | `AiActionsService`, `ai-action.models.ts`, `HttpClient`, `fetch` |
| `intents/intents-view.component.ts` | `IntentListComponent`, `PipelineViewComponent`, `ViewerStateService` |
| `pipeline/pipeline-view.component.ts` | `ViewerStateService`, `ViewerDataService`, `DocumentViewerComponent`, `PipelineTimelineComponent`, `StageArtifactsComponent`, `pipeline/models/*` |
| Componentes de documento/workspace/terminal | `document/models/*`, `workspace/models/*`, `intents/models/intent-view.models.ts` |

### Dependencias circulares

- En el área focalizada no se detectaron ciclos de importación directos: `SharedEventStream` no importa Angular; `terminal-file-routes.ts` importa `terminal-files.ts`, `session-edits.ts` y `edit-observer.ts` sin retorno; `agent.ts` importa `pty-adapter.ts` y `store` sin retorno.
- Históricamente, `server/services/session-edits.ts` evita un ciclo con `aidlc.ts` usando `require('./aidlc')` dentro de `editContext()`.
- En frontend, `intent-view.models.ts` actúa como módulo transversal sin dependencias de Angular; los servicios de features dependen de él, no al revés.
