# Component Inventory

## Inventario focalizado vigente

Solo los tres componentes de este apartado se declaran verificados en el alcance actual; son cortes funcionales de los componentes históricos, no una revalidación completa de estos. Los archivos individuales están en `reverse-engineering-timestamp.md`.

### Ciclo de navegación Terminal e Intents

- Shell persistente con `router-outlet`, servicios root y vistas lazy; sin estrategia personalizada de reutilización en `app.config.ts:7-12`. Rutas Intents y Terminal en `app.routes.ts:7-10,57-61`.
- Shell arranca aprobaciones y carga recordatorios al seleccionar intent (`app-shell.component.ts:268-272,301-305`); Intents carga estado y selecciona preferido (`intents-view.component.ts:28-38`); Pipeline usa el mismo estado root y destruye solo su suscripción de artefactos y reloj (`pipeline-view.component.ts:244-252`).
- Terminal recrea estado de vista y consulta overview/árbol; cierre de SSE propio en destroy (`terminal-view.component.ts:1573-1727`). Guard de salida preserva borradores y bloquea mientras editor ocupado (`1616-1625`).
- Dependencias: Router, HttpClient, ViewerStateService, ViewerDataService, ApprovalsStateService, PreConstructionRemindersService, TerminalAgentsComponent. La instancia singleton del servicio no implica transporte singleton.

### Transporte SSE y consumidores persistentes

| Propietario | Transporte | Apertura | Liberación / persistencia |
|---|---|---|---|
| ApprovalsStateService root | EventSource general vía ApprovalsDataService | `approvals-state.service.ts:60-64,163-185`; data `55-58` | destroy del servicio, `89-93`, no al cambiar ruta |
| ViewerStateService root | EventSource general | `viewer-state.service.ts:121-126,164-174` | destroy `176-184` o reset `227-241`; continúa tras Intents |
| PreConstructionRemindersService root | EventSource general | `pre-construction-reminders.service.ts:377-386` | destroy `296-305` |
| PreConstructionRemindersService root | fetch SSE recordatorios | mismo archivo `389-429` | abort al cambiar carga/space o destroy; no depende de visibilidad del banner |
| TerminalViewComponent | EventSource propio | `terminal-view.component.ts:1573-1592` | destroy `1612-1614` |
| TerminalAgentsComponent | EventSource general vía ActivityDataService | `terminal-agents.component.ts:106-115`; data `49-52` | destroy `118-121` |
| AgentTerminalComponent opcional | EventSource general | `agent-terminal.component.ts:283-296` | destroy `299-309` |

El observable general crea una conexión por suscriptor (`viewer-data.service.ts:116-148`); los servicios delegantes reutilizan el método, **no una conexión**. El servidor store mantiene snapshot/heartbeat y elimina suscriptor en close (`store.ts:274-302`); Pre-Construction mantiene conexión propia autenticada y heartbeat (`pre-construction-routes.ts:273-313`). El servidor HTTP y las suscripciones generales son por proceso/space según API; no WebSocket en este trayecto.

### Rehidratación de terminal PTY

- `AgentTerminalComponent`: crea xterm y FitAddon en AfterViewInit, carga estado/buffer de GET `/api/agent`, dispone xterm y recursos en destroy; no detiene PTY (`agent-terminal.component.ts:257-327`).
- `createTerminalService`: sesión y buffer backend persistentes entre vistas (`server/services/agent.ts:44-70,327-349`); `start()` reinicia solo bajo acción explícita (`210-271`), `stop()` es explícito (`298-324`).
- `createTerminalHandler`: lecturas de info/buffer/files y cuatro acciones POST (`terminal-routes.ts:26-65`); `gitEditedFiles` deduplica consulta con timeout 2500 ms (`git-edited-files.ts:8-12,31,55-57`).
- Dependencias: xterm/addon-fit, HttpClient, ViewerDataService, node-pty por adaptador y store SSE. Abrir/cerrar vista no debe matar sesión backend.

## Inventario histórico preservado

