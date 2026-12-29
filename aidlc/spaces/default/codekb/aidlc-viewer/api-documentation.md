# API Documentation

## Contratos revalidados — retorno-terminal

| Método y ruta | Entrada y autorización | Respuesta / comportamiento | Evidencia |
|---|---|---|---|
| GET `/api/overview?edited=1` | `space` opcional; archivos Git solo GET mismo origen | JSON con proyecto, documentRoot, editContext, editedFiles, gitEditedFiles, intents, token solo mismo origen; espera consulta Git antes de listar intents | `workspace-routes.ts:72-99` |
| GET `/api/ls?path=...` | `space` opcional; confinamiento a space si explícito | `{ items: [{name,dir}] }`; 400 espacio/ruta incompatible; 404 ruta inválida | `workspace-routes.ts:130-149` |
| GET `/api/intent?name=...` | `space` opcional | detalle o 404 | `workspace-routes.ts:101-111` |
| GET `/api/events` | mismo origen; `space` opcional resuelto por backend | stream SSE abierto, snapshot inicial, retry 3000 y heartbeat 25 s; close elimina suscriptor | `approval-routes.ts:39-72`; `store.ts:274-302` |
| GET `/api/pre-construction/events?intent=...` | mismo origen + x-viewer-token, intent válido; `space` opcional | SSE persistente por fetch con estado reminders/artifacts, IDs y heartbeat; 400/403/404 y RFC 9457 | `pre-construction-routes.ts:179-192,273-342` |
| GET `/api/pre-construction/reminders`, `/artifacts` | mismo origen + token; intent obligatorio | JSON estado o artefactos; errores RFC 9457 | mismo archivo `344-383,506-527` |
| GET `/api/agent` | mismo origen | `{ info, buffer, files }`; no crea ni reinicia PTY | `terminal-routes.ts:26-34` |
| POST `/api/agent/start`, `/input`, `/resize`, `/stop` | trustedLocal o mismo origen + token; cuerpos y límites históricos abajo | inicio/entrada/resize/parada explícitos; info y ok según operación | `terminal-routes.ts:36-65` |
| GET `/api/workspaces` | mismo origen | `{project,root,space,active,workspaces}` | `workspace-routes.ts:210-236` |
| POST `/api/workspaces/activate` | mismo origen + token; `{path}` | aplica proyecto y devuelve selección/lista; reinicia ediciones | `workspace-routes.ts:238-267` |

El cliente SSE general abre **una conexión por suscriptor** (`viewer-data.service.ts:116-148`), incluso cuando Activity/Approvals delegan en ese servicio. No hay WebSocket en el trayecto inspeccionado. Terminal escucha `agent/edited`, refresca overview al abrir SSE, y recupera árbol por `/api/ls`; xterm recibe `agent/data|state` por su propia suscripción. Inventario de conexiones en `component-inventory.md`.

No se cambiaron contratos ni permisos. `POST /api/agent/file`, Windows Terminal y otras superficies fuera del foco conservan documentación histórica, no revisión nueva de su implementación.

## Documentación histórica preservada

Contenido del 2026-12-17: fuera del foco no se revalida. El soporte actual de `space` en rutas leídas y las nuevas superficies anteriores prevalecen sobre las omisiones históricas.

## Contract Conventions

