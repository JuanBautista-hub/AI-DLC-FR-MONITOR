# Code Structure — aidlc-viewer

## 1. Organización del repositorio

```
aidlc-viewer/
├── server.ts                     # entrada del servidor: require('./server/app').start()
├── server/                       # backend Express + TypeScript (CommonJS al compilar)
│   ├── app.ts                    # createServer/start, middleware de error, watcher, shutdown
│   ├── activity.d.ts             # declaraciones de tipos de activity
│   ├── approvals.d.ts            # declaraciones de tipos de approvals
│   ├── approval-history.d.ts     # declaraciones de tipos de approval-history
│   ├── adapters/                 # puertos y adaptadores de infraestructura
│   │   ├── ports.ts              # HttpPort, SettingsPort, ProviderTransport, PtyPort, TerminalSession
│   │   ├── mcp.ts                # servidor MCP Streamable HTTP y sus 9 herramientas
│   │   └── pty-adapter.ts        # node-pty: abre/cierra shell (cmd.exe o $SHELL)
│   ├── infra/
│   │   ├── config.ts             # configuración central y estado mutable de raíces
│   │   └── db.ts                 # almacén clave/valor node:sqlite con respaldo JSON
│   ├── lib/
│   │   ├── http.ts               # send, problem (RFC 9457), readBody, sameOrigin, trustedLocal
│   │   └── fs-utils.ts           # lectura tolerante, resolveSafe, expandPath, listDir
│   ├── routes/
│   │   ├── routes.ts             # dispatcher central, estáticos, vendor, SPA Angular, /intents
│   │   ├── route-adapters.ts     # cableado de dependencias de los handlers
│   │   ├── workspace-routes.ts   # /api/overview, intent, stage, ls, file, project, fs, root, /raw
│   │   ├── approval-routes.ts    # /api/events, notifications, activity, approvals, history, notify
│   │   ├── ai-routes.ts          # /api/ai/config, models, analyze (SSE)
│   │   └── terminal-routes.ts    # /api/agent, start, input, resize, stop
│   ├── services/                 # dominio y orquestación
│   │   ├── aidlc.ts              # parseo de estado/audit/intents/unidades y archivos de etapa
│   │   ├── store.ts              # aprobaciones/notificaciones, persistencia y SSE
│   │   ├── approvals.ts          # pendientes del motor (ledgers + estados)
│   │   ├── approval-history.ts   # historial durable de decisiones desde el audit
│   │   ├── activity.ts           # feed de actividad y toasts notables
│   │   ├── watcher.ts            # fs.watch con debounce y publicación SSE
│   │   ├── project.ts            # info de proyecto, explorador de carpetas y cambio de raíz
│   │   ├── files.ts              # isEditable, saveFile con copia, serveRaw
│   │   ├── file-service.ts       # autorización y guardado con conflicto de mtime
│   │   ├── ai.ts                 # orquesta config, contexto y proveedores
│   │   ├── ai-providers.ts       # catálogo, streaming y reintentos por proveedor
│   │   ├── ai-context.ts         # historial, selección de documentos y prompt
│   │   └── agent.ts              # terminal PTY, buffer, detección de archivos
│   └── tests/                    # pruebas node:test (.test.js) y coverage-redirect.cjs
├── src/                          # frontend Angular 20
│   ├── main.ts                   # bootstrapApplication(AppShellComponent, appConfig)
│   ├── index.html                # <app-shell>
│   ├── styles.css                # imports CDK, xterm, Font Awesome, tailwind compilado
│   └── app/
│       ├── app.config.ts         # zone change detection, router, HttpClient
│       ├── app.routes.ts         # rutas lazy: intents, pipeline, document, activity, approvals, project, terminal
│       ├── app-shell/            # shell raíz + asistente IA flotante (app-shell-assistant.css)
│       ├── intents/              # models, services (data/state), intents-view, intent-list, intent-detail
│       ├── pipeline/             # models (view/timing), pipeline-view, pipeline-timeline, stage-artifacts
│       ├── document/             # models (render seguro) y document-viewer
│       ├── activity/             # models, activity-data.service, activity-view, activity-feed
│       ├── approvals/            # models, data/state services, approvals-view/panel/history
│       ├── ai/                   # ai-view (config proveedor + documentos + chat SSE)
│       ├── terminal/             # terminal-view (xterm + SSE + API)
│       ├── project/              # project-picker (explorador de carpetas)
│       └── shared/toast/         # modelos, servicio CDK overlay y componente de toasts
├── features/                     # BDD Cucumber/Gherkin en español
│   ├── intents.feature, pipeline.feature, approvals.feature, activity.feature,
│   │   migration.feature, workspace-tools.feature, intents-entry.feature
│   └── steps/                    # step definitions TypeScript
├── web/tailwind.css              # fuente Tailwind 4 (tokens + componentes)
├── public/                       # UI legada + CSS compilado
│   ├── index.html                # UI principal legada (vanilla JS, ~900+ líneas)
│   ├── viewer.html               # visor de documento legado
│   └── tailwind.css              # salida compilada de Tailwind (build)
├── .github/workflows/ci.yml      # calidad: BDD, unitarias, cobertura, builds
├── angular.json, tsconfig*.json, eslint.config.js, .prettierrc.json, cucumber.js
└── package.json
```

