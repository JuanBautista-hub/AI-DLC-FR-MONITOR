# Component Inventory — aidlc-viewer

Inventario de componentes lógicos. Los nombres de los encabezados se usan textualmente como `analyzed.components` en `reverse-engineering-timestamp.md`.

## Aplicación Angular

### App Shell
- **Archivos**: `src/app/app-shell/app-shell.component.ts`, `app-shell.component.spec.ts`, `app-shell-assistant.css`; bootstrap en `src/main.ts`, `src/index.html`.
- **Responsabilidad**: raíz de la aplicación; cabecera con pestañas (Intents, Aprobaciones, Actividad, Proyecto, Terminal), `router-outlet`, badge de aprobaciones pendientes y panel flotante del asistente IA (carga diferida con `@defer`).
- **Depende de**: `RouterOutlet`/`RouterLink`, `ApprovalsStateService`, `AiViewComponent`.
- **Notas**: `AiViewComponent` se monta al abrir el asistente; `?assistant=1` lo abre por query param.

### Intents Feature
- **Archivos**: `src/app/intents/models/intent-view.models.ts`, `services/viewer-data.service.ts`, `services/viewer-state.service.ts`, `intents-view/intents-view.component.ts`, `intent-list/intent-list.component.ts`, `intent-detail/intent-detail.component.ts` (+ specs).
- **Responsabilidad**: lista buscable de intents, selección y adaptación del estado reconciliado (audit sobre estado declarado); estados de vista `idle/loading/success/empty/error/partial`; búsqueda local.
- **Depende de**: `HttpClient` (`/api/overview`, `/api/intent`), `EventSource` (`/api/events`), `ToastService`, modelos de actividad para toasts.
- **Notas**: `ViewerDataService` es la ACL compartida (también la usan Activity y Approvals). `IntentDetailComponent` está conservado **sin uso** (lo indica su propio comentario).

### Pipeline Feature
- **Archivos**: `src/app/pipeline/models/pipeline-view.models.ts`, `models/pipeline-timing.models.ts`, `pipeline-view/pipeline-view.component.ts`, `pipeline-timeline/pipeline-timeline.component.ts`, `stage-artifacts/stage-artifacts.component.ts` (+ specs).
- **Responsabilidad**: timeline por fases con estado y duración transcurrida; selección de etapa; lista de artefactos; apertura del visor de documento. Contenedor `PipelineView` + presentacionales.
- **Depende de**: `ViewerStateService`/`ViewerDataService`, `DocumentViewerComponent`.
- **Notas**: `calculatePipelineMetrics` calcula duraciones solo con marcas `WORKFLOW_/STAGE_ STARTED/COMPLETED` inequívocas; si faltan o son ambiguas devuelve `unavailable` (no inventa tiempos). Navegación por teclado en el timeline.

### Document Viewer
- **Archivos**: `src/app/document/models/document-view.models.ts`, `document-viewer/document-viewer.component.ts` (+ specs).
- **Responsabilidad**: visor reutilizable de documentos. Render Markdown **seguro** (todo se escapa; solo enlaces `http(s)`), JSON pretty-print, tablas TSV/CSV, imágenes, HTML en `iframe` con `sandbox`; zoom 70–200 %, pantalla completa, marcador en `localStorage`, edición de `.md` con borrador, guardado y re-base ante conflicto 409.
- **Depende de**: `ViewerDataService` (`/api/file`, `/raw/*`), `document-view.models.ts`.
- **Notas**: **no** renderiza mermaid (los bloques se muestran como código escapado). Es el punto de extensión natural para Vista Previa/Raw/Diff y acciones por bloque del intent `visor-interactivo`.

### Activity Feature
- **Archivos**: `src/app/activity/models/activity-view.models.ts`, `services/activity-data.service.ts`, `activity-view/activity-view.component.ts`, `activity-feed/activity-feed.component.ts` (+ specs).
- **Responsabilidad**: feed del audit con actor y hora; estados vacío/parcial/error; toasts de eventos notables; actualización incremental por SSE.
- **Depende de**: `HttpClient` (`/api/activity` con respaldo `/api/notifications`), `ViewerDataService.subscribeEvents()`, `ToastService`.
- **Notas**: reutiliza la suscripción SSE de U1; un evento ilegible se omite y marca la vista como `partial`.

### Approvals Feature
- **Archivos**: `src/app/approvals/models/approval-view.models.ts`, `services/approvals-data.service.ts`, `services/approvals-state.service.ts`, `approvals-view/approvals-view.component.ts`, `approvals-panel/approvals-panel.component.ts`, `approval-history/approval-history.component.ts` (+ specs).
- **Responsabilidad**: pendientes con título/etapa/documentos/opciones; historial paginado de decisiones con intent y workspace; apertura de documentos en el visor; dos ciclos de carga/error independientes.
- **Depende de**: `ViewerDataService`, `DocumentViewerComponent`.
- **Notas**: el badge del shell consume `ApprovalsStateService.pending()`. El historial usa `limit=100` y `offset`.