- **Base URL**: servidor local `http://127.0.0.1:5600` (o `localhost:5600`), puerto configurable con `PORT`. Solo se aceptan cabeceras `Host` `localhost:<port>` o `127.0.0.1:<port>`.
- **Formato**: JSON UTF-8 (`application/json; charset=utf-8`) para la API; SSE (`text/event-stream; charset=utf-8`) en `/api/events` y `/api/ai/analyze`; respuestas binarias con su MIME en `/raw/*` y `/api/agent/file` (preview).
- **Errores RFC 9457**: `application/problem+json; charset=utf-8` con `{ type, title, status, detail?, instance? }`. El catálogo `PROBLEMS` de `server/lib/http.ts` define `/problems/origin-not-allowed`, `/problems/invalid-request`, `/problems/internal-error`. El helper `send()` normaliza el cuerpo legado `{ error }` a un problema RFC 9457 (tipo `about:blank` y título según estado). `sendFailure()` registra el detalle interno en consola y responde el problema genérico 500 sin filtrar el mensaje.
- **Autorización y origen**:
  - `sameOrigin(req)`: exige host permitido y, si existe cabecera `Origin`, que coincida con `http://<host>`. Aplicable a lecturas sensibles.
  - `trustedLocal(req)`: `sameOrigin(req)` y ausencia de cabecera `Origin` (procesos locales, no navegadores).
  - Escrituras: `trustedLocal(req)` o `sameOrigin(req)` + cabecera `x-viewer-token` igual al token aleatorio por proceso (`config.token`), obtenido de `GET /api/overview` (solo se devuelve a peticiones del mismo origen).
  - MCP: host local; si `AIDLC_MCP_TOKEN` está definido, `Authorization: Bearer <token>` o `x-mcp-token`.
  - Notificaciones de edición de terminal: cabecera `x-edit-session` con el token de sesión PTY (`edits.accepts`).
- **Límites de cuerpo**: `readBody(req, limit)` corta con error; los límites por ruta se indican abajo.

