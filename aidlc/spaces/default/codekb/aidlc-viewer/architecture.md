# Architecture

## Actualización focalizada — herramientas-terminal-vi (2026-12-30)

El patrón sigue siendo SPA Angular standalone sobre servidor HTTP local modular (`node:http` + Express). En el área focalizada se comprobaron tres cambios respecto del conocimiento histórico:

1. **Transporte SSE compartido**: `ViewerDataService` delega en una única instancia de `SharedEventStream` (`viewer-data.service.ts:62-71,127-135`). `SharedEventStream` abre un solo `EventSource` mientras haya consumidores, lo comparte entre ellos, cambia de URL (`/api/events?space=...`) al cambiar de space y lo cierra solo cuando se va el último (`shared-event-stream.ts:16-105`). Por tanto, la afirmación histórica de "una conexión por suscriptor" ya no es vigente.
2. **Terminal partida en dos capas UI**: `TerminalViewComponent` (~2146 líneas) gestiona archivos, árbol del intent, pestañas, edición/borradores y acciones; `AgentTerminalComponent` (~882 líneas) es la ventana flotante de xterm con sesión PTY sobre `/api/agent/*`, comandos rápidos, Picture-in-Picture, arrastre y resize. La sesión PTY vive en el backend (`server/services/agent.ts`) y sobrevive al montaje/desmontaje de la vista.
3. **Contratos backend de terminal**: `server/routes/terminal-routes.ts` expone `GET /api/agent`, `GET /api/agent/files` y `POST /api/agent/start|input|resize|stop`; `server/routes/terminal-file-routes.ts` expone `POST /api/agent/file` y `POST /api/agent/edited`; `server/services/agent.ts` usa `PtyPort` (`pty-adapter.ts`) y publica eventos `agent` en `store.publish`. **No existe allowlist de lanzadores en `/api/agent/start`**: `command` es texto libre y `agent.start` lo escribe en el shell a los 400 ms. `server/services/command-catalog.ts` define un catálogo allowlisted para runners `/aidlc` del flujo CLI, no para el PTY.
4. **Errores y origen**: `server/lib/http.ts` normaliza respuestas `{ error }` a `application/problem+json` (RFC 9457) y expone `sendProblem`/`sendFailure`; `terminal-routes.ts` y `terminal-file-routes.ts` usan `send`/`sendFailure`, por lo que un rechazo futuro de allowlist puede seguir el mismo formato. `trustedLocal`/`sameOrigin` + `x-viewer-token` protegen las escrituras; `x-edit-session` autentica notificaciones de edición.

### Flujo actual del PTY (sin allowlist)

```mermaid
flowchart LR
    UI["AgentTerminalComponent"] -->|POST start command libre| TR["terminal-routes.ts"]
    TR -->|canWrite: trustedLocal o sameOrigin+token| AG["agent.ts start()"]
    AG -->|pty.open cwd cols rows| PTY["pty-adapter.ts node-pty"]
    AG -->|setTimeout 400ms term.write command+CR| PTY
    PTY -->|onData append+throttle 25ms| ST["store.publish SSE agent"]
    ST -->|/api/events| UI
    TR -->|GET info buffer files| UI
    UI -->|POST input / resize / stop| TR
```

<!-- Text fallback: la UI inicia el PTY con un comando arbitrario; el backend lo inyecta en el shell tras 400 ms. La salida se agrupa en un buffer de hasta 400 KB y se emite por SSE como evento `agent`; la UI consume estado/buffer por GET y entrada/acciones por POST. -->

### Diagramas de interacción (transacciones del negocio)

#### 1. Inicio de la terminal del agente con launcher (estado actual)

