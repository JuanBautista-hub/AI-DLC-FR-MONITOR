# Architecture — aidlc-viewer

## Architecture Analysis

### System Overview

`aidlc-viewer` es un **monolito modular local** escrito en JavaScript (CommonJS) sobre el módulo nativo `http` de Node.js. El proceso sirve:

1. Una **UI web** (HTML + JavaScript vanilla, sin bundler) con vistas de pipeline, módulos, actividad, arquitectura, archivos, IA, terminal y configuración.
2. Una **API JSON/SSE** interna bajo `/api/*`.
3. Un **servidor MCP** Streamable HTTP en `/mcp`.
4. Recursos estáticos y binarios (`/`, `/view`, `/vendor/*`, `/raw/*`).

En disco, el servidor mantiene un **store en memoria** (Map/Set) para aprobaciones, notificaciones y suscriptores SSE, y un **store clave-valor persistente** para la configuración global (`data/viewer.db` vía `node:sqlite`, con respaldo `data/viewer.json`). El watcher de archivos observa el space activo y el ledger de aprobaciones, y empuja cambios por SSE.

### Architectural Style

**Monolito modular + event-driven local**, con degradación grácil. Evidencia:

- Módulos por responsabilidad bajo `server/` (`config`, `aidlc`, `project`, `files`, `approvals`, `activity`, `watcher`, `store`, `mcp`, `ai`, `agent`) coordinados por un único enrutador (`server/routes.js`).
- Comunicación servidor→cliente por **SSE** (`/api/events`), no por polling (`public/index.html:1590-1592`).
- Persistencia por **adaptador**: SQLite nativo si está disponible; si no, JSON (`server/db.js:69-84`).
- Dependencias opcionales toleradas: `node-pty` (`server/agent.js:10-13`), `node:sqlite` (`server/db.js:13-24`), `mermaid`/`xterm` cargados bajo demanda en el cliente.

No hay framework HTTP, ORM, sistema de plantillas ni bundler de JavaScript. No hay microservicios ni contenedores.

### Component Relationships

```mermaid
flowchart LR
  UI["Web UI"] -->|"fetch /api/*"| R["HTTP Router"]
  UI -->|"EventSource /api/events"| S["Shared Store and SSE Hub"]
  R --> A["AI-DLC Domain Reader"]
  R --> P["Project Scanner"]
  R --> F["File Editor and Raw Server"]
  R --> AP["Approvals Collector"]
  R --> ST["Shared Store and SSE Hub"]
  R --> AI["AI Provider Gateway"]
  R --> AG["Agent PTY Terminal"]
  R --> M["MCP Server"]
  A --> FU["Filesystem Utilities"]
  P --> FU
  F --> FU
  AP --> A
  AP --> S
  W["Filesystem Watcher"] --> AP
  W --> AC["Activity Notifier"]
  W --> S
  AC --> S
  S --> UI
  AI --> DB["Persistence Store"]
  M --> ST
  M --> A
  M --> FU
  C["Configuration"] --> R
  C --> A
  C --> P
  C --> F
  C --> AP
  C --> W
  C --> AI
  C --> AG
  C --> DB
```

**Texto de respaldo**: la UI llama al enrutador HTTP para datos y mantiene una conexión SSE con el store. El enrutador delega en dominios: el lector AI-DLC, el escáner de proyecto, el editor de archivos, el recolector de aprobaciones, el store, la pasarela de IA, el terminal PTY y el servidor MCP. El watcher dispara la recolección de aprobaciones y de actividad, que publican en el store y este difunde a la UI. Configuración atraviesa transversalmente; el store de persistencia solo lo usan la IA y la configuración de proyecto.

### Data Flow

1. **Lectura del workspace**: `routes` → `aidlc`/`project` → `fs-utils` lee `aidlc/spaces/<space>/...`, parsea `aidlc-state.md`, `audit/*.md`, `unit-of-work.md` y `codekb/*.md`; devuelve JSON.
2. **Cambios en disco**: `fs.watch` (raíz, space y ledger) → debounce → `approvals.sync()` y `activity.sync()` → `store.publish()`/`syncExternal()` → broadcast SSE → la UI refresca (`scheduleRefresh`).
3. **Aprobaciones MCP**: herramienta MCP → `store.requestApproval()`/`resolveApproval()` → broadcast SSE → UI. Las aprobaciones de AI-DLC se recolectan del ledger y se publican como `readOnly`.
4. **Análisis IA**: `POST /api/ai/analyze` valida y lee los documentos seleccionados → llamada al proveedor con streaming → traducción SSE (`delta`, `retry`, `usage`, `done`) → UI.
5. **Terminal**: `POST /api/agent/start` abre un PTY → salida por SSE tipo `agent` → entrada por `POST /api/agent/input`.

### Key Design Decisions

| Decisión | Contexto | Consecuencia | Alternativas rechazadas |
|---|---|---|---|
| Sin framework HTTP | Servidor local pequeño, dependencias mínimas | Menos abstracción y arranque rápido; enrutamiento y validación manuales | Express/Fastify |
| SSE + `fs.watch` en lugar de polling | Evitar refrescos constantes y latencia | Actualizaciones push; requiere reconexión y debounce | Polling periódico, WebSocket |
| Seguridad local por `Host`/`Origin` + token de proceso | Servicio en `127.0.0.1` sin autenticación de usuarios | Bloquea CSRF/DNS rebinding y escrituras sin token; el token se expone al mismo origen | Login, OAuth, TLS |
| Aprobaciones AI-DLC de solo lectura | El motor es la fuente de verdad de sus gates | Evita estados divergentes; el usuario decide en el harness | Escritura directa del ledger |
| Adaptador de persistencia SQLite→JSON | `node:sqlite` es experimental | Funciona sin dependencias nativas; el backend cambia en silencio | Solo archivo JSON, SQLite obligatorio |
| Pasarela multi-proveedor de IA | Varias APIs con formatos distintos | Un solo contrato interno (`openai`/`gemini`/`anthropic`) y reintentos | Acoplarse a un proveedor |
| PTY opcional | `node-pty` es nativo y puede fallar al instalar | La app arranca sin terminal; informa `available: false` | Terminal obligatoria |

