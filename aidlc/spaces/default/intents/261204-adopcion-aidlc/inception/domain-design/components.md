# Component Catalogue — aidlc-viewer

Diseño de los bloques lógicos del cambio y del visor completo (Q1 = B): frontend Angular de observabilidad + backend existente re-documentado. La UI consume la API HTTP/SSE existente y la reconciliación de estado sigue en el backend (Q2 = A); el backend es dueño de las entidades y el frontend usa view models (Q4 = A); los componentes presentacionales usan servicios de estado con un servicio de datos que adapta la API (Q5 = A).

Fuentes: requirements.md (FR1–FR6, NFR1–NFR5), stories.md (US1.1–US5.1), architecture.md y component-inventory.md (brownfield) y team-practices.md.

Entities captured at ownership + shape level only; full schema/validation belongs to Functional Design.

```yaml
components:
  # ---------- Backend existente (Node.js/CommonJS) ----------
  - name: HttpServerRouter
    summary: Servidor HTTP, enrutado, estáticos y validación de origen/token.
    behaviour: >
      Escucha en loopback, enruta /api/*, /api/events (SSE), /mcp y estáticos;
      valida Host/Origin y token en escrituras.
    responsibilities:
      - Única superficie pública del proceso
      - Enrutado y validación ad hoc
    depends_on:
      - { component: Configuration, interaction: puerto/host/límites, style: sync }
      - { component: FilesystemUtilities, interaction: lectura de estáticos, style: sync }
      - { component: AidlcDomainReader, interaction: datos de intents/estado, style: sync }
      - { component: ProjectScanner, interaction: datos de arquitectura, style: sync }
      - { component: FileEditor, interaction: edición/raw, style: sync }
      - { component: SharedStore, interaction: aprobaciones/SSE, style: sync }
      - { component: ApprovalsCollector, interaction: aprobaciones pendientes, style: sync }
      - { component: AiProviderGateway, interaction: análisis IA, style: sync }
      - { component: AgentTerminal, interaction: terminal PTY, style: sync }
      - { component: McpServer, interaction: monta /mcp, style: sync }
      - { component: FilesystemWatcher, interaction: arranque/parada, style: sync }
    dependents: []
    entities: []

  - name: Configuration
    summary: Configuración central y estado mutable del proyecto.
    behaviour: Resuelve raíz AI-DLC/proyecto, puerto, límites, extensiones y nombres protegidos.
    responsibilities: [Configuración global, Resolución de raíz]
    depends_on:
      - { component: PersistenceStore, interaction: estado guardado del proyecto, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "lee configuración" }
      - { component: FilesystemUtilities, interaction: "lee configuración" }
      - { component: AidlcDomainReader, interaction: "lee configuración" }
      - { component: ProjectScanner, interaction: "lee configuración" }
      - { component: FileEditor, interaction: "lee configuración" }
      - { component: ApprovalsCollector, interaction: "lee configuración" }
      - { component: ActivityNotifier, interaction: "lee configuración" }
      - { component: FilesystemWatcher, interaction: "lee configuración" }
      - { component: McpServer, interaction: "lee configuración" }
      - { component: AiProviderGateway, interaction: "lee configuración" }
      - { component: AgentTerminal, interaction: "lee configuración" }
    entities: []

  - name: FilesystemUtilities
    summary: Utilidades tolerantes de archivos y rutas seguras.
    behaviour: Lectura/listado/conteo, resolveSafe confina a la raíz AI-DLC, expandPath.
    responsibilities: [Acceso a disco tolerante, Confinamiento de rutas]
    depends_on:
      - { component: Configuration, interaction: raíz y extensiones, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "lectura" }
      - { component: AidlcDomainReader, interaction: "lectura" }
      - { component: ProjectScanner, interaction: "lectura" }
      - { component: FileEditor, interaction: "lectura" }
      - { component: ApprovalsCollector, interaction: "lectura" }
      - { component: ActivityNotifier, interaction: "lectura" }
      - { component: McpServer, interaction: "lectura" }
      - { component: AiProviderGateway, interaction: "lectura" }
    entities: []

  - name: PersistenceStore
    summary: Almacén clave-valor (SQLite nativo o JSON).
    behaviour: get/set/del/keys con backend SQLite (node:sqlite) o JSON atómico.
    responsibilities: [Persistencia de configuración]
    depends_on: []
    dependents:
      - { component: Configuration, interaction: "estado del proyecto" }
      - { component: ProjectScanner, interaction: "guarda raíz" }
      - { component: AiProviderGateway, interaction: "claves de proveedor" }
    entities: []

  - name: AidlcDomainReader
    summary: Lector del workspace AI-DLC (intents, estado, audit, artefactos).
    behaviour: >
      Resuelve space activo, lista intents, parsea aidlc-state.md y audit/*.md,
      deriva estado real con deriveLive, calcula progreso y módulos.
    responsibilities: [Modelo de lectura del dominio, Reconciliación estado/audit]
    depends_on:
      - { component: Configuration, interaction: space/raíz, style: sync }
      - { component: FilesystemUtilities, interaction: lectura, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "datos" }
      - { component: ProjectScanner, interaction: "datos de proyecto" }
      - { component: ApprovalsCollector, interaction: "intents/etapas" }
      - { component: ActivityNotifier, interaction: "audit" }
      - { component: FilesystemWatcher, interaction: "cambios" }
      - { component: McpServer, interaction: "lectura workspace" }
    entities:
      - name: Intent
        identifier: id
        attributes: [id, slug, status, activeStage]
      - name: Stage
        identifier: id
        attributes: [intentId, phase, name, status, artifacts]
        references:
          - { entity: Intent, owned_by: AidlcDomainReader, relationship: "cada Stage pertenece a un Intent" }
      - name: ActivityEvent
        identifier: id
        attributes: [timestamp, event, stage, actor]
        references:
          - { entity: Intent, owned_by: AidlcDomainReader, relationship: "cada evento pertenece a un Intent" }
      - name: Document
        identifier: path
        attributes: [path, content, kind]
        references:
          - { entity: Stage, owned_by: AidlcDomainReader, relationship: "cada documento cuelga de una etapa" }

  - name: ProjectScanner
    summary: Escaneo de arquitectura/tecnologías del proyecto.
    behaviour: Lee package.json, cuenta archivos, detecta migraciones/documentos CodeKB, lista raíces.
    responsibilities: [Vista de arquitectura, Cambio de raíz]
    depends_on:
      - { component: Configuration, interaction: raíz, style: sync }
      - { component: FilesystemUtilities, interaction: lectura, style: sync }
      - { component: AidlcDomainReader, interaction: documentos CodeKB, style: sync }
      - { component: PersistenceStore, interaction: guarda raíz, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "datos de arquitectura" }
    entities: []

  - name: FileEditor
    summary: Edición de .md y entrega raw con CSP.
    behaviour: Define editables (.md, no protegidos), guarda con backup y control de mtime; sirve raw con sandbox.
    responsibilities: [Edición segura, Entrega raw]
    depends_on:
      - { component: Configuration, interaction: reglas, style: sync }
      - { component: FilesystemUtilities, interaction: lectura/escritura, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "editar/raw" }
    entities: []

  - name: SharedStore
    summary: Estado en memoria (aprobaciones, notificaciones, suscriptores SSE).
    behaviour: Map de aprobaciones, cola de notificaciones, Set de suscriptores; difunde por SSE.
    responsibilities: [Estado compartido, Hub SSE]
    depends_on: []
    dependents:
      - { component: HttpServerRouter, interaction: "SSE y aprobaciones" }
      - { component: ApprovalsCollector, interaction: "publica aprobaciones" }
      - { component: ActivityNotifier, interaction: "publica notificaciones" }
      - { component: FilesystemWatcher, interaction: "publica sync" }
      - { component: McpServer, interaction: "aprobaciones MCP" }
      - { component: AgentTerminal, interaction: "salida por SSE" }
    entities: []

  - name: ApprovalsCollector
    summary: Recolecta aprobaciones/preguntas abiertas del motor AI-DLC.
    behaviour: Lee ask-*.json, ledgers de preguntas, los cruza con estado/audit; publica solo lectura.
    responsibilities: [Recolección de aprobaciones]
    depends_on:
      - { component: Configuration, interaction: configuración, style: sync }
      - { component: FilesystemUtilities, interaction: lectura, style: sync }
      - { component: AidlcDomainReader, interaction: intents/etapas, style: sync }
      - { component: SharedStore, interaction: publica, style: event }
    dependents:
      - { component: HttpServerRouter, interaction: "pendientes" }
      - { component: FilesystemWatcher, interaction: "sync" }
    entities:
      - name: Approval
        identifier: id
        attributes: [intentId, stage, title, documentPath, decision, date]
        references:
          - { entity: Intent, owned_by: AidlcDomainReader, relationship: "cada Approval pertenece a un Intent" }

  - name: ActivityNotifier
    summary: Convierte eventos del audit en notificaciones.
    behaviour: Lee audit, filtra eventos notables, asigna nivel, evita duplicados y limita toasts.
    responsibilities: [Notificaciones]
    depends_on:
      - { component: Configuration, interaction: configuración, style: sync }
      - { component: FilesystemUtilities, interaction: lectura, style: sync }
      - { component: AidlcDomainReader, interaction: audit, style: sync }
      - { component: SharedStore, interaction: difunde, style: event }
    dependents:
      - { component: FilesystemWatcher, interaction: "sync" }
    entities: []

  - name: FilesystemWatcher
    summary: Observa disco y dispara sincronización.
    behaviour: fs.watch en raíz/space/ledger con debounce; ignora carpetas ruidosas; reinicia al cambiar de space.
    responsibilities: [Observación de disco]
    depends_on:
      - { component: Configuration, interaction: rutas, style: sync }
      - { component: SharedStore, interaction: publica, style: event }
      - { component: AidlcDomainReader, interaction: lectura, style: sync }
      - { component: ApprovalsCollector, interaction: sync, style: sync }
      - { component: ActivityNotifier, interaction: sync, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "arranque" }
      - { component: ProjectScanner, interaction: "cambio de raíz" }
    entities: []

  - name: McpServer
    summary: Servidor MCP Streamable HTTP.
    behaviour: 9 herramientas; transportes por sesión; valida host/token; traduce a store/lector.
    responsibilities: [Integración MCP]
    depends_on:
      - { component: Configuration, interaction: configuración, style: sync }
      - { component: FilesystemUtilities, interaction: lectura, style: sync }
      - { component: SharedStore, interaction: aprobaciones, style: sync }
      - { component: AidlcDomainReader, interaction: lectura, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "monta /mcp" }
    entities: []

  - name: AiProviderGateway
    summary: Pasarela multi-proveedor de IA con streaming.
    behaviour: Configura proveedores, guarda claves, arma prompt, streaming con reintentos.
    responsibilities: [Integración IA]
    depends_on:
      - { component: Configuration, interaction: configuración, style: sync }
      - { component: PersistenceStore, interaction: claves/config, style: sync }
      - { component: FilesystemUtilities, interaction: lectura de documentos, style: sync }
    dependents:
      - { component: HttpServerRouter, interaction: "análisis" }
    entities: []

  - name: AgentTerminal
    summary: Terminal PTY opcional para agentes/shell.
    behaviour: Ciclo de vida PTY, búfer, detección de rutas, salida por SSE; degrada si falta node-pty.
    responsibilities: [Terminal web]
    depends_on:
      - { component: Configuration, interaction: configuración, style: sync }
      - { component: SharedStore, interaction: salida SSE, style: event }
    external_dependencies:
      - { name: node-pty, kind: other, purpose: "PTY opcional" }
    dependents:
      - { component: HttpServerRouter, interaction: "start/input" }
    entities: []

  # ---------- Frontend Angular (nuevo) ----------
  - name: AppShellComponent
    summary: Shell con pestañas y enrutado de la UI.
    behaviour: Navegación por pestañas (Intents, Pipeline, Aprobaciones, Actividad); router-outlet.
    responsibilities: [Layout raíz, Navegación]
    depends_on:
      - { component: ViewerStateService, interaction: estado global, style: sync }
    dependents: []
    entities: []

  - name: ViewerDataService
    summary: Servicio de datos Angular; adapta API HTTP/SSE a view models (anti-corruption layer).
    behaviour: Llama /api/* y /api/events, traduce JSON a view models y propaga por Observables.
    responsibilities: [Acceso a datos, Adaptación (ACL)]
    depends_on:
      - { component: HttpServerRouter, interaction: "HTTP/SSE", style: async }
    dependents:
      - { component: ViewerStateService, interaction: "carga datos" }
      - { component: DocumentViewerComponent, interaction: "documento" }
      - { component: ActivityFeedComponent, interaction: "SSE" }
    entities: []

  - name: ViewerStateService
    summary: Estado de la UI con signals (intents, selección, aprobaciones, actividad).
    behaviour: Mantiene estado y expone signals unidireccionales; deriva view models.
    responsibilities: [Estado de UI]
    depends_on:
      - { component: ViewerDataService, interaction: datos, style: sync }
    dependents:
      - { component: AppShellComponent, interaction: "estado" }
      - { component: IntentListComponent, interaction: "estado" }
      - { component: IntentDetailComponent, interaction: "estado" }
      - { component: PipelineTimelineComponent, interaction: "estado" }
      - { component: StageArtifactsComponent, interaction: "estado" }
      - { component: ApprovalsPanelComponent, interaction: "estado" }
      - { component: ApprovalHistoryComponent, interaction: "estado" }
      - { component: ActivityFeedComponent, interaction: "estado" }
      - { component: ToastComponent, interaction: "notificaciones" }
    entities: []

  - name: IntentListComponent
    summary: Lista buscable de intents con estado real.
    behaviour: Renderiza intents y su estado reconciliado; búsqueda; estados vacío/carga/error/parcial.
    responsibilities: [Vista de intents]
    depends_on:
      - { component: ViewerStateService, interaction: datos de intents, style: sync }
    dependents: []
    entities: []

  - name: IntentDetailComponent
    summary: Progreso por etapa de un intent.
    behaviour: Muestra fases y estado por etapa; resalta la etapa activa real.
    responsibilities: [Detalle de intent]
    depends_on:
      - { component: ViewerStateService, interaction: intent seleccionado, style: sync }
    dependents: []
    entities: []

  - name: PipelineTimelineComponent
    summary: Timeline de etapas con estado real.
    behaviour: Dibuja fases/etapas y estados; etiqueta estados desconocidos.
    responsibilities: [Vista de pipeline]
    depends_on:
      - { component: ViewerStateService, interaction: etapas, style: sync }
    dependents: []
    entities: []

  - name: StageArtifactsComponent
    summary: Artefactos de la etapa activa.
    behaviour: Lista artefactos y abre documentos; estados de vacío/parcial.
    responsibilities: [Vista de artefactos]
    depends_on:
      - { component: ViewerStateService, interaction: artefactos, style: sync }
      - { component: DocumentViewerComponent, interaction: abrir documento, style: sync }
    dependents: []
    entities: []

  - name: ApprovalsPanelComponent
    summary: Aprobaciones pendientes con su documento.
    behaviour: Lista pendientes con etapa y documento; abre el documento; maneja documento no disponible.
    responsibilities: [Vista de aprobaciones]
    depends_on:
      - { component: ViewerStateService, interaction: pendientes, style: sync }
      - { component: DocumentViewerComponent, interaction: abrir documento, style: sync }
    dependents: []
    entities: []

  - name: ApprovalHistoryComponent
    summary: Historial de aprobaciones resueltas.
    behaviour: Lista decisiones (aprobada/rechazada) con fecha; estado vacío.
    responsibilities: [Historial de aprobaciones]
    depends_on:
      - { component: ViewerStateService, interaction: historial, style: sync }
    dependents: []
    entities: []

  - name: ActivityFeedComponent
    summary: Feed de actividad real con actor y hora.
    behaviour: Renderiza eventos del audit; se actualiza por SSE; estados vacío/parcial.
    responsibilities: [Vista de actividad]
    depends_on:
      - { component: ViewerStateService, interaction: eventos, style: sync }
      - { component: ViewerDataService, interaction: suscripción SSE, style: event }
    dependents: []
    entities: []

  - name: DocumentViewerComponent
    summary: Vista de documento con render de Markdown.
    behaviour: Renderiza Markdown/JSON/imagen; estados vacío/error/parcial; accesible por teclado.
    responsibilities: [Vista de documento]
    depends_on:
      - { component: ViewerDataService, interaction: contenido del documento, style: sync }
    dependents:
      - { component: StageArtifactsComponent, interaction: "abrir documento" }
      - { component: ApprovalsPanelComponent, interaction: "abrir documento" }
    entities: []

  - name: ToastComponent
    summary: Aviso breve de eventos notables.
    behaviour: Muestra toasts con nivel (info/success/warning/error); agrupa/limita; Escape para cerrar.
    responsibilities: [Feedback]
    depends_on:
      - { component: ViewerStateService, interaction: notificaciones, style: sync }
    dependents: []
    entities: []
```

