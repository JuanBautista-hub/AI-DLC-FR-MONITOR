# Architecture — aidlc-viewer

## Architecture Analysis

### System Overview

`aidlc-viewer` es una aplicación web de un solo repositorio con tres superficies que comparten un mismo backend:

1. **API + servidor estático** (Node.js + Express 5, TypeScript compilado a CommonJS con `tsc`). Expone `/api/*`, SSE, `/raw/*`, `/mcp` y sirve la build Angular bajo `/app/`.
2. **Aplicación Angular 20** (componentes standalone, signals, rutas lazy). Es la UI principal desde la raíz (redirige a `/app/intents`).
3. **UI legada vanilla** (`public/index.html` y `public/viewer.html`), servida en `/legacy`, `/view` y `/viewer.html`. Reutiliza parte de los mismos endpoints.

La fuente de verdad es el **árbol de archivos AI-DLC** en disco (`aidlc/`): estado (`aidlc-state.md`), audit (`audit/*.md`), artefactos por etapa, unidades de construcción y codekb. El servidor parsea esos archivos; el visor no mantiene una base de datos de negocio propia. Solo persiste configuración local (proveedores IA, estado de proyecto y aprobaciones locales) mediante `node:sqlite` con respaldo JSON en `data/`.

### Architectural Style

**Monolito modular con puertos y adaptadores (hexagonal ligero) en el servidor**, más una **SPA Angular** servida por ese mismo servidor.

Evidencia:

- `server/adapters/ports.ts` define interfaces (`HttpPort`, `SettingsPort`, `ProviderTransport`, `PtyPort`, `TerminalSession`).
- `server/adapters/mcp.ts` y `server/adapters/pty-adapter.ts` son adaptadores de infraestructura; `server/routes/route-adapters.ts` cablea dependencias inyectables.
- `server/services/*` concentra dominio y orquestación (aidlc, store, approvals, approval-history, activity, watcher, project, files, ai, agent).
- `server/infra/{config,db}.ts` y `server/lib/{http,fs-utils}.ts` son infraestructura y utilidades compartidas.
- En el cliente, cada feature separa **modelos puros** (adaptadores/ACL), **servicios de datos** (`HttpClient` + `EventSource`) y **servicios de estado** con signals, de los **componentes presentacionales**.

No es microservicios (no hay procesos separados ni red entre módulos), ni serverless (escucha un proceso Node local), ni un monolito de capas rígidas: la organización es por responsabilidad con dependencias inyectadas.

### Component Relationships

```mermaid
flowchart TD
  U[Persona desarrollador u operador] --> B[Navegador]
  B --> A[App Angular bajo /app]
  B --> L[UI legada /legacy y /view]
  A -->|HTTP y SSE| S[Servidor Express 5]
  L -->|HTTP y SSE| S
  M[Cliente MCP opencode] -->|JSON-RPC en /mcp| S
  S --> FS[(Workspace aidlc en disco)]
  S --> DB[(data: SQLite o JSON)]
  S -->|HTTPS streaming| P[Proveedores IA externos]
  S -->|PTY| SH[Shell local node-pty]
```

<!-- Fallback textual: una persona usa el navegador; la app Angular y la UI legada consumen el servidor Express por HTTP/SSE; un cliente MCP habla JSON-RPC en /mcp; el servidor lee/escribe el workspace aidlc en disco, persiste configuración en data (SQLite o JSON), llama a proveedores IA externos por HTTPS y abre un shell local vía node-pty. -->

### Server Layering

```mermaid
flowchart LR
  subgraph Entrada
    R[routes.ts]
    RA[route-adapters.ts]
  end
  subgraph Handlers
    W[workspace-routes]
    AP[approval-routes]
    AI[ai-routes]
    TE[terminal-routes]
    MC[mcp adapter]
  end
  subgraph Servicios
    S1[aidlc]
    S2[store y SSE]
    S3[approvals]
    S4[approval-history]
    S5[activity]
    S6[watcher]
    S7[project]
    S8[files y file-service]
    S9[ai y providers y context]
    S10[agent]
  end
  subgraph Infra y lib
    C[infra config]
    D[infra db]
    H[lib http]
    F[lib fs-utils]
  end
  R --> RA
  RA --> W
  RA --> AP
  RA --> AI
  RA --> TE
  RA --> MC
  W --> S1
  W --> S7
  W --> S8
  AP --> S2
  AP --> S3
  AP --> S4
  AP --> S5
  AI --> S9
  TE --> S10
  MC --> S2
  MC --> S1
  S2 --> D
  S3 --> S2
  S3 --> S1
  S4 --> S1
  S4 --> S3
  S5 --> S2
  S5 --> S1
  S6 --> S2
  S6 --> S1
  S6 --> S3
  S6 --> S5
  S7 --> S6
  S7 --> D
  S8 --> F
  S8 --> C
  S9 --> D
  S9 --> F
  S10 --> S2
  S10 --> C
  S1 --> F
  S1 --> C
  H --> C
  F --> C
```