**Implicaciones de seguridad** (obligatorias para la fase): el servicio solo escucha en loopback; `sameOrigin` valida `Host` y `Origin`; las escrituras exigen `trustedLocal` o token `x-viewer-token`; `/raw/*` sirve HTML con CSP `sandbox` sin scripts; `resolveSafe` impide salir de la raíz AI-DLC y segmentos ocultos; las claves de IA se guardan por proveedor y nunca se devuelven al navegador. Riesgo residual: el token de escritura se entrega en `GET /api/overview` a peticiones del mismo origen, de modo que la frontera real es el control de `Host`/`Origin`.

### Improvement Opportunities

- Introducir pruebas automatizadas y CI (hoy no hay ninguna).
- Dividir `server/ai.js` (467 líneas) por proveedor y extraer el cliente SSE.
- Extraer la UI de `public/index.html` (1595 líneas) a módulos; unificar el renderizador Markdown duplicado con `public/viewer.html`.
- Formalizar contratos de API (OpenAPI) y validación de entrada por esquema.
- Reducir los `catch { /* ignore */ }` silenciosos con logging estructurado.
- Encapsular `config` en un objeto inyectable para permitir pruebas y evitar estado global mutable.
- Documentar y estabilizar el formato del workspace AI-DLC del que dependen los parsers.

## Interaction Diagrams

### 1. Refresco de estado y toasts desde el audit

```mermaid
sequenceDiagram
  participant FS as Sistema de archivos
  participant W as Filesystem Watcher
  participant AP as Approvals Collector
  participant AC as Activity Notifier
  participant ST as Shared Store SSE Hub
  participant UI as Web UI
  FS->>W: cambio en space o ledger
  W->>W: debounce 600 ms
  W->>AP: sync()
  AP->>AP: lee plan-approval y open-questions
  AP->>ST: syncExternal source=aidlc
  W->>AC: sync()
  AC->>AC: parseAudit y filtra eventos notables
  AC->>ST: addNotification
  ST-->>UI: SSE sync / approval / notify
  UI->>UI: renderApprovals y showToast
```

**Texto de respaldo**: un cambio en disco despierta al watcher, que tras un debounce recalcula aprobaciones abiertas y eventos notables del audit. El recolector publica las aprobaciones externas y el notificador añade toasts; el store difunde los eventos por SSE y la UI actualiza el panel y los avisos.

### 2. Aprobación MCP y resolución desde la UI

```mermaid
sequenceDiagram
  participant AG as Agente MCP
  participant M as MCP Server
  participant ST as Shared Store SSE Hub
  participant UI as Web UI
  AG->>M: tools/call request_approval
  M->>ST: requestApproval
  ST-->>UI: SSE approval
  UI->>UI: renderApprovals
  UI->>ST: POST /api/approvals id decision
  ST->>ST: resolveApproval
  ST-->>UI: SSE decision
  ST-->>M: long-poll resuelve
  M-->>AG: approval decidida
```

**Texto de respaldo**: el agente pide una aprobación por MCP; el store la registra y la UI la muestra. Cuando la persona decide, la UI llama al endpoint de resolución, el store actualiza el estado, difunde la decisión por SSE y desbloquea la espera (long-poll) del agente MCP.

### 3. Análisis IA con streaming

```mermaid
sequenceDiagram
  participant UI as Web UI
  participant R as HTTP Router
  participant AI as AI Provider Gateway
  participant DB as Persistence Store
  participant P as Proveedor externo
  UI->>R: POST /api/ai/analyze paths prompt
  R->>AI: analyze(req res body)
  AI->>DB: load configuracion y claves
  AI->>AI: readSelection y buildUserPrompt
  AI->>P: peticion streaming con reintentos
  P-->>AI: chunks SSE
  AI-->>UI: SSE start delta retry usage done
  UI->>UI: renderAIOutput
```

**Texto de respaldo**: la UI envía los documentos y la instrucción; la pasarela carga la configuración y las claves del store persistente, arma el contexto, llama al proveedor con reintentos y traduce el streaming a eventos SSE que la UI pinta incrementalmente.

### 4. Terminal PTY de agente

```mermaid
sequenceDiagram
  participant UI as Web UI
  participant R as HTTP Router
  participant AG as Agent PTY Terminal
  participant ST as Shared Store SSE Hub
  participant PTY as Proceso opencode o shell
  UI->>R: POST /api/agent/start command cols rows
  R->>AG: start(opts)
  AG->>PTY: pty.spawn
  PTY-->>AG: onData
  AG->>ST: publish type=agent event=data
  ST-->>UI: SSE agent data
  UI->>R: POST /api/agent/input data
  R->>AG: write(data)
  AG->>PTY: term.write
```

**Texto de respaldo**: la UI arranca un PTY con el comando indicado; la salida del proceso se acumula en búfer y se difunde por SSE, mientras la entrada del terminal web se reenvía al PTY. La detección de rutas de archivo en la salida genera enlaces para abrir o revisar con IA.