Inventario del 2026-12-17, conservado fuera del foco. Sus encabezados no declaran cobertura profunda actual; recuentos y descripciones históricas pueden estar desactualizados.

### Servidor HTTP y enrutador

- **Responsabilidad**: arranque del proceso, app Express, resolución de rutas estáticas/de UI, despacho a manejadores de dominio, composición de dependencias, configuración central y utilidades HTTP/FS seguras.
- **Archivos**: `server.ts`, `server/app.ts`, `server/routes/routes.ts`, `server/routes/route-adapters.ts`, `server/routes/workspace-routes.ts`, `server/routes/approval-routes.ts`, `server/routes/ai-routes.ts`, `server/routes/artifact-history-routes.ts`, `server/routes/terminal-routes.ts`, `server/routes/terminal-file-routes.ts`, `server/routes/windows-terminal-routes.ts`, `server/infra/config.ts`, `server/infra/db.ts`, `server/lib/http.ts`, `server/lib/fs-utils.ts`, `server/adapters/ports.ts`.
- **Dependencias**: Express 5, `node:http`, `node:fs`/`node:path`, `node:sqlite` (opcional), servicios de dominio.
- **Notas**: `route-adapters.ts` es la raíz de composición; `routes.ts` sirve vendor (`mermaid`, `xterm`, `fontawesome`) y `/app/*`; `config.ts` descubre `APP_DIR` por `package.json`, mantiene `root`/`projectRoot` mutables y migra `.viewer-state.json`; `db.ts` implementa almacén clave/valor JSON con SQLite/JSON fallback.

### Dominio AI-DLC y auditoría

- **Responsabilidad**: leer y modelar el espacio AI-DLC (spaces, intents, estado, etapas, unidades, audit), derivar la actividad en vivo, calcular aprobaciones pendientes del motor e historial durable de decisiones, y traducir el audit a feed de actividad.
- **Archivos**: `server/services/aidlc.ts`, `server/services/activity.ts`, `server/services/approvals.ts`, `server/services/approval-history.ts`, `server/activity.d.ts`, `server/approvals.d.ts`, `server/approval-history.d.ts`.
- **Dependencias**: `infra/config.ts`, `lib/fs-utils.ts`, `services/store.ts`, `node:crypto`.
- **Notas**: `aidlc.ts` expone `parseState`, `parseAudit`, `listIntents`, `intentDetail`, `stageFiles`, `deriveLive`, `reconcileLive`; `approvals.ts` lee `.aidlc-sessions/plan-approval` y `aidlc-state.md`; `approval-history.ts` agrega decisiones de todos los intents y pagina por decisiones.

### Store de estado y SSE

- **Responsabilidad**: mantener en memoria aprobaciones, notificaciones y suscriptores SSE; persistir aprobaciones locales; difundir eventos (`snapshot`, `notify`, `approval`, `decision`, `sync`) con heartbeat; exponer espera de decisión (long-poll).
- **Archivos**: `server/services/store.ts`.
- **Dependencias**: `node:crypto`, `node:util`, `server/infra/db.ts`.
- **Notas**: `createStore` inyecta persistencia (`approvals.local`); `syncExternal` sincroniza aprobaciones del motor con `readOnly: true`; `subscribe` escribe snapshot inicial y ping cada 25 s.

### Archivos, edición y watcher

- **Responsabilidad**: resolver rutas confinadas, determinar editabilidad de `.md`, guardar con copia de seguridad y control optimista, servir `/raw` con CSP, leer/escribir archivos de terminal con controles estrictos, rastrear ediciones de sesión/Git, observar cambios en disco y gestionar la selección de proyecto.
- **Archivos**: `server/services/files.ts`, `server/services/file-service.ts`, `server/services/terminal-files.ts`, `server/services/git-edited-files.ts`, `server/services/session-edits.ts`, `server/services/edit-observer.ts`, `server/services/watcher.ts`, `server/services/project.ts`.
- **Dependencias**: `infra/config.ts`, `infra/db.ts`, `lib/fs-utils.ts`, `lib/http.ts`, `services/aidlc.ts`, `services/approvals.ts`, `services/activity.ts`, `services/store.ts`, `server/lib/fs-utils.ts`, `node:child_process`.
- **Notas**: `protectedNames` = `aidlc-state.md`, `memory.md`; `protectedDirs` = `audit`; `watcher.ts` vigila raíz (active-space), espacio activo recursivo y `plan-approval`; `project.ts` permite cambiar `root`/`projectRoot` en caliente.