## Static and UI Routes (`server/routes/routes.ts`)

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/` o `/index.html` | — | 302 a `/app/intents` |
| GET | `/app` o `/app/*` | — | Sirve el build Angular desde `dist/app/browser` con fallback SPA a `index.html`; 503 si no está compilado (`npm run build:app`) |
| GET | `/intents` o `/intents/*` | `sameOrigin` (403 si no) | 302 a `/app` + ruta |
| GET | `/legacy` | — | Sirve `public/index.html` (UI heredada) |
| GET | `/view` o `/viewer.html` | — | Sirve `public/viewer.html` (visor heredado) |
| GET | `/<archivo>.(css\|js\|mjs\|map\|svg\|png\|ico\|webp\|woff2?\|json)` | — | Sirve archivos de `public/` (confina a `config.publicDir`) |
| GET | `/vendor/mermaid.js` | — | Lee `node_modules/mermaid/dist/mermaid.min.js`; 404 si falta |
| GET | `/vendor/xterm/xterm.js`, `xterm.css`, `addon-fit.js` | — | Assets de `@xterm/xterm` y `@xterm/addon-fit`; 404 si faltan |
| GET | `/vendor/fontawesome/*` | — | Sirve archivos de `@fortawesome/fontawesome-free` (confina ruta) |
| GET | `/raw/*` | `hostAllowed` | Sirve imágenes/HTML/etc. desde la raíz AI-DLC con tipos permitidos (`config.rawTypes`), límite `maxRaw` (15 MB) y cabeceras `X-Content-Type-Options: nosniff` + `Content-Security-Policy: sandbox; default-src 'none'; ...` |

## Workspace and Files (`server/routes/workspace-routes.ts`, `terminal-file-routes.ts`)

| Método | Ruta | Auth | Request | Respuesta / Notas |
|---|---|---|---|---|
| GET | `/api/overview` | `sameOrigin` parcial | Query opcional `edited=1` (solo mismo origen) | 200 `{ root, project, documentRoot, editedFiles, gitEditedFiles?, editContext, editConfigInvalid, space, exists, intents, token }`; `token` solo si `sameOrigin`; `editedFiles` solo si `sameOrigin`; `gitEditedFiles` si `edited=1`, `sameOrigin` y `GET` |
| GET | `/api/intent?name=` | — | `name`: dirName del intent | 200 detalle reconciliado de `aidlc.intentDetail`; 404 `{ error: 'intent no encontrado' }` |
| GET | `/api/stage?intent=&phase=&stage=` | — | — | 200 `{ files: StageFile[] }`; 404 `{ error: 'etapa no encontrada' }` |
| GET | `/api/ls?path=` | — | Ruta relativa a la raíz AI-DLC | 200 `{ items: [{ name, dir }] }` (no ocultos, ordena dirs primero); 404 `{ error: 'ruta inválida' }` |
| GET | `/api/file?path=` | — | Ruta relativa a la raíz AI-DLC; extensión en `config.textExt`; tamaño ≤ `maxFile` (512 KB) | 200 `{ content, mtimeMs, editable }`; 400 RFC 9457 (`invalidRequest`) si ruta/extensión/tamaño no válido |
| PUT | `/api/file?path=` | `sameOrigin` + `x-viewer-token` | JSON `{ content: string, baseMtime: number }` (límite `maxFile + 4096`) | 200 `{ ok: true, mtimeMs }`; 400 JSON/contenido inválido; 403 no editable/no autorizado; 404 no existe; 409 conflicto de versión. Crea copia en `backups/` y escribe atómicamente |
| GET | `/api/project` | — | — | 200 `{ root, packages, modules, migrations, images, nvmrc, docs, layers }` |
| GET | `/api/fs?path=` | `sameOrigin` | Ruta absoluta o `~` | 200 `{ path, parent, roots, dirs, hasAidlc, isAidlc, project }`; 403 `{ error }`; 404/500 `{ error }` |
| POST | `/api/root` | `sameOrigin` + `x-viewer-token` | JSON `{ path }` (límite 64 KB) | 200 `{ ok: true, project, root, space }`; 400 JSON/ruta inválida (requiere `aidlc/` o `spaces/`); 403 |
| POST | `/api/agent/file` | `sameOrigin` + `x-viewer-token` | JSON `{ action: 'preview'\|'read'\|'write', project, path, content?, version?, copy? }` (límite `maxFile * 6 + 16 KB`) | `preview`: bytes con `Content-Type` MIME y CSP `sandbox`; `read`: `{ path, content, version }`; `write`: `{ path, content, version }`; errores con `status` y `{ error }` o `sendFailure` 500; exige `body.project === config.projectRoot` |
| POST | `/api/agent/edited` | `x-edit-session` | JSON `{ path }` (límite 16 KB) | 200 `{ ok: true }`; registra edición y publica SSE `agent/edited`; 400/403 |

## Approvals, Activity and Events (`server/routes/approval-routes.ts`)

| Método | Ruta | Auth | Request | Respuesta / Notas |
|---|---|---|---|---|
| GET | `/api/events` | `sameOrigin` | — | SSE `text/event-stream`; evento inicial `snapshot` con `{ approvals: pending, notifications: últimos 15 }`; retry 3000; heartbeat `: ping` cada 25 s |
| GET | `/api/notifications` | `sameOrigin` | — | 200 `{ notifications }` (últimas 50) |
| GET | `/api/activity` | `sameOrigin` (403 RFC 9457) | — | 200 lista plana de `ActivityEventView` del audit del intent activo (`{ id, timestamp, event, stage, actor }[]`); 500 RFC 9457 `internal` |
| GET | `/api/approvals?status=` | `sameOrigin` (403 RFC 9457) | `status` opcional (`pending`, `approved`, `rejected`) | Sincroniza (`approvals.sync()`) y devuelve `{ approvals }` del store; 500 RFC 9457 |
| GET | `/api/aidlc-approvals` | `sameOrigin` | — | 200 `{ approvals }` pendientes calculadas al vuelo por ámbito workspace |
| GET | `/api/approvals/history?limit=&offset=` | `sameOrigin` (403 RFC 9457) | `limit` por defecto 100, máximo 200; `offset` por defecto 0 | 200 `{ approvals: Decision[], total }`; 500 RFC 9457 |
| POST | `/api/notify` | `trustedLocal` o `sameOrigin` + token | JSON `{ message, level?, intent?, source? }` (32 KB) | 200 `{ ok: true, notification }`; 400 mensaje requerido / JSON inválido |
| POST | `/api/approvals` | `trustedLocal` o `sameOrigin` + token | JSON `{ title, detail?, intent?, stage?, options?, id? }` (32 KB) | 200 `{ ok: true, approval }`; 400 título requerido |
| POST | `/api/approvals/:id` | `trustedLocal` o `sameOrigin` + token | JSON `{ decision: 'approved'\|'rejected', comment?, by? }` (16 KB) | 200 `{ ok: true, approval }`; 404 aprobación no encontrada; 400 decisión inválida |

Eventos SSE emitidos por `store.ts` / servicios:

| `type` | Origen | Carga |
|---|---|---|
| `snapshot` | `store.subscribe` | `{ approvals, notifications }` |
| `notify` | `store.addNotification` | `{ notification: { id, message, level, intent, source, time } }` |
| `approval` | `store.requestApproval` | `{ approval }` |
| `decision` | `store.resolveApproval` | `{ approval }` |
| `sync` | `store.syncExternal` | `{ source, approvals }` |
| `change` | `watcher.ts` | `{ time }` (invalidación genérica de datos en disco) |
| `agent` | `agent.ts`, `edit-observer.ts` | `{ event: 'data', data }`, `{ event: 'state', info }`, `{ event: 'files', files }`, `{ event: 'edited', project, context, files }` |

## Artifact History (`server/routes/artifact-history-routes.ts`)

| Método | Ruta | Auth | Request | Respuesta / Notas |
|---|---|---|---|---|
| GET | `/api/artifact/history?path=` | `sameOrigin` (403 RFC 9457) | `path` con prefijo público `aidlc/...` y extensión `.md`; debe existir y resolver dentro de `aidlc/` real | 200 `{ meta, branch, versions: [{ id, revision, commit, branch, message, timestamp }] }`; 400/404 `ArtifactProblem` RFC 9457; 500 `internal` |
| GET | `/api/artifact/content?path=&revision=` | `sameOrigin` (403 RFC 9457) | `revision` SHA-1/SHA-256 hex de 40/64 caracteres; debe pertenecer al historial y no superar `maxFile` | 200 `{ revision, content }`; 400 revisión inválida o tamaño excesivo; 404 artefacto/revisión no disponibles |

## Terminal PTY and Windows Terminal (`server/routes/terminal-routes.ts`, `windows-terminal-routes.ts`)

| Método | Ruta | Auth | Request | Respuesta / Notas |
|---|---|---|---|---|
| GET | `/api/agent` | `sameOrigin` | — | 200 `{ info, buffer, files }` |
| GET | `/api/agent/files` | `sameOrigin` | — | 200 `{ files }` (archivos detectados en la salida del PTY) |
| POST | `/api/agent/start` | `trustedLocal` o `sameOrigin` + token | JSON `{ cwd?, cols?, rows?, command? }` (64 KB) | 200 `{ ok: true, info }`; 501 si node-pty no disponible; 500/status del error |
| POST | `/api/agent/input` | `trustedLocal` o `sameOrigin` + token | JSON `{ data }` (256 KB) | 200 `{ ok: true }`; 409 si no hay sesión activa |
| POST | `/api/agent/resize` | `trustedLocal` o `sameOrigin` + token | JSON `{ cols, rows }` (4 KB) | 200 `{ info }` |
| POST | `/api/agent/stop` | `trustedLocal` o `sameOrigin` + token | Sin cuerpo | 200 `{ ok: true, info }`; 500 si falla el cierre |
| POST | `/api/windows-terminal` | peer loopback + `Origin` + `sameOrigin` + `x-viewer-token` | JSON exacto `{ mode: 'window'\|'tab' }` (1 KB, sin query string) | 204 sin cuerpo si se acepta; errores RFC 9457 400/403/404/409/500 con `type: /problems/windows-terminal-<kind>` e `instance: /api/windows-terminal` |

## AI Assistant (`server/routes/ai-routes.ts`, `services/ai.ts`, `ai-providers.ts`)

| Método | Ruta | Auth | Request | Respuesta / Notas |
|---|---|---|---|---|
| GET | `/api/ai/config` | `sameOrigin` | — | 200 `{ config: { projectContext?, provider, model, baseUrl, hasKey, providers[] } }` (nunca devuelve la clave) |
| GET | `/api/ai/models` | `sameOrigin` | — | 200 `{ provider, models: [{ id, label, description }] }`; 400/500 `{ error }` |
| POST | `/api/ai/config` | `trustedLocal` o `sameOrigin` + token | JSON `{ provider, model, baseUrl, apiKey?, clearKey? }` (64 KB) | 200 `{ ok: true, config }`; 400 proveedor inválido / JSON inválido |
| POST | `/api/ai/project-context` | `trustedLocal` o `sameOrigin` + token | JSON `{ projectId, enabled: boolean }` (64 KB) | 200 `{ projectContext }`; 409 proyecto cambió; 400 preferencia inválida |
| POST | `/api/ai/analyze` | `trustedLocal` o `sameOrigin` + token | JSON `{ prompt, provider?, model?, baseUrl?, apiKey?, history?, paths?, system?, projectId?, useProjectContext? }` (1 MB) | SSE `text/event-stream` (abre al primer evento; timeout total 180 s; aborta si el cliente cierra). Eventos: `start {provider, model, files, sources?, noProjectSources?}`, `delta {text}`, `retry {attempt, waitMs, text, status?}`, `usage {usage}`, `notice {text}`, `done`, `aborted`, `error {error}`. Errores previos al stream: JSON `{ error }` con status |

Proveedores y valores por defecto (`PROVIDERS` en `server/services/ai-providers.ts`): `openai` (`https://api.openai.com/v1`, `gpt-4o-mini`), `gemini` (`https://generativelanguage.googleapis.com/v1beta`, `gemini-flash-latest`), `anthropic` (`https://api.anthropic.com/v1`, `claude-3-5-sonnet-latest`), `deepseek` (`https://api.deepseek.com/v1`, `deepseek-chat`), `minimax` (`https://api.minimax.io/v1`, `MiniMax-M4`), `groq` (`https://api.groq.com/openai/v1`, `llama-3.3-70b-versatile`), `openrouter` (`https://openrouter.ai/api/v1`, `openai/gpt-4o-mini`), `ollama` (`http://127.0.0.1:11434/v1`, `llama3.1`, sin clave), `custom` (compatible OpenAI, sin clave). Reintentos: 4 intentos, estados transitorios 429/500/502/503/504, backoff exponencial y respeto de `Retry-After` (máx. 15 s).

## MCP Server (`server/adapters/mcp.ts`)

Endpoint Streamable HTTP: `/mcp` (JSON-RPC 2.0). Sesiones gestionadas con `mcp-session-id` y `StreamableHTTPServerTransport`; error de sesión desconocida `-32000` (404), JSON inválido `-32700` (400). Autenticación: host local y, si `AIDLC_MCP_TOKEN` está definido, Bearer o `x-mcp-token`; 401/403 si falla.

| Herramienta | Entrada | Comportamiento |
|---|---|---|
| `notify` | `{ message, level?('info'\|'warning'\|'error'), intent? }` | Crea notificación en el store (SSE `notify`) |
| `request_approval` | `{ title, detail?, intent?, stage?, waitSeconds? }` | Crea aprobación; si `waitSeconds > 0` espera la decisión hasta 3600 s |
| `list_pending` | `{}` | Lista aprobaciones en estado `pending` |
| `list_approvals` | `{ status?('pending'\|'approved'\|'rejected') }` | Lista aprobaciones del store |
| `resolve_approval` | `{ id, decision('approved'\|'rejected'), comment? }` | Resuelve aprobación como `agent`; error si no existe |
| `wait_for_decision` | `{ id, waitSeconds? }` | Espera decisión (por defecto 120 s, máx. 3600 s) |
| `list_intents` | `{}` | Lista intents del space activo |
| `get_intent` | `{ name }` | Detalle de un intent |
| `read_file` | `{ path }` | Lee archivo de texto relativo a la raíz AI-DLC con `resolveSafe`; error si no es válido |

## Internal Module Contracts (backend)

- `server/services/aidlc.ts`: exporta `spaceDir`, `parseState`, `progressOf`, `intentDirs`, `safeIntent`, `activeIntentName`, `listIntents`, `parseUnitTable`, `modulesOf`, `parseAudit`, `stageFiles`, `intentDetail`, `fileRank`.
- `server/services/store.ts`: `createStore({ load, save })` devuelve `addNotification`, `requestApproval`, `listApprovals`, `getApproval`, `resolveApproval`, `waitForDecision`, `subscribe`, `recentNotifications`, `publish`, `syncExternal`; instancia por defecto persistida en `db.getJSON('approvals.local')`.
- `server/services/approvals.ts`: `sync`, `listPending(scope?)`, `planDir`, `listIntentNames`, `WORKSPACE_SCOPE`, `inScope`, `filterByScope`.
- `server/services/approval-history.ts`: `toApprovalDecisions`, `aggregateApprovalDecisions`, `mergeDecisions`, `paginateApprovalDecisions`, `listApprovalHistory`, `historyWorkspace`, `DEFAULT_HISTORY_LIMIT`.
- `server/services/activity.ts`: `sync`, `toActivityEvent`, `toActivityEvents`, `listActivity`.
- `server/services/files.ts`: `isEditable`, `saveFile`, `serveRaw`.
- `server/services/file-service.ts`: `createFileService(fs, isEditable, maxBytes)` → `{ editablePath, save }`.
- `server/services/ai.ts`: `createAiService(deps)` → `{ PROVIDERS, publicConfig, saveConfig, setProjectContext, analyzeStream, listModels, ... }`.
- `server/services/terminal-files.ts`: `terminalFiles(project, limit)` → `{ read, write, preview, modified }`.
- `server/services/project.ts`: `createProjectService(deps)` → `{ getProjectInfo, listRoots, browseData, applyProjectRoot }`.
- `server/services/agent.ts`: `createTerminalService(pty, publish, config, statFile)` → `{ info, start, write, resize, stop, getBuffer, getFiles, shutdown }`.
- `server/services/artifact-history.ts`: `ArtifactProblem`, `canonicalArtifact`, `runGit`, `ArtifactHistoryHandler` (`history`, `content`).
- `server/adapters/ports.ts`: `HttpPort`, `SettingsPort`, `ProviderTransport`, `TerminalSession`, `PtyPort`.

## Frontend API Consumption (ACL)

- `ViewerDataService`: `GET /api/overview`, `GET /api/intent`, `GET /api/stage`, `GET /api/file`, `PUT /api/file` (obtiene token de `/api/overview` y lo envía en `x-viewer-token`), `EventSource('/api/events')`.
- `ApprovalsDataService`: `GET /api/approvals`, `GET /api/approvals/history`, reutiliza SSE de `ViewerDataService`.
- `ActivityDataService`: `GET /api/activity` con fallback a `GET /api/notifications` ante 404/503/0.
- `VersionHistoryClient`: `GET /api/artifact/history`, `GET /api/artifact/content`.
- `TerminalViewComponent`: `GET /api/overview?edited=1`, `POST /api/agent/file`, `POST /api/windows-terminal`, `EventSource('/api/events')`.
- `AiViewComponent`: `GET /api/ai/config`, `GET /api/overview`, `GET /api/ls`, `POST /api/ai/config`, `POST /api/ai/project-context`, `POST /api/ai/analyze` (fetch streaming).
- `ProjectPickerComponent`: `GET /api/project`, `GET /api/overview`, `GET /api/fs`, `POST /api/root`.