## 2. Clasificación de archivos por rol

| Rol | Ubicación | Ejemplos |
|---|---|---|
| **Controller/Handler** | `server/routes/*.ts`, `server/adapters/mcp.ts` | `workspace-routes.ts`, `approval-routes.ts`, `ai-routes.ts`, `terminal-routes.ts` |
| **Service/UseCase** | `server/services/*.ts` | `aidlc.ts`, `store.ts`, `approvals.ts`, `approval-history.ts`, `activity.ts`, `project.ts`, `files.ts`, `agent.ts`, `ai.ts` |
| **Repository/DAO** | `server/infra/db.ts` | almacén clave/valor SQLite/JSON |
| **Adapter/Port** | `server/adapters/*.ts` | `ports.ts`, `mcp.ts`, `pty-adapter.ts` |
| **Infrastructure/Config** | `server/infra/config.ts` | raíces, token, límites, tipos permitidos |
| **Utility/Helper** | `server/lib/*.ts` | `http.ts`, `fs-utils.ts` |
| **Middleware** | `server/app.ts` | middleware de error global (Express) |
| **Model/View model** | `src/app/*/models/*.ts` | `intent-view.models.ts`, `pipeline-*.models.ts`, `document-view.models.ts`, `approval-view.models.ts`, `activity-view.models.ts`, `toast.models.ts` |
| **Data service (ACL)** | `src/app/*/services/*data*.ts` | `viewer-data.service.ts`, `approvals-data.service.ts`, `activity-data.service.ts` |
| **State** | `src/app/intents/services/viewer-state.service.ts`, `src/app/approvals/services/approvals-state.service.ts` | signals + suscripciones |
| **Component (container)** | `src/app/**/*view*.component.ts`, `app-shell.component.ts` | orquestan servicios y estado |
| **Component (presentational)** | `src/app/pipeline/pipeline-timeline`, `stage-artifacts`, `activity-feed`, `approvals-panel`, `approval-history`, `intent-list`, `toast.component.ts` | reciben `input`, emiten `output` |
| **Test** | `server/tests/*.test.js`, `src/app/**/*.spec.ts`, `features/**` | node:test, Karma/Jasmine, Cucumber |
| **Static/Asset** | `public/index.html`, `public/viewer.html`, `web/tailwind.css`, `src/styles.css`, `*.component.css` | UI legada y estilos |

## 3. Patrones de código

### Servidor

- **Módulos con doble exportación**: cada archivo de `server/` combina ESM (`import`/`export`) y CommonJS (`require`/`module.exports`) para ser consumido tanto por TypeScript como por los tests `.js` y el runtime compilado. Ejemplo: `server/services/aidlc.ts` termina con `export { … }` y `module.exports = { … }`.
- **Inyección de dependencias por fábrica**: `createAiHandler(config, http, ai)`, `createApprovalHandler({…})`, `createTerminalHandler({…})`, `createWorkspaceHandler({…})`, `createMcpAdapter({…})`, `createStore(persistence)`, `createProjectService({…})`, `createFileService(…})`, `createTerminalService(…})`, `createProviderGateway({…})`, `createContext({…})`. Permite probar con dobles.
- **Puertos explícitos**: `server/adapters/ports.ts` define las interfaces que los handlers y servicios aceptan.
- **Fachada de composición**: `server/routes/route-adapters.ts` construye las instancias reales una sola vez y las exporta.
- **Capa de seguridad uniforme**: `sameOrigin`, `hostAllowed`, `trustedLocal` y token `x-viewer-token`; `resolveSafe` confina rutas a la raíz AI-DLC y rechaza segmentos ocultos y enlaces simbólicos.
- **Parseo tolerante**: `readText`/`readBuffer` devuelven `null` ante error; los parsers de estado/audit ignoran líneas no reconocidas; los eventos ilegibles se omiten.
- **Persistencia clave/valor**: `db.getJSON`/`setJSON` con claves `project.state`, `ai.config`, `approvals.local`.