```mermaid
sequenceDiagram
    participant U as Operador
    participant AT as AgentTerminalComponent
    participant API as terminal-routes.ts
    participant AG as agent.ts
    participant PTY as pty-adapter node-pty
    participant SSE as store SSE
    U->>AT: Clic en iniciar y elige launcher
    AT->>API: POST /api/agent/start {cols, rows, command}
    API->>API: verifica trustedLocal o sameOrigin+x-viewer-token
    API->>AG: start(body)
    AG->>AG: si hay sesión activa, stop()
    AG->>PTY: open({cwd: projectRoot, cols, rows})
    PTY-->>AG: sesión con pid
    AG-->>API: info(cwd, pid, running)
    API-->>AT: 200 {ok: true, info}
    AT->>AT: applyInfo, fitToScreen y focus
    AG->>PTY: 400 ms después escribe command + CR
    PTY-->>AG: onData
    AG->>SSE: publish {type: agent, event: data}
    SSE-->>AT: evento data por /api/events
    AT->>AT: terminal.write(data)
```

<!-- Text fallback: el operador elige un launcher de la lista estática de UI; la UI envía el comando literal a `/api/agent/start`. El backend autoriza por origen/token, detiene una sesión previa si existe, abre el PTY y devuelve el estado; a los 400 ms inyecta el comando en el shell. La salida vuelve por SSE y la UI la escribe en xterm. No hay validación backend de allowlist en este flujo. -->

#### 2. Consumo compartido de eventos SSE al navegar

```mermaid
sequenceDiagram
    participant T as TerminalView / AgentTerminal
    participant V as ViewerDataService root
    participant S as SharedEventStream
    participant API as Express /api/events
    T->>V: subscribeEvents()
    V->>S: events
    S->>API: EventSource /api/events (si es el primer consumidor)
    API-->>S: snapshot y eventos change/agent
    S-->>V: Subject.next(event)
    V-->>T: entrega a todos los consumidores
    T->>T: navigates fuera de Terminal
    T->>S: unsubscribe (consumidores--)
    S-->>API: close() solo si consumidores === 0
```

<!-- Text fallback: una sola conexión EventSource se comparte entre los componentes que llaman a ViewerDataService.subscribeEvents(). Al salir de Terminal, la suscripción de la vista se libera, pero la conexión permanece mientras queden consumidores root; se cierra al bajar a cero y se reabre al aparecer otro. -->

#### 3. Abrir, editar y guardar un archivo de la terminal

```mermaid
sequenceDiagram
    participant U as Operador
    participant TV as TerminalViewComponent
    participant FR as terminal-file-routes.ts
    participant TF as terminal-files.ts
    participant FS as Disco
    U->>TV: Abre archivo de la lista/árbol
    TV->>FR: POST /api/agent/file {action: read, project, path}
    FR->>TF: terminalFiles(root, maxFile).read(path)
    TF->>FS: open O_NOFOLLOW + fstat + read
    TF-->>FR: {path, content, version, location?}
    FR-->>TV: contenido y versión
    U->>TV: Edita y guarda
    TV->>FR: POST /api/agent/file {action: write, content, version}
    FR->>TF: write(path, content, version, copy?)
    TF->>FS: archivo temporal atómico + rename/link
    TF-->>FR: {path, content, version nueva}
    FR-->>TV: snapshot actualizado
```

<!-- Text fallback: leer y escribir archivos pasa siempre por `terminal-files.ts`, que confina la ruta al proyecto, rechaza symlinks, rutas restringidas y binarios, calcula versión SHA-256 y escribe de forma atómica; los conflictos devuelven 409. -->

## Interaction Diagrams

### Retorno a Terminal con transporte compartido (2026-12-30)

```mermaid
sequenceDiagram
    participant U as Persona
    participant R as Router y shell
    participant T as TerminalView y AgentTerminal
    participant S as SharedEventStream
    participant A as API HTTP y SSE
    U->>R: Entrar en Terminal
    R->>T: Crear vista
    T->>S: subscribeEvents / subscribeEventOpenings
    S->>A: Abre un único EventSource si consumers=0
    T->>A: GET /api/overview?edited=1
    U->>R: Navegar a Intents
    R->>T: Destruir vista
    T->>S: unsubscribe
    Note over S: La conexión sigue si quedan consumidores root
    U->>R: Volver a Terminal
    R->>T: Crear nueva vista
    T->>S: subscribeEvents (misma conexión física)
```

