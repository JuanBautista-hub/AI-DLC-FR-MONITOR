# Architecture

## Actualización focalizada — retorno-terminal

El patrón sigue siendo SPA Angular sobre servidor HTTP local modular. La diferencia crítica para este intent es el ciclo de vida: shell y servicios root sobreviven a la navegación, pero las vistas Terminal/Intents y xterm se montan y destruyen. `provideRouter` no configura reutilización personalizada (`src/app/app.config.ts:7-12`); Terminal tiene guard de salida (`app.routes.ts:57-61`).

`ViewerDataService` root entrega observables fríos: cada suscripción a `subscribeEvents()` abre su propio EventSource (`viewer-data.service.ts:116-148`). Por tanto, las flechas «reutiliza SSE» de la síntesis histórica significan delegación de API, no multiplexación de conexión. La tabla vigente de propietarios está en `component-inventory.md`; H1 y sus límites probatorios, en `code-quality-assessment.md`.

La cadena estática después de Intents puede mantener cuatro streams root y sumar dos al volver a Terminal; el PTY opcional suma otro. El servidor se crea con `node:http` (`server/app.ts:3,25`) y ambos endpoints SSE mantienen la respuesta abierta. La posible saturación HTTP/1.1 es candidata, no medición ni reproducción.

## Interaction Diagrams

### Retorno a Terminal y persistencia de servicios

```mermaid
sequenceDiagram
    participant U as Persona
    participant R as Router y shell
    participant T as TerminalView y TerminalAgents
    participant V as ViewerState root
    participant P as Recordatorios root
    participant A as API HTTP y SSE
    R->>A: Aprobaciones abre SSE root
    U->>R: Entrar en Terminal
    R->>T: Crear vista
    T->>A: Overview y dos SSE de vista
    U->>R: Navegar a Intents
    R->>T: Destruir vista y cerrar sus SSE
    R->>V: load y seleccionar intent
    V->>A: Lista detalle y SSE root
    R->>P: load del intent seleccionado
    P->>A: SSE general y fetch SSE dedicado
    U->>R: Volver a Terminal
    R->>T: Crear nueva vista
    T->>A: Overview y dos nuevos SSE
    Note over V,P: Servicios root conservan sus streams
    Note over T,A: Posible cola HTTP por conexiones ocupadas
```

<!-- Text fallback: el shell inicia aprobaciones; Terminal abre dos streams y los cierra al salir. Intents activa estado y recordatorios root, que mantienen tres streams adicionales. Volver a Terminal recrea sus dos streams mientras los cuatro root siguen vivos. El eventual bloqueo del HTTP es una inferencia pendiente de reproducción. -->

### Reabrir panel de terminal del agente

```mermaid
sequenceDiagram
    participant UI as AgentTerminalComponent
    participant XT as xterm
    participant API as API agent
    participant PTY as Sesion backend
    UI->>XT: Crear y montar
    UI->>API: GET estado y buffer
    API->>PTY: info y getBuffer
    PTY-->>UI: Estado y salida acumulada
    UI->>XT: Escribir buffer
    UI->>API: Suscribir eventos agent
    Note over UI,PTY: Al destruir UI se cierra SSE y se dispone xterm
    Note over UI,PTY: La sesion PTY no se detiene por navegar
```

<!-- Text fallback: cada montaje crea un xterm, consulta estado/buffer y escucha eventos. Destroy libera xterm, observer, frame y suscripción; solo una acción explícita detiene el PTY backend. Referencias: agent-terminal.component.ts:257-327 y server/services/agent.ts:298-349. -->

## Síntesis histórica preservada

Las secciones siguientes conservan prosa y diagramas del 2026-12-17 fuera del foco; no se revalidaron globalmente. Sus recuentos, líneas y afirmaciones de ausencia de funciones pueden haber quedado obsoletos. Las cuatro interacciones históricas complementan, no sustituyen, las actuales anteriores.

## Architecture Analysis

### System Overview

`aidlc-viewer` es una aplicación web local de una sola pieza desplegable: un servidor Node.js/Express (TypeScript compilado a CommonJS en `dist/`) que sirve:

1. Una **SPA Angular 20** (standalone components + signals + RxJS) compilada en `dist/app/browser` y servida bajo `/app/` con fallback SPA.
2. Una **UI heredada estática** (`public/index.html`, `public/viewer.html`) servida en `/legacy`, `/view` y `/viewer.html`.
3. Una **API HTTP/SSE** (`/api/*`) y un **endpoint SSE** (`/api/events`) para refresco reactivo.
4. Un **servidor MCP Streamable HTTP** en `/mcp`.
5. Assets de vendor locales desde `node_modules/` (`/vendor/mermaid.js`, `/vendor/xterm/*`, `/vendor/fontawesome/*`) y archivos del proyecto (`/raw/*`).

La fuente de verdad de los datos AI-DLC es el árbol de archivos `aidlc/` (estado `aidlc-state.md`, audit `audit/*.md`, artefactos de etapas, sesiones `.aidlc-sessions/plan-approval` y CodeKB). El servidor solo persiste configuración local del visor en `data/` (SQLite `viewer.db` o JSON `viewer.json`).

### Architectural Style

**Monolito local con frontend SPA y backend modular por capas**, con elementos de **arquitectura hexagonal/ports-and-adapters** en el servidor y una **Anti-Corruption Layer (ACL)** en el frontend.

Evidencia:

- `server/app.ts` crea una app Express que envuelve `handle()` de `server/routes/routes.ts`; `routes.ts` delega en manejadores de dominio (`route-adapters.ts` inyecta dependencias en fábricas como `createWorkspaceHandler`, `createApprovalHandler`, `createAiHandler`, `createTerminalHandler`, `createMcpAdapter`).
- Interfaces de puerto en `server/adapters/ports.ts` (`HttpPort`, `SettingsPort`, `ProviderTransport`, `TerminalSession`, `PtyPort`) y adaptadores en `server/adapters/` (`mcp.ts`, `pty-adapter.ts`).
- Servicios de dominio puros o inyectables (por ejemplo `server/services/store.ts:createStore`, `server/services/file-service.ts:createFileService`, `server/services/ai.ts:createAiService`, `server/services/project.ts:createProjectService`, `server/services/agent.ts:createTerminalService`).
- Frontend: `src/app/intents/models/intent-view.models.ts` adapta respuestas crudas de la API a view models; `ViewerDataService` es la ACL central y `ApprovalsDataService`/`ActivityDataService` reutilizan su SSE.
- SPA: `src/app/app.routes.ts` carga componentes standalone de forma perezosa; el shell (`AppShellComponent`) gestiona pestañas y el panel IA.

### Component Relationships

```mermaid
flowchart TD
    Browser["Navegador: SPA Angular /app"]
    Legacy["UI heredada public/*.html"]
    App["Express app (server/app.ts)"]
    Routes["Enrutador (server/routes/routes.ts)"]
    SubRoutes["Manejadores de dominio (workspace, approvals, ai, terminal, artifact-history, mcp)"]
    Services["Servicios de dominio (aidlc, activity, approvals, approval-history, store, files, project, watcher, agent, ai, artifact-history, terminal-files)"]
    Infra["Infraestructura (config.ts, db.ts, http.ts, fs-utils.ts)"]
    FS[("Sistema de archivos: aidlc/ y proyecto")]
    DB[("data/viewer.db | data/viewer.json")]
    Git["Git CLI"]
    PTY["PTY / Windows Terminal"]
    Providers["Proveedores IA remotos/locales"]
    MCP["Cliente MCP (opencode u otros)"]
    Browser -->|HTTP + SSE| App
    Legacy -->|HTTP + SSE| App
    App --> Routes
    Routes --> SubRoutes
    SubRoutes --> Services
    Services --> Infra
    Services --> FS
    Services --> DB
    SubRoutes --> Git
    Services --> PTY
    Services -->|fetch streaming| Providers
    MCP -->|/mcp JSON-RPC| App
    Services -->|SSE store.publish| Browser
```

*Fallback textual*: el navegador (SPA o UI heredada) y los clientes MCP entran por la app Express; `routes.ts` reparte entre assets estáticos, MCP y los manejadores de dominio; los manejadores delegan en servicios; los servicios leen/escriben el árbol AI-DLC, la base local, Git, el PTY/Windows Terminal y los proveedores IA; los eventos SSE vuelven al navegador desde `server/services/store.ts`.