### Cliente Angular

- **Componentes standalone** con `imports` explícitas; rutas con `loadComponent` (lazy).
- **Signals**: estado local con `signal`/`computed`/`effect`; `asReadonly()` expone estado; los servicios de estado desuscriben en `ngOnDestroy`.
- **ACL (anti-corruption layer)**: modelos puros con funciones adaptadoras (`adaptIntentList`, `adaptIntentDetail`, `adaptStageFiles`, `adaptDocument`, `adaptApproval*`, `adaptActivity`, `groupStagesByPhase`, `calculatePipelineMetrics`). Se testean con BDD sin Angular.
- **Servicio de datos**: `ViewerDataService` encapsula `HttpClient` y `EventSource`, normaliza errores a `ViewerProblem` (RFC 9457) y lanza `ViewerProblemError`.
- **Presentacional vs contenedor**: `*Timeline`, `StageArtifacts`, `ActivityFeed`, `ApprovalsPanel`, `ApprovalHistory`, `IntentList` reciben `input()` y emiten `output()`; las vistas contenedoras orquestan.
- **Estados de vista homogéneos**: `idle | loading | success | empty | error | partial` (la documentación habla de «cinco estados»: carga, vacío, éxito, error y parcial; `idle` es interno).
- **Edición con borrador**: `ViewerDataService` mantiene borradores en memoria por ruta; `DocumentViewerComponent` gestiona guardado, conflicto 409 y re-base.
- **Estilos**: Tailwind 4 con tokens en `web/tailwind.css`; clases utilitarias en plantillas inline y CSS de componente para casos específicos (`ai-view`, `terminal-view`, `app-shell`).

## 4. Grafo de dependencias (resumen)

- `server.ts` → `server/app.ts` → `routes/routes.ts` → `routes/route-adapters.ts` → handlers → servicios → `infra/*` y `lib/*`.
- `services/store.ts` → `infra/db.ts`.
- `services/watcher.ts` → `store`, `aidlc`, `approvals`, `activity`.
- `services/approvals.ts` → `store`, `aidlc`.
- `services/approval-history.ts` → `aidlc`, `approvals` (para `listIntentNames`).
- `services/activity.ts` → `store`, `aidlc`.
- `services/project.ts` → `watcher`, `aidlc`, `infra/db`.
- `services/files.ts` → `file-service`, `lib/*`.
- `services/ai.ts` → `ai-providers`, `ai-context`, `infra/db`.
- `services/agent.ts` → `pty-adapter`, `store`, `infra/config`.

Cliente:

- `app-shell` → `ai-view`, `approvals-state.service`.
- `intents-view` → `intent-list`, `pipeline-view`, `viewer-state.service`.
- `pipeline-view` → `pipeline-timeline`, `stage-artifacts`, `document-viewer`, `viewer-data.service`, `viewer-state.service`.
- `approvals-view` → `approvals-panel`, `approval-history`, `document-viewer`, `approvals-state.service`.
- `activity-view` → `activity-feed`, `activity-data.service`, `toast.service`.
- `viewer-state.service` → `viewer-data.service`, `toast.service`, `activity-view.models` (para mapear toasts de SSE).
- `approvals-data.service` y `activity-data.service` → `viewer-data.service` (reutilizan SSE).

No se detectaron ciclos de importación entre módulos de primer nivel. El acoplamiento más discutible es que el estado de **intents** importa modelos de **activity** para convertir eventos SSE en toasts.

## 5. Deuda estructural y señales

- **Doble render Markdown**: `src/app/document/models/document-view.models.ts` (Angular, sin mermaid) y `public/index.html`/`public/viewer.html` (legado, con mermaid).
- **Componente sin uso**: `src/app/intents/intent-detail/intent-detail.component.ts` (comentario: «se conserva sin uso»).
- **`project.ts` genérico para otro proyecto**: busca `frontend/`, `src/migrations`, `.nvmrc`, `docker-compose.yml`; en este repo devuelve información parcial.
- **Mezcla de paradigmas de módulo** y `strict: false` en `tsconfig.server.json`.
- **Rutas de error mixtas** (RFC 9457 vs `{ error }`).
- **`public/index.html` extenso** (vanilla JS con estado global y funciones de render), difícil de mantener frente a la app Angular.