## Component Diagram

```mermaid
flowchart LR
  subgraph Frontend
    Shell[AppShellComponent] --> State[ViewerStateService]
    DB[DocumentViewerComponent] --> Data[ViewerDataService]
    Feed[ActivityFeedComponent] --> Data
    State --> Data
    Data -. HTTP/SSE .-> Router
    List[IntentListComponent] --> State
    Detail[IntentDetailComponent] --> State
    Timeline[PipelineTimelineComponent] --> State
    Artifacts[StageArtifactsComponent] --> State
    Artifacts --> DB
    Appr[ApprovalsPanelComponent] --> State
    Appr --> DB
    Hist[ApprovalHistoryComponent] --> State
    Toast[ToastComponent] --> State
  end
  subgraph Backend
    Router[HttpServerRouter] --> Config[Configuration]
    Router --> Fs[FilesystemUtilities]
    Router --> Reader[AidlcDomainReader]
    Router --> Scan[ProjectScanner]
    Router --> Editor[FileEditor]
    Router --> Store[SharedStore]
    Router --> Approvals[ApprovalsCollector]
    Router --> AI[AiProviderGateway]
    Router --> Agent[AgentTerminal]
    Router --> Mcp[McpServer]
    Router --> Watch[FilesystemWatcher]
    Reader --> Config
    Reader --> Fs
    Approvals --> Reader
    Approvals --> Store
    Notifier[ActivityNotifier] --> Reader
    Notifier --> Store
    Watch --> Approvals
    Watch --> Notifier
    Config --> Db[PersistenceStore]
    Scan --> Db
    AI --> Db
  end
```