### Terminal PTY y Windows Terminal

- **Responsabilidad**: sesión de terminal PTY embebida en la web (shell del sistema), buffer/throttle de salida y detección de archivos mencionados, inyección del plugin de ediciones de opencode, lanzamiento externo de Windows Terminal (ventana/pestaña) en la carpeta del proyecto.
- **Archivos**: `server/services/agent.ts`, `server/adapters/pty-adapter.ts`, `server/services/windows-terminal.ts`, `server/routes/terminal-routes.ts`, `server/routes/windows-terminal-routes.ts`, `scripts/terminal-edits.mjs`.
- **Dependencias**: `node-pty`, `node:fs`/`node:path`/`node:url`/`node:child_process`, `services/store.ts`, `infra/config.ts`.
- **Notas**: `agent.ts` emite eventos SSE `agent`; `pty-adapter.ts` ejecuta `cmd.exe` en Windows o `bash -l` en Unix y pasa `VIEWER_EDIT_SESSION`/`VIEWER_EDIT_PORT`; `windows-terminal.ts` solo acepta `win32` y rutas absolutas/UNC válidas.

### Historial Git de artefactos

- **Responsabilidad**: resolver de forma canónica un artefacto `.md` bajo `aidlc/`, consultar su historial Git (`git log --raw`) y devolver el contenido de una revisión con límites de tamaño/tiempo.
- **Archivos**: `server/services/artifact-history.ts`, `server/routes/artifact-history-routes.ts`.
- **Dependencias**: `node:child_process`, `node:fs/promises`, `node:path`, `infra/config.ts`, `lib/http.ts`.
- **Notas**: `canonicalArtifact` valida prefijo `aidlc/`, extensión `.md`, realpath dentro de la raíz; `runGit` desactiva variables `GIT_*` heredadas, usa `shell:false`, timeout 10 s y límites de stdout/stderr.

### Asistente IA backend

- **Responsabilidad**: configurar proveedor/modelo/clave (persistido en `ai.config`), listar modelos, construir contexto documental y de proyecto, resolver proveedor y transmitir la respuesta en streaming con reintentos y mapeo de errores.
- **Archivos**: `server/services/ai.ts`, `server/services/ai-providers.ts`, `server/services/ai-context.ts`, `server/services/ai-project-context.ts`, `server/routes/ai-routes.ts`.
- **Dependencias**: `infra/config.ts`, `infra/db.ts`, `lib/fs-utils.ts`, `adapters/ports.ts`, `node:crypto`, `fetch` global.
- **Notas**: `ai-project-context.ts` busca solo en artefactos del intent activo y `codekb/`, excluye archivos sensibles y `audit`, limita a 200 archivos/300 directorios/profundidad 10 y devuelve hasta 5 fragmentos; `ai-context.ts` limita 40 archivos, 60k chars/archivo y 200k totales, y bloquea `.env`.

### Servidor MCP

- **Responsabilidad**: exponer un servidor MCP Streamable HTTP en `/mcp` con herramientas de notificación, aprobaciones, intents y lectura de archivos de `aidlc/`.
- **Archivos**: `server/adapters/mcp.ts`, `server/routes/route-adapters.ts` (creación del adaptador).
- **Dependencias**: `@modelcontextprotocol/sdk`, `node:crypto`, `infra/config.ts`, `lib/http.ts`, `services/store.ts`, `services/aidlc.ts`, `lib/fs-utils.ts`.
- **Notas**: 9 herramientas; sesiones en `Map`; `AIDLC_MCP_TOKEN` opcional; logging de depuración con `AIDLC_MCP_DEBUG`; errores JSON-RPC propios frente a los problemas RFC 9457 de la API REST.