### Data Flow

1. **Lectura de estado AI-DLC**: petición `GET /api/overview` o `GET /api/intent` → `routes/workspace-routes.ts` → `server/services/aidlc.ts` (`spaceDir`, `listIntents`, `intentDetail`, `parseState`, `parseAudit`, `deriveLive`, `reconcileLive`) → `fs-utils` lee `aidlc/active-space`, `spaces/<space>/intents/*`, `aidlc-state.md` y `audit/*.md` → respuesta JSON adaptada en el frontend por `intent-view.models.ts`.
2. **Artefactos y documentos**: `GET /api/stage` → `aidlc.stageFiles`; `GET /api/file` → `resolveSafe` + `readText`; `PUT /api/file` → `files.saveFile` → `file-service.ts` valida editabilidad y conflicto `baseMtime`, `files.ts` crea copia de seguridad en `backups/` y escribe atómicamente; `GET /raw/*` sirve binarios/HTML con CSP `sandbox`.
3. **Cambios en vivo**: `server/services/watcher.ts` observa la raíz (cambio de `active-space`), el space activo de forma recursiva y `.aidlc-sessions/plan-approval`; con debounce publica `{type:'change'}` vía `store.publish`, sincroniza aprobaciones (`approvals.sync`) y actividad (`activity.sync`); `store.subscribe` envía snapshot inicial y heartbeats SSE.
4. **Aprobaciones**: `approvals.collectPending` lee `plan-approval/ask-*.json`, ledgers `open-questions-<hash>.json` y `aidlc-state.md` en estado awaiting/revising; `approval-history.listApprovalHistory` traduce el audit completo de todos los intents a decisiones paginadas; `store.syncExternal` mantiene pendientes en memoria y los difunde por SSE.
5. **Ediciones y terminal**: la terminal PTY (`services/agent.ts`) emite eventos `agent` por SSE; `scripts/terminal-edits.mjs` (plugin inyectado en `OPENCODE_CONFIG_CONTENT`) notifica `POST /api/agent/edited`; `session-edits.ts`, `edit-observer.ts` y `git-edited-files.ts` alimentan la lista de archivos editados en `/api/overview?edited=1`.
6. **Asistente IA**: `POST /api/ai/analyze` → `ai-routes.ts` abre SSE al primer evento → `ai.ts` valida el proyecto, arma contexto (`ai-context.ts`, `ai-project-context.ts`) y delega en `ai-providers.ts` (reintentos y streaming OpenAI/Gemini/Anthropic) → eventos `start/delta/usage/done/error` al cliente.
7. **Historial Git**: `GET /api/artifact/history` y `/api/artifact/content` → `artifact-history-routes.ts` → `artifact-history.ts` (canonicalización realpath, `git log --raw`, `git cat-file`, timeouts y límites) → diff calculado en cliente por `DiffEngine` y `calculateDiff`.

### Key Design Decisions