<!-- Fallback textual: routes.ts delega en route-adapters.ts, que construye los handlers de workspace, aprobaciones, IA, terminal y MCP. Los handlers usan servicios de dominio (aidlc, store, approvals, approval-history, activity, watcher, project, files, ai, agent). Los servicios dependen de infra config/db y lib http/fs-utils; store persiste en db y watcher publica por store; approval-history y approvals leen aidlc; project reinicia el watcher y guarda estado en db. -->

### Frontend Component Relationships

```mermaid
flowchart TD
  SH[AppShellComponent] --> RT[RouterOutlet]
  SH --> AV[AiViewComponent]
  SH --> AS[ApprovalsStateService]
  RT --> IV[IntentsView]
  RT --> PV[PipelineView]
  RT --> DV[DocumentViewer]
  RT --> ACV[ActivityView]
  RT --> APV[ApprovalsView]
  RT --> PPV[ProjectPicker]
  RT --> TV[TerminalView]
  IV --> IL[IntentList]
  IV --> PV
  PV --> PT[PipelineTimeline]
  PV --> SA[StageArtifacts]
  PV --> DV
  APV --> APP[ApprovalsPanel]
  APV --> AH[ApprovalHistory]
  APV --> DV
  ACV --> AF[ActivityFeed]
  IV --> VSS[ViewerStateService]
  VSS --> VDS[ViewerDataService]
  AS --> ADS[ApprovalsDataService]
  ADS --> VDS
  ACV --> ADT[ActivityDataService]
  ADT --> VDS
  VDS -->|api overview intent events| API[(API Express)]
```

<!-- Fallback textual: el shell monta el router y el asistente IA, y consulta el estado de aprobaciones para el badge. Las rutas lazy cargan Intents, Pipeline, Documento, Actividad, Aprobaciones, Proyecto y Terminal. Intents compone IntentList y PipelineView; PipelineView compone timeline, artefactos y visor de documento; Aprobaciones compone panel, historial y visor. ViewerStateService usa ViewerDataService (API + SSE); ActivityDataService y ApprovalsDataService reutilizan ese mismo ViewerDataService. -->

### Data Flow

1. **Lectura de estado**: `ViewerDataService.getIntents()` llama `GET /api/overview`; el handler invoca `aidlc.listIntents()`, que lee `intents.json`, `active-intent`, cada `aidlc-state.md` y el audit. La respuesta cruda se adapta a `IntentView[]` con funciones puras (`adaptIntentList`, `listViewStatus`).
2. **Detalle reconciliado**: `GET /api/intent` ejecuta `aidlc.intentDetail()`, que parsea estado + audit, deriva la actividad real (`deriveLive`) y reconcilia (`reconcileLive`): el audit gana sobre el estado declarado.
3. **Artefactos y documento**: `GET /api/stage` lista archivos de la etapa (y de cada unidad en `construction`); el contenido se pide a `GET /api/file` (texto) o `/raw/*` (imagen/HTML). El cliente adapta a `StageArtifact`/`DocumentView` y renderiza Markdown escapado, JSON, tablas, imágenes o HTML en sandbox.
4. **Actualización en vivo**: el servidor vigila el space activo y el ledger de plan approvals (`watcher.ts`); ante un cambio hace debounce y publica en `store`, que reenvía por `GET /api/events` (SSE). El navegador refresca lista/detalle/artefactos sin recargar.
5. **Aprobaciones**: `GET /api/approvals` sincroniza pendientes desde `.aidlc-sessions/plan-approval/*.json`, ledger de preguntas, estados `awaiting/revising` y los publica; el historial se deriva del audit de todos los intents (`approval-history.ts`) y se pagina por decisiones.
6. **Escritura de documentos**: el cliente obtiene el token desde `/api/overview`, hace `PUT /api/file` con `x-viewer-token` y `baseMtime`; `file-service` revalida ruta/autorización, compara `mtime`, copia a `backups/` y reemplaza de forma atómica. Si el archivo cambió en disco devuelve `409`.
7. **IA**: `POST /api/ai/analyze` valida el cuerpo, resuelve proveedor/modelo/clave y hace streaming SSE al proveedor, reemitiendo eventos normalizados (`start`, `delta`, `usage`, `retry`, `notice`, `done`, `error`, `aborted`) como SSE al navegador.
8. **Terminal**: `POST /api/agent/start` abre un PTY; la salida se acumula en buffer, se reemite por SSE (`type: 'agent'`) y se escanea para detectar archivos abribles.
9. **MCP**: `/mcp` expone 9 herramientas que reutilizan `store`, `aidlc` y el sistema de archivos confinado.