### App Angular shell y rutas

- **Responsabilidad**: bootstrap de la SPA, configuración de providers, enrutado con carga perezosa, shell con pestañas de navegación, badge de aprobaciones pendientes, panel modal/drawer del asistente IA y toasts/diálogos compartidos.
- **Archivos**: `src/main.ts`, `src/index.html`, `src/styles.css`, `src/app/app.config.ts`, `src/app/app.routes.ts`, `src/app/app-shell/app-shell.component.ts`, `src/app/shared/toast/*`, `src/app/shared/confirmation-dialog/*`.
- **Dependencias**: `@angular/core`, `@angular/router`, `@angular/common/http`, `@angular/cdk` (Overlay/Portal), RxJS, `zone.js`, Tailwind CSS/Font Awesome, servicios de features.
- **Notas**: rutas `/intents`, `/pipeline`, `/document`, `/workspace`, `/activity`, `/approvals`, `/project`, `/terminal` (con `canDeactivate`), `/ai` → `/intents?assistant=1`, `**` → `intents`. Pestañas definidas en `AppShellComponent.tabs` (`intents`, `workspace`, `approvals`, `activity`, `project`, `terminal`). Componentes: `AppShellComponent`, `ToastComponent`, `ConfirmationDialogComponent`.

### App Angular Intents y Pipeline

- **Responsabilidad**: mostrar lista de intents con búsqueda, detalle reconciliado (fases/etapas, progreso, estado en vivo), timeline de pipeline con métricas de tiempos y artefactos por etapa; refresco por SSE.
- **Archivos**: `src/app/intents/**` (`intents-view`, `intent-list`, `intent-detail` sin uso, `models/intent-view.models.ts`, `services/viewer-data.service.ts`, `services/viewer-state.service.ts`), `src/app/pipeline/**` (`pipeline-view`, `pipeline-timeline`, `stage-artifacts`, `models/pipeline-view.models.ts`, `models/pipeline-timing.models.ts`).
- **Dependencias**: `HttpClient`, RxJS, `EventSource('/api/events')`, `ToastService`, modelos compartidos; `PipelineViewComponent` monta `DocumentViewerComponent` y navega a `/workspace` para Markdown.
- **Notas**: `intent-view.models.ts` incluye los adaptadores puros (`adaptIntentList`, `adaptIntentDetail`, `adaptStageFiles`, `adaptDocument`, `parseProblem`, `isSafeDocumentPath`, `rawUrl`, `documentKindFromPath`). Componentes: `IntentsViewComponent`, `IntentListComponent`, `IntentDetailComponent`, `PipelineViewComponent`, `PipelineTimelineComponent`, `StageArtifactsComponent`.

### App Angular Documento

- **Responsabilidad**: visor reutilizable de documentos (Markdown escapado, JSON, tablas, imágenes, HTML sandbox, texto/código), zoom/pantalla completa/marcadores, navegación por enlaces internos Markdown, edición con borradores y detección de conflictos, y renderizado seguro de código/JSON.
- **Archivos**: `src/app/document/**` (`document-viewer`, `document-content`, `source-viewer`, `media-viewer`, `models/document-view.models.ts`, `models/source-file-type.ts`, `models/markdown-file-reference.ts`, `services/selected-document.service.ts`).
- **Dependencias**: `ViewerDataService`, `ArtifactDraftService`, `SelectedDocumentService`, `DomSanitizer`, `/api/file`, `/raw/*`.
- **Notas**: `renderMarkdown`/`renderMarkdownBlocks` escapan HTML y soportan bloques para acciones; `DocumentContentComponent` usa `<iframe sandbox="">` para HTML; `SourceViewerComponent` resalta tokens y formatea JSON. Componentes: `DocumentViewerComponent`, `DocumentContentComponent`, `SourceViewerComponent`, `MediaViewerComponent`.

### App Angular Workspace