### AI Assistant
- **Archivos**: `src/app/ai/ai-view/ai-view.component.ts`, `ai-view.component.css` (+ spec).
- **Responsabilidad**: configuración de proveedor/modelo/URL/clave; explorador de documentos de contexto (`/api/ls`); chat con historial y streaming SSE (`/api/ai/analyze`); quick prompts en la versión legada.
- **Depende de**: `HttpClient`, `fetch` con streaming, `/api/overview` (token y space).
- **Notas**: es un panel **global** flotante; no recibe contexto de documento/sección. El intent pide acciones «Preguntar IA» contextuales, que requerirán pasar contexto a este panel.

### Terminal View
- **Archivos**: `src/app/terminal/terminal-view/terminal-view.component.ts`, `terminal-view.component.css` (+ spec).
- **Responsabilidad**: terminal xterm con `FitAddon`; iniciar/detener sesión PTY; input/resize por API; salida por SSE; copiar ruta; pantalla completa; muestra aviso si PTY no está disponible.
- **Depende de**: `@xterm/xterm`, `@xterm/addon-fit`, `/api/agent/*`, `/api/overview` (token), `/api/events`.
- **Notas**: encola la entrada en FIFO (`inputQueue`).

### Project Picker
- **Archivos**: `src/app/project/project-picker/project-picker.component.ts` (+ spec).
- **Responsabilidad**: explorador de carpetas (unidades/raíces, subir, navegar) y selección de la raíz AI-DLC; muestra proyecto activo.
- **Depende de**: `/api/project`, `/api/fs`, `/api/root`, `/api/overview`.

### Toast System
- **Archivos**: `src/app/shared/toast/toast.models.ts`, `toast.service.ts`, `toast.component.ts` (+ specs).
- **Responsabilidad**: cola limitada (máx. 3), agrupación de ráfagas idénticas, auto-cierre (4 s), cierre con Escape, overlay CDK abajo a la derecha, roles `status`/`alert`.
- **Depende de**: `@angular/cdk/overlay`.
- **Notas**: módulo de modelos puro reutilizado por Activity e Intents.

## Servidor

### HTTP Server and Routing
- **Archivos**: `server.ts`, `server/app.ts`, `server/routes/routes.ts`, `server/routes/route-adapters.ts`.
- **Responsabilidad**: arranque Express, middleware de error global, despacho de estáticos/vendor/SPA, redirección raíz a `/app/intents`, composición de handlers y adaptadores.
- **Depende de**: `express`, `services/watcher`, `services/agent`, `lib/http`, `lib/fs-utils`.

### Workspace Domain
- **Archivos**: `server/services/aidlc.ts` (+ `aidlc.test.js`).
- **Responsabilidad**: `spaceDir`, `parseState`, `listIntents`, `intentDetail`, `parseUnitTable`, `modulesOf`, `parseAudit`, `stageFiles`, `fileRank`, `deriveLive`/`reconcileLive`. Convierte archivos AI-DLC en estructuras para la UI.
- **Depende de**: `infra/config`, `lib/fs-utils`.
- **Notas**: punto único de acoplamiento al formato de `aidlc-state.md` y al audit.

### Files and Editing Service
- **Archivos**: `server/services/files.ts`, `server/services/file-service.ts` (+ `files-save.test.js`).
- **Responsabilidad**: `isEditable` (solo `.md`, no protegidos), `saveFile` con token, copia de seguridad y conflicto por `mtime`; `serveRaw` con tipos permitidos y CSP sandbox.
- **Depende de**: `lib/fs-utils`, `lib/http`, `infra/config`, `file-service`.

### Project Service
- **Archivos**: `server/services/project.ts` (+ `project.test.js`).
- **Responsabilidad**: `getProjectInfo` (paquetes/módulos/migraciones/docs), `browseData` (explorador), `applyProjectRoot` (cambio de raíz + persistencia + reinicio del watcher), `listRoots`.
- **Depende de**: `infra/config`, `infra/db`, `services/aidlc`, `services/watcher`.
- **Notas**: asume una forma de proyecto que este repo no cumple completamente.

### Approvals Service
- **Archivos**: `server/services/approvals.ts` (+ `approvals-collect.test.js`, `approvals.test.js`).
- **Responsabilidad**: recolecta pendientes del motor desde `.aidlc-sessions/plan-approval/` (`ask-*.json`, `open-questions-<hash>.json`, `stage-questions-<hash>.json`) y estados `awaiting/revising`; calcula documentos por etapa; publica por `store.syncExternal`.
- **Depende de**: `infra/config`, `lib/*`, `services/aidlc`, `services/store`.