<!-- Text fallback: TerminalView y AgentTerminal se suscriben al mismo SharedEventStream. Al salir de Terminal sus suscripciones se liberan, pero los servicios root mantienen la conexión; al volver no se abre un EventSource adicional mientras haya consumidores. -->

### Reabrir panel de terminal del agente (2026-12-30)

```mermaid
sequenceDiagram
    participant UI as AgentTerminalComponent
    participant XT as xterm
    participant API as API agent
    participant PTY as Sesión backend
    UI->>XT: Crear y montar Terminal + FitAddon
    UI->>API: GET /api/agent
    API->>PTY: info y getBuffer
    PTY-->>UI: Estado y salida acumulada
    UI->>XT: Escribir buffer
    UI->>API: Suscripción SSE vía ViewerDataService
    Note over UI,PTY: Al destruir UI se cierra suscripción y se dispone xterm
    Note over UI,PTY: La sesión PTY no se detiene por navegar
```

<!-- Text fallback: cada montaje crea un xterm, consulta estado/buffer y consume eventos del stream compartido. Destroy libera xterm, observer, frame y suscripción; solo una acción explícita detiene el PTY backend. Referencias: agent-terminal.component.ts:406-485 y server/services/agent.ts:210-339. -->

## Síntesis histórica preservada

Las secciones siguientes conservan prosa y diagramas del 2026-12-17 y 2026-12-29 fuera del foco; no se revalidaron globalmente. Sus recuentos, líneas y afirmaciones de ausencia de funciones pueden haber quedado obsoletos. Las interacciones históricas complementan, no sustituyen, las actuales anteriores.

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
5. **Ediciones y terminal**: la terminal PTY (`services/agent.ts`) emite eventos `agent` por SSE; `scripts/terminal-edits.mjs` (plugin inyectado en `OPENCODE_CONFIG_CONTENT`) notifica `POST /api/agent/edited`; `session-edits.ts`, `edit-observer.ts` y `git-edited-files.ts` alimentan la lista de archivos editados en `/api/overview?edited=1`. En el área focalizada, `terminal-file-routes.ts` sirve `POST /api/agent/file` y `POST /api/agent/edited` apoyándose en `terminal-files.ts` y `edit-observer.ts`.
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
- **SSE compartido en cliente (2026-12-29/30)**: `SharedEventStream` concentra un `EventSource` por space en `ViewerDataService` y evita abrir conexiones duplicadas al navegar o suscribir varios componentes; `events` no hace replay de mensajes.

### Improvement Opportunities

- Implementar la allowlist backend de lanzadores en `/api/agent/start` (y en `agent.start` como defensa en profundidad) reutilizando o creando un catálogo de launchers permitidos y devolviendo RFC 9457; `command-catalog.ts` hoy solo cubre runners de `/aidlc`.
- Resolver la falta de observabilidad de sistema y de contexto AI-DLC en el header: endpoint/stream para CPU/RAM (`os`) y para chips de Gate/artefacto/aviso de espera.
- Incorporar herramientas de xterm (búsqueda, enlaces de rutas, exportar buffer) con addons o serialización controlada; hoy solo `FitAddon`.
- Persistir historial y último launcher en `localStorage` con aislamiento por proyecto/space, coherente con el patrón de borradores existente.
- Unificar el estilo de módulos del servidor (todos los archivos `.ts` mezclan `import`/`require` y `export`/`module.exports`); activar `strict` en `tsconfig.server.json` de forma progresiva.
- Retirar o aislar definitivamente la UI heredada (`public/index.html`, `public/viewer.html`) cuando el trabajo nuevo solo use Angular, y actualizar `README.md` (entrada `server.ts`, rutas Angular, módulos actuales).
- Eliminar código muerto (`IntentDetailComponent`) y dividir archivos grandes (`terminal-view.component.ts` 2146 líneas, `agent-terminal.component.ts` 882, `intent-view.models.ts` 543, `tools-panel.component.ts` 459, `content-view.component.ts` 445, `ai-providers.ts` 447, `approval-history.ts` 425).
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