- **Archivos como fuente de verdad**: el visor no duplica el estado AI-DLC; parsea `aidlc-state.md`, audit, artefactos y sesiones del motor. La persistencia local (`server/infra/db.ts`) es solo configuración/aprobaciones locales; la clave `approvals.local` guarda aprobaciones creadas vía API/MCP.
- **El audit gana al estado declarado**: `aidlc.deriveLive` + `reconcileLive` priorizan el último evento de auditoría sobre `aidlc-state.md` y marcan la etapa declarada como `declared` cuando discrepa.
- **Ámbito de workspace en aprobaciones e historial**: `approvals.WORKSPACE_SCOPE = 'workspace'` agrega pendientes de todos los intents; el historial se pagina por decisiones (no por entradas del audit) y excluye reaperturas automáticas del motor (`Reopen: jump|redo`).
- **Seguridad local en profundidad**: todas las peticiones comprueban `Host`/`Origin` (`lib/http.ts:sameOrigin`, `hostAllowed`, `trustedLocal`); las escrituras exigen `x-viewer-token` (token aleatorio por proceso devuelto solo a peticiones del mismo origen); las rutas se confinan con `resolveSafe` (rechaza `..`, ocultos y symlinks); `terminal-files.ts` añade comprobaciones de `nlink`, O_NOFOLLOW, versión SHA-256 y fusión atómica; CSP `sandbox` en `/raw` y previsualizaciones; `aidlc-state.md`, `memory.md` y `audit/` protegidos frente a edición.
- **Errores RFC 9457**: `lib/http.ts` normaliza el formato legado `{error}` a `application/problem+json` con catálogo `PROBLEMS` y oculta detalles internos en 5xx; las rutas nuevas usan `sendProblem`/`sendFailure`.
- **Sin polling**: `fs.watch` + debounce (600 ms por defecto) + SSE `/api/events`; el SSE envía snapshot inicial y heartbeat cada 25 s.
- **Persistencia portable**: SQLite vía `node:sqlite` si está disponible, con fallback a JSON; ambos exponen interfaz clave/valor JSON.
- **Angular standalone + signals + ACL**: componentes `standalone: true`, estado con signals en servicios raíz (`ViewerStateService`, `ApprovalsStateService`), modelos y funciones puras separadas de Angular para poder probarse con BDD sin navegador.
- **MCP como adaptador**: `adapters/mcp.ts` expone 9 herramientas reutilizando `store`, `aidlc` y `fs-utils`; autenticación opcional por `AIDLC_MCP_TOKEN` (Bearer o `x-mcp-token`) y host local.
- **Migración incremental**: conviven la UI heredada vanilla (`public/`) y la SPA Angular (`src/`), con redirección de `/` y `/intents` a `/app/...`; `app.routes.ts` mantiene `/ai` redirigido a `/intents?assistant=1`.

### Improvement Opportunities

- Unificar el estilo de módulos del servidor (todos los archivos `.ts` mezclan `import`/`require` y `export`/`module.exports`); activar `strict` en `tsconfig.server.json` de forma progresiva.
- Retirar o aislar definitivamente la UI heredada (`public/index.html`, `public/viewer.html`) cuando el trabajo nuevo solo use Angular, y actualizar `README.md` (entrada `server.ts`, rutas Angular, módulos actuales).
- Eliminar código muerto (`IntentDetailComponent`) y dividir archivos grandes (`terminal-view.component.ts` 1226 líneas, `intent-view.models.ts` 543, `tools-panel.component.ts` 459, `content-view.component.ts` 445, `ai-providers.ts` 447, `approval-history.ts` 425).
- Revisar `workflowOpen` en `aidlc.ts:394` (`Status === 'In Progress'`) frente a los valores reales de `aidlc-state.md` (`Status: Running`), que puede deshabilitar la etapa activa y el tiempo en curso.
- Centralizar las listas de archivos de formato (`format:check` vs `format:check:all`) y extraer configuraciones de cobertura/harness a scripts reutilizables.
- Añadir cifrado o abstracción de secretos para las claves de proveedores IA almacenadas en `data/`.
- Revisar y posiblemente extraer el cliente HTTP duplicado en componentes que usan `HttpClient` directamente (`TerminalViewComponent`, `ProjectPickerComponent`, `AiViewComponent`) hacia servicios ACL como el resto de vistas.

## Interacciones históricas

### 1. Carga de intents y refresco en vivo por SSE

```mermaid
sequenceDiagram
    participant UI as AppShell / IntentsView
    participant State as ViewerStateService
    participant Data as ViewerDataService
    participant API as Express API
    participant Domain as aidlc.ts
    participant Disk as aidlc/
    participant Watch as watcher.ts
    participant Store as store.ts SSE
    UI->>State: load()
    State->>Data: getIntents()
    Data->>API: GET overview
    API->>Domain: listIntents()
    Domain->>Disk: leer active-space, intents.json, estado y audit
    Disk-->>Domain: archivos
    Domain-->>API: intents reconciliados
    API-->>Data: JSON
    Data-->>State: IntentView[]
    State-->>UI: signals
    Data->>API: GET events
    API->>Store: subscribe(res)
    Store-->>UI: snapshot
    Watch->>Disk: fs.watch
    Watch->>Store: publish change
    Store-->>Data: change
    Data-->>State: next
    State->>State: recargar lista y detalle
```