### Approval History Service
- **Archivos**: `server/services/approval-history.ts` (+ `approval-history.test.js`).
- **Responsabilidad**: traduce el audit de todos los intents a decisiones (`DECISION_RECORDED`+`QUESTION_ANSWERED`, `GATE_APPROVED/REJECTED`, `PLAN_APPROVAL_RECORDED`, `SUMMARY_CONFIRMATION_RECORDED`), excluye reaperturas del motor (`jump`/`redo`), deduplica, pagina y cachea por firma del audit.
- **Depende de**: `services/aidlc`, `services/approvals`, `infra/config`.

### Activity Service
- **Archivos**: `server/services/activity.ts` (+ `activity.test.js`, `activity-collect.test.js`).
- **Responsabilidad**: feed de actividad del intent activo y sincronización de toasts para eventos notables (máx. 3 por ciclo).
- **Depende de**: `services/aidlc`, `services/store`.

### Store and SSE
- **Archivos**: `server/services/store.ts` (+ `store.test.js`, `store-sync.test.js`).
- **Responsabilidad**: mapa de aprobaciones, notificaciones, suscriptores SSE, publicación (`broadcast`), `waitForDecision` (long-poll), `syncExternal`, persistencia `approvals.local`.
- **Depende de**: `infra/db`.
- **Notas**: `subscribe` emite snapshot + heartbeat cada 25 s.

### File Watcher
- **Archivos**: `server/services/watcher.ts` (+ `watcher.test.js`).
- **Responsabilidad**: vigila raíz (cambio de `active-space`), space activo (recursivo) y ledger de plan approvals; debounce 600 ms; dispara cambios SSE, `approvals.sync` y `activity.sync`.
- **Depende de**: `services/store`, `services/aidlc`, `services/approvals`, `services/activity`, `infra/config`.

### AI Service and Providers
- **Archivos**: `server/services/ai.ts`, `ai-providers.ts`, `ai-context.ts` (+ `ai.test.js`, `ai-stream.test.js`).
- **Responsabilidad**: catálogo de proveedores, configuración con migración de `.viewer-ai.json`, claves por proveedor, resolución de proveedor/modelo/baseUrl, streaming con reintentos (`429/5xx`, backoff, `retry-after`), normalización de eventos, validación de historial y documentos de contexto.
- **Depende de**: `infra/db`, `lib/fs-utils`, `infra/config`.

### Terminal Agent Service
- **Archivos**: `server/services/agent.ts`, `server/adapters/pty-adapter.ts` (+ `agent.test.js`, `service-ports.test.js`).
- **Responsabilidad**: ciclo de vida del PTY (start/write/resize/stop/shutdown), buffer de 400 KB, flush cada 25 ms, detección de archivos en la salida, publicación SSE `agent`.
- **Depende de**: `adapters/pty-adapter`, `services/store`, `infra/config`.

### MCP Adapter
- **Archivos**: `server/adapters/mcp.ts` (+ `mcp.test.js`).
- **Responsabilidad**: servidor MCP Streamable HTTP en `/mcp` con 9 herramientas; gestión de sesiones por `mcp-session-id`; autorización por host y token opcional.
- **Depende de**: `@modelcontextprotocol/sdk`, `services/store`, `services/aidlc`, `lib/*`.

### Infrastructure and Persistence
- **Archivos**: `server/infra/config.ts`, `server/infra/db.ts` (+ `fs-utils.test.js`, `http.test.js` relacionados).
- **Responsabilidad**: configuración central (raíces, puerto/host, tokens, límites, catálogos), estado de proyecto, y almacén clave/valor `node:sqlite` con respaldo JSON en `data/`.
- **Depende de**: `node:fs`, `node:path`, `node:crypto`, `node:sqlite` (opcional).

## Legado y pruebas

### Legacy Web UI
- **Archivos**: `public/index.html` (UI principal legada, vanilla JS), `public/viewer.html` (visor legado), `public/tailwind.css` (build).
- **Responsabilidad**: navegación por pestañas (Pipeline, Módulos, Actividad, Arquitectura, Archivos, IA, Terminal, Configuración API), render Markdown con mermaid, editor y selector de carpeta.
- **Depende de**: los mismos endpoints (`/api/*`) y `/vendor/*`.
- **Notas**: se sirve en `/legacy`, `/view`, `/viewer.html`; la app Angular es la principal. Conserva funcionalidades (mermaid, módulos, arquitectura) que la Angular aún no replica.

### Test Suites
- **Archivos**: `server/tests/*.test.js` (25 archivos), `server/tests/coverage-redirect.cjs`, `src/app/**/*.spec.ts`, `features/*.feature`, `features/steps/*.ts`.
- **Responsabilidad**: pruebas unitarias de servidor (`node:test`), unitarias Angular (Karma/Jasmine) y BDD (Cucumber). Cobertura de servidor con piso de 80 % de líneas.
- **Depende de**: `tsx` (para ejecutar TS desde tests), `@cucumber/cucumber`, `karma`/`jasmine`.