### Key Design Decisions

- **Archivos como fuente de verdad**: no se introduce una base de datos de negocio; el servidor parsea `aidlc-state.md` y el audit. *Implicación*: el visor refleja exactamente lo que el motor escribe; cualquier cambio de formato del motor impacta los parsers. *Alternativas descartadas*: duplicar estado en una BD (se desincronizaría) o exigir un API del motor (no existe para todo lo necesario).
- **Estado reconciliado por audit**: `deriveLive`/`reconcileLive` corrigen el desfase entre `aidlc-state.md` y el audit. *Implicación*: la etapa activa es la real, no solo la declarada. *Alternativa descartada*: confiar solo en el estado declarado (mostraba etapas «running» obsoletas).
- **SSE + watcher en lugar de polling**: `fs.watch` con debounce (600 ms por defecto) publica cambios a suscriptores SSE. *Implicación*: refresco barato y casi instantáneo; depende de que el SO entregue eventos de archivo. *Alternativa descartada*: polling periódico (coste y latencia).
- **Puertos y adaptadores en el servidor**: `ports.ts` permite probar handlers y sustituir PTY/MCP/transporte. *Implicación*: los servicios son más testeables; convive con `require`/`module.exports` por compatibilidad.
- **Doble UI (Angular + legada)**: la app Angular es la principal; `public/index.html`/`viewer.html` siguen disponibles. *Implicación*: dos implementaciones del render Markdown y de la navegación; la legada conserva mermaid y pestañas de módulos/arquitectura que la Angular aún no replica.
- **Seguridad por perímetro local**: host/origen permitidos (`localhost`/`127.0.0.1`), token de visor efímero y token MCP opcional. *Implicación*: no apto para exposición en red sin capa adicional. *Alternativa descartada*: autenticación de usuario (fuera del alcance local).
- **Errores RFC 9457 en rutas reconciliadas**: `application/problem+json` con `type/title/status/detail/instance`. *Implicación*: contrato de error consistente en la API nueva; algunas ramas todavía usan el legado `{ error }`.
- **Conflicto optimista por `mtime`**: el guardado exige la versión leída. *Implicación*: evita sobrescrituras silenciosas; el cliente conserva el borrador y re-basa.

### Improvement Opportunities

- Unificar el render Markdown (hoy duplicado en `document-view.models.ts` y en `public/index.html`/`viewer.html`) y portar el render de mermaid a Angular.
- Unificar el contrato de error: completar la migración de todas las ramas al formato RFC 9457.
- Reducir la mezcla ESM/CJS y alinear `strict` del servidor con el del cliente.
- Retirar o aislar `intent-detail.component.ts` (sin uso) y `project.ts` (asume una forma de proyecto ajena: `frontend/`, `src/migrations`, `docker-compose.yml`).
- Añadir un endpoint/contrato para versiones previas de artefactos (necesario para una vista Diff contra etapas anteriores).
- Extraer una capa de contexto del asistente IA para consultas por sección/bloque, hoy inexistente.

### Interaction Diagrams

#### 1. Carga de intents y refresco por SSE

```mermaid
sequenceDiagram
  participant B as Navegador
  participant API as Express
  participant A as services aidlc
  participant FS as Workspace aidlc
  participant W as services watcher
  participant S as services store
  B->>API: GET /api/overview
  API->>A: listIntents
  A->>FS: lee intents.json y active-intent
  A->>FS: lee aidlc-state.md y audit de cada intent
  FS-->>A: texto de estado y audit
  A-->>API: lista de intents con progreso
  API-->>B: root project space intents token
  B->>API: GET /api/events
  API->>S: subscribe
  S-->>B: SSE snapshot con pendientes y notificaciones
  FS-->>W: evento de cambio de archivo
  W->>W: debounce 600 ms
  W->>S: publish type change
  S-->>B: SSE change
  B->>API: GET /api/overview de nuevo
```

<!-- Fallback textual: el navegador pide /api/overview; el servidor llama a aidlc.listIntents, que lee intents.json, active-intent, aidlc-state.md y audit; devuelve la lista con token. El navegador abre /api/events; store envía un snapshot. Cuando watcher detecta un cambio hace debounce y publica un evento change; el navegador refresca la lista sin recargar. -->

#### 2. Artefactos de etapa y apertura de documento