*Fallback textual*: la vista pide la lista a `ViewerStateService` → `ViewerDataService` → `GET /api/overview` → `aidlc.listIntents` lee el árbol AI-DLC. En paralelo se abre `EventSource('/api/events')`. Cuando `watcher.ts` detecta un cambio en el space activo, publica `{type:'change'}` en el store SSE; el servicio recarga lista y detalle en segundo plano sin recargar la página.

### 2. Aprobaciones pendientes, decisión e historial

```mermaid
sequenceDiagram
    participant UI as ApprovalsView y estado
    participant Data as ApprovalsDataService
    participant Routes as approval-routes.ts
    participant Approvals as approvals.ts
    participant History as approval-history.ts
    participant Store as store.ts
    participant FS as sesiones y audit
    UI->>Data: getPendingApprovals()
    Data->>Routes: GET approvals
    Routes->>Approvals: sync()
    Approvals->>FS: leer pendientes y estado
    Approvals->>Store: syncExternal
    Store-->>UI: SSE sync
    Routes->>Store: listApprovals pending
    Store-->>Data: approvals
    UI->>Data: getApprovalHistory
    Data->>Routes: GET history
    Routes->>History: listApprovalHistory
    History->>FS: parseAudit
    History-->>Routes: pagina
    Routes-->>Data: decisiones
    UI->>Routes: POST decision
    Routes->>Store: resolveApproval
    Store-->>UI: SSE decision
```

*Fallback textual*: `ApprovalsStateService` pide pendientes a `GET /api/approvals` (que sincroniza el motor y el store) e historial paginado a `GET /api/approvals/history` (derivado del audit completo de todos los intents). Los cambios del store se difunden por `/api/events` (`sync`, `approval`, `decision`, `change`) y disparan un refresco con `auditTime(150)`.

### 3. Análisis del asistente IA con streaming SSE

```mermaid
sequenceDiagram
    participant UI as AiViewComponent
    participant Route as ai-routes.ts
    participant AI as ai.ts
    participant Ctx as Contexto
    participant GW as ai-providers.ts
    participant Up as Proveedor IA
    participant DB as ai.config
    UI->>Route: POST analyze
    Route->>AI: analyzeStream
    AI->>DB: load
    AI->>Ctx: preparar contexto
    AI->>GW: resolver y transmitir
    GW->>Up: POST streaming
    Up-->>GW: deltas SSE
    GW-->>AI: delta uso retry
    AI-->>Route: onEvent
    Route-->>UI: SSE
    AI-->>Route: done error aborted
```

*Fallback textual*: el navegador envía la consulta con token a `POST /api/ai/analyze`; `ai.ts` recupera configuración de `data/`, prepara selección manual y contexto automático del proyecto, resuelve el proveedor y emite eventos normalizados que `ai-routes.ts` serializa como SSE. `ai-providers.ts` reintenta fallos transitorios (hasta 4 intentos, respetando `Retry-After`) y traduce errores HTTP a mensajes en español.

### 4. Terminal PTY, archivos editados y guardado de archivo

```mermaid
flowchart LR
    T["TerminalViewComponent"] -->|GET overview edited| WR["workspace-routes.ts"]
    WR --> SE["session-edits.ts"]
    WR --> GE["git-edited-files.ts"]
    WR --> TF["terminal-files.ts"]
    T -->|POST agent file| TFR["terminal-file-routes.ts"]
    TFR --> TF
    T -->|POST agent| TR["terminal-routes.ts"]
    TR --> AG["agent.ts PTY"]
    AG -->|SSE agent| ST["store.ts"]
    TFR -->|publishEdits| EO["edit-observer.ts"]
    EO -->|SSE edited| ST
    ST -->|events| T
    L["terminal-edits.mjs"] -->|POST edited| TFR
    TFR --> SE
```

*Fallback textual*: la terminal del visor lista archivos editados cruzando `editedFiles` de la sesión y `gitEditedFiles`; al abrir/guardar un archivo llama a `POST /api/agent/file` (lectura, escritura con versión o vista previa binaria). Los cambios de archivo de agentes se notifican con `POST /api/agent/edited` autenticado por `x-edit-session`, se registran en `session-edits` y se difunden por SSE como `agent/edited`; la salida del PTY también viaja por SSE (`agent/data|state|files`).