- **Responsabilidad**: workspace de artefactos Markdown con índice H1–H6, filtros de tareas pendientes/invariantes, pestañas Previa/Raw/Diff, acciones por bloque (editar, preguntar IA, resumir, verificar invariantes), editor con borradores y plantillas, panel de herramientas IA (contexto, comparar etapas, consultas rápidas y acciones de sección) y sincronización por SSE.
- **Archivos**: `src/app/workspace/**` (`workspace-view`, `outline-panel`, `content-view`, `editor-panel`, `tools-panel`, `block-actions`, `models/workspace.models.ts`, `models/editor-context.models.ts`, `models/artifact-history.models.ts`, `models/block-actions.models.ts`, `services/artifact-analyzer.service.ts`, `services/artifact-draft.service.ts`, `services/diff-engine.service.ts`, `services/markdown-render.service.ts`, `services/version-history-client.service.ts`, `tools-panel/tools-panel.models.ts`).
- **Dependencias**: `ViewerDataService`, `AiActionsService`, `SelectedDocumentService`, `VersionHistoryClient`, `DiffEngine`, `MarkdownRenderService`, `ArtifactAnalyzerService`, `ArtifactDraftService`, `DocumentContentComponent`, `BlockActionsComponent`.
- **Notas**: `ArtifactAnalyzerService` parsea encabezados, tareas `- [ ]` y marcas `<!-- INVARIANT: ... -->` (valida una sola línea, cierre `-->`, texto no vacío); `calculateDiff` genera hunks con límite de 1000 líneas visibles; `ContentViewComponent` pide historial Git y muestra comparación. Componentes: `WorkspaceViewComponent`, `OutlinePanelComponent`, `ContentViewComponent`, `EditorPanelComponent`, `ToolsPanelComponent`, `BlockActionsComponent`.

### App Angular Aprobaciones

- **Responsabilidad**: mostrar aprobaciones pendientes con documentos/opciones, historial paginado de decisiones con carga incremental, visor de documento asociado y contador global en el shell; refresco por SSE.
- **Archivos**: `src/app/approvals/**` (`approvals-view`, `approvals-panel`, `approval-history`, `models/approval-view.models.ts`, `services/approvals-data.service.ts`, `services/approvals-state.service.ts`).
- **Dependencias**: `HttpClient`, `ApprovalsDataService` → `/api/approvals` y `/api/approvals/history`, `ViewerDataService.subscribeEvents()`, `ToastService`, `DocumentViewerComponent`.
- **Notas**: tamaño de página 100; `notifyNewPending` avisa por toast de nuevas aprobaciones `readOnly`; `pending` e `history` tienen ciclos de estado independientes. Componentes: `ApprovalsViewComponent`, `ApprovalsPanelComponent`, `ApprovalHistoryComponent`.

### App Angular Actividad

- **Responsabilidad**: feed de actividad del audit (más reciente primero), inserción incremental de eventos SSE y toasts por eventos notables; estados de carga/vacío/parcial/error.
- **Archivos**: `src/app/activity/**` (`activity-view`, `activity-feed`, `models/activity-view.models.ts`, `services/activity-data.service.ts`).
- **Dependencias**: `ActivityDataService` → `/api/activity` (fallback `/api/notifications`), `ViewerDataService.subscribeEvents()`, `ToastService`.
- **Notas**: `eventLabel`, `eventLevel`, `toastForActivity`/`toastFromViewerEvent` traducen eventos del audit; límite `MAX_ACTIVITY_EVENTS = 200`. Componentes: `ActivityViewComponent`, `ActivityFeedComponent`.

### App Angular Terminal