```mermaid
sequenceDiagram
  participant B as Navegador
  participant API as Express
  participant A as services aidlc
  participant F as services files
  B->>API: GET /api/stage con intent phase stage
  API->>A: stageFiles
  A-->>API: lista de archivos con unidad tamano y mtime
  API-->>B: files
  B->>API: GET /api/file con path
  API->>F: lectura y isEditable
  API-->>B: content mtimeMs editable
  Note over B: render Markdown escapado o JSON o tabla o imagen o HTML sandbox
```

<!-- Fallback textual: el navegador pide los archivos de la etapa; aidlc.stageFiles devuelve metadatos; al abrir uno, /api/file devuelve contenido, mtime y editabilidad, y el visor renderiza según el tipo. Las imágenes/HTML usan /raw con CSP sandbox. -->

#### 3. Guardado de documento con conflicto optimista

```mermaid
sequenceDiagram
  participant B as Navegador
  participant API as Express
  participant FS as file-service
  participant D as backups y disco
  B->>API: GET /api/overview para obtener token
  API-->>B: token
  B->>API: PUT /api/file con x-viewer-token y baseMtime
  API->>FS: save path input
  FS->>FS: resuelve ruta y autoriza md no protegido
  FS->>FS: compara baseMtime con mtime actual
  alt mtime coincide
    FS->>D: copia de seguridad
    FS->>D: escribe tmp y renombra
    FS-->>API: ok y nuevo mtimeMs
    API-->>B: 200 ok mtimeMs
  else mtime cambio
    FS-->>API: 409 conflicto
    API-->>B: 409 problem json
  end
```

<!-- Fallback textual: el cliente obtiene el token, envía PUT con baseMtime; file-service revalida ruta y autorización, compara baseMtime con el mtime vigente, copia a backups, escribe de forma atómica y devuelve 200; si el archivo cambió, devuelve 409 y el cliente conserva el borrador. -->

#### 4. Aprobaciones pendientes y decisión

```mermaid
sequenceDiagram
  participant B as Navegador
  participant API as Express
  participant AP as services approvals
  participant S as services store
  participant D as infra db
  B->>API: GET /api/approvals
  API->>AP: sync
  AP->>AP: lee plan approval open questions y estados awaiting
  AP->>S: syncExternal aidlc items
  S->>D: persiste solo cambios
  S-->>B: SSE sync si cambio
  API-->>B: approvals
  B->>API: POST /api/approvals id con decision
  API->>S: resolveApproval
  S->>D: persiste
  S-->>B: SSE decision
  API-->>B: ok approval
```

<!-- Fallback textual: el navegador pide pendientes; approvals sincroniza desde los ledgers del motor y estados awaiting, store los publica por SSE y persiste. Al decidir, POST /api/approvals/:id resuelve en store, persiste y emite un evento decision por SSE. El historial durable se sirve aparte desde el audit. -->

#### 5. Análisis de IA con streaming

```mermaid
sequenceDiagram
  participant B as Navegador
  participant API as ai-routes
  participant AI as services ai
  participant P as Proveedor externo
  B->>API: POST /api/ai/analyze con prompt paths provider model history
  API->>AI: analyzeStream con signal y onEvent
  AI->>AI: resuelve proveedor y arma contexto documental
  AI->>P: POST stream segun estilo del proveedor
  P-->>AI: chunks SSE
  AI-->>API: onEvent delta usage retry notice
  API-->>B: SSE data con type delta o usage o done o error
  Note over B: al cerrar la conexion se aborta la peticion
```

<!-- Fallback textual: el navegador envía la petición; ai-routes valida y streamea; services/ai resuelve proveedor, clave y documentos de contexto, llama al proveedor por SSE y normaliza eventos; la ruta los reemite al navegador. Si el cliente cierra, un AbortController cancela la petición. -->

#### 6. Terminal PTY del agente

```mermaid
sequenceDiagram
  participant B as Navegador xterm
  participant API as terminal-routes
  participant AG as services agent
  participant PTY as node-pty shell
  B->>API: GET /api/agent
  API->>AG: info buffer files
  API-->>B: info buffer files
  B->>API: POST /api/agent/start
  API->>AG: start con cwd cols rows
  AG->>PTY: spawn shell
  PTY-->>AG: onData
  AG->>AG: buffer y deteccion de archivos
  AG-->>B: SSE type agent con data o state o files
  B->>API: POST /api/agent/input con data
  API->>AG: write data
  AG->>PTY: escribe entrada
```

<!-- Fallback textual: el navegador carga info/buffer/archivos, inicia la sesión (node-pty), recibe la salida por SSE type agent y envía entrada/resize/stop por /api/agent/*. El servicio detecta archivos mencionados en la salida y los publica como lista abrible. -->