**Texto de respaldo**: el shell Angular enruta a las vistas; todas leen el estado desde `ViewerStateService`, que carga datos con `ViewerDataService` (HTTP/SSE). El documento se muestra en `DocumentViewerComponent`. En el backend, `HttpServerRouter` compone los dominios; `AidlcDomainReader` reconcilia estado/audit; `ApprovalsCollector` y `ActivityNotifier` publican en `SharedStore`; `FilesystemWatcher` dispara la sincronización.

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| AppShellComponent | Shell y navegación | ViewerStateService | — | — |
| ViewerDataService | Datos/ACL HTTP/SSE | HttpServerRouter | ViewerStateService, DocumentViewerComponent, ActivityFeedComponent | — |
| ViewerStateService | Estado de UI | ViewerDataService | (varias vistas) | — |
| IntentListComponent | Lista de intents | ViewerStateService | — | — |
| IntentDetailComponent | Detalle de intent | ViewerStateService | — | — |
| PipelineTimelineComponent | Timeline | ViewerStateService | — | — |
| StageArtifactsComponent | Artefactos | ViewerStateService, DocumentViewerComponent | — | — |
| ApprovalsPanelComponent | Pendientes | ViewerStateService, DocumentViewerComponent | — | — |
| ApprovalHistoryComponent | Historial | ViewerStateService | — | — |
| ActivityFeedComponent | Actividad | ViewerStateService, ViewerDataService | — | — |
| DocumentViewerComponent | Documento | ViewerDataService | StageArtifacts, ApprovalsPanel | — |
| ToastComponent | Toasts | ViewerStateService | — | — |
| HttpServerRouter | HTTP/SSE | (muchos backend) | ViewerDataService | — |
| Configuration | Configuración | PersistenceStore | (backend) | — |
| FilesystemUtilities | Disco | Configuration | (backend) | — |
| PersistenceStore | KV | — | Configuration, ProjectScanner, AiProviderGateway | — |
| AidlcDomainReader | Lectura AI-DLC | Configuration, FilesystemUtilities | (backend + frontend vía API) | Intent, Stage, ActivityEvent, Document |
| ProjectScanner | Arquitectura | Configuration, FilesystemUtilities, AidlcDomainReader, PersistenceStore | HttpServerRouter | — |
| FileEditor | Edición/raw | Configuration, FilesystemUtilities | HttpServerRouter | — |
| SharedStore | Estado SSE | — | HttpServerRouter, Approvals, Notifier, Watch, Mcp, Agent | — |
| ApprovalsCollector | Aprobaciones | Configuration, FilesystemUtilities, AidlcDomainReader, SharedStore | HttpServerRouter, FilesystemWatcher | Approval |
| ActivityNotifier | Notificaciones | Configuration, FilesystemUtilities, AidlcDomainReader, SharedStore | FilesystemWatcher | — |
| FilesystemWatcher | Observador | Configuration, SharedStore, AidlcDomainReader, Approvals, Notifier | HttpServerRouter, ProjectScanner | — |
| McpServer | MCP | Configuration, FilesystemUtilities, SharedStore, AidlcDomainReader | HttpServerRouter | — |
| AiProviderGateway | IA | Configuration, PersistenceStore, FilesystemUtilities | HttpServerRouter | — |
| AgentTerminal | Terminal PTY | Configuration, SharedStore | HttpServerRouter | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Intent | AidlcDomainReader | id | id, slug, status, activeStage | — |
| Stage | AidlcDomainReader | id | intentId, phase, name, status, artifacts | Intent |
| ActivityEvent | AidlcDomainReader | id | timestamp, event, stage, actor | Intent |
| Document | AidlcDomainReader | path | path, content, kind | Stage |
| Approval | ApprovalsCollector | id | intentId, stage, title, documentPath, decision, date | Intent (AidlcDomainReader) |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| PersistenceStore | node:sqlite | other | Almacén SQLite opcional |
| AgentTerminal | node-pty | other | PTY opcional |
| AiProviderGateway | Proveedores IA | third-party-api | OpenAI, Gemini, Anthropic, etc. |
| HttpServerRouter | node:http | other | Servidor HTTP nativo |

## Rationale

| Component | Why a separate building block |
|---|---|
| HttpServerRouter | Superficie pública única; aísla enrutado y validación |
| Configuration | Configuración transversal con estado mutable |
| FilesystemUtilities | Acceso a disco seguro y tolerante, reutilizado |
| PersistenceStore | Persistencia swappable (SQLite/JSON) |
| AidlcDomainReader | Dueño del modelo de lectura y reconciliación |
| ProjectScanner | Escaneo de proyecto, distinto ciclo que el lector |
| FileEditor | Reglas de edición/raw, distinta seguridad |
| SharedStore | Estado compartido y hub SSE independiente del transporte |
| ApprovalsCollector | Recolección de aprobaciones del motor |
| ActivityNotifier | Notificaciones desde audit |
| FilesystemWatcher | Observación de disco y debounce |
| McpServer | Integración MCP aislada |
| AiProviderGateway | Integración de proveedores IA |
| AgentTerminal | PTY opcional, degradable |
| ViewerDataService | Frontera ACL entre API y UI |
| ViewerStateService | Estado de UI centralizado |
| Vistas (List, Detail, Timeline, Artifacts, Approvals, History, Activity, Document, Toast) | Una vista = una responsabilidad presentacional |