- **Responsabilidad**: UI de terminal y archivos del proyecto: selector de archivos editados/por revisar, búsqueda/filtro por tipo, visor/edición de archivos con pestañas y zoom, vista previa Markdown/HTML/tabla/PDF/imagen/código, borradores locales, conflicto de versión, pestaña "Por revisar" con aprobaciones, lanzamiento de Windows Terminal, botón de cambio de workspace y panel de agentes/subagentes con actividad histórica.
- **Archivos**: `src/app/terminal/terminal-view/**` (`terminal-view.component.ts` 1226 líneas, `terminal-agents.component.ts`, `terminal-file.models.ts`, `acceptance/*.spec.ts`), `scripts/terminal-edits.mjs`.
- **Dependencias**: `HttpClient`, `EventSource('/api/events')`, `SelectedDocumentService`, `AiActionsService`, `ApprovalsStateService`, `ApprovalsPanelComponent`, `DocumentContentComponent`, `SourceViewerComponent`, `MediaViewerComponent`, `ConfirmationDialogComponent`, `renderMarkdown`/`slugifyHeading`/`markdownReferenceFromClick`/`resolveMarkdownReference`, `localStorage`.
- **Notas**: endpoints propios `/api/overview?edited=1`, `/api/agent/file`, `/api/windows-terminal`; `FileEditor`/`FileTabs` en `terminal-file.models.ts` gestionan transiciones de guardado/descarte/conflicto. Componentes: `TerminalViewComponent`, `TerminalAgentsComponent`.

### App Angular Proyecto y Asistente

- **Responsabilidad**: explorador de carpetas para cambiar el proyecto activo (`ProjectPickerComponent`) y panel del asistente IA (configuración de proveedor, selección de documentos, contexto de proyecto, historial de conversación, streaming, acciones por bloque, consultas rápidas y apertura del panel desde cualquier vista).
- **Archivos**: `src/app/project/project-picker/project-picker.component.ts`, `src/app/ai/**` (`ai-view/ai-view.component.ts`, `ai-actions.service.ts`, `ai-action.models.ts`).
- **Dependencias**: `HttpClient`, `fetch('/api/ai/analyze')`, `AiActionsService`, `ViewerDataService.subscribeEvents` (vía `ActivityDataService` en terminal), `FrameDeltaBuffer`, `validateAiStreamEvent`.
- **Notas**: `AiActionsService` coordina intención pendiente (`ask`, `summarize`), estado activo y aviso; `AiViewComponent` valida secuencia de eventos SSE y cancela con `AbortController`; `ProjectPickerComponent` persiste el cambio vía `POST /api/root` y emite `viewer-project-changed`. Componentes: `ProjectPickerComponent`, `AiViewComponent`.

### UI heredada estática

- **Responsabilidad**: interfaz vanilla previa a la migración Angular; sigue servida en `/legacy`, `/view` y `/viewer.html` y comparte `public/tailwind.css` y estilos.
- **Archivos**: `public/index.html`, `public/viewer.html`, `public/tailwind.css`, `web/tailwind.css`.
- **Dependencias**: `public/tailwind.css` (compilado), `/vendor/fontawesome`, `/vendor/xterm` (según páginas), API `/api/*` y SSE `/api/events`.
- **Notas**: `web/tailwind.css` es la fuente Tailwind v4 con tokens de color claro/oscuro y alias históricos; `public/tailwind.css` es salida generada por `npm run build:css`.

### Pruebas, BDD y CI

- **Responsabilidad**: verificar comportamiento del servidor, de la SPA y de los contratos C1–C4 mediante pruebas unitarias/integración, BDD en español, umbrales de cobertura del 80 % de líneas y pipeline de CI.
- **Archivos**: `server/tests/*.test.js`, `server/tests/coverage-redirect.cjs`, `server/tests/history-fixture.js`, `src/app/**/*.spec.ts`, `features/*.feature`, `features/steps/*.ts`, `karma.conf.cjs`, `cucumber.js`, `scripts/check-coverage.mjs`, `scripts/karma.ai-actions.conf.cjs`, `scripts/karma.terminal-desktop.conf.cjs`, `.github/workflows/ci.yml`.
- **Dependencias**: `node:test`, Karma/Jasmine + ChromeHeadless, Cucumber + tsx, ESLint, Prettier, GitHub Actions.
- **Notas**: 33 archivos de prueba de servidor; 19 features BDD con 19 steps; CI en Node 22 ejecuta `npm ci`, `lint`, `format:check:all`, `cucumber-js`, `ng test`, cobertura Angular + `verify:coverage`, cobertura de servidor, `build:app` y `build:css`.
