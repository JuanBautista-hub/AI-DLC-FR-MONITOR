# API Documentation

## Contratos revalidados — herramientas-terminal-vi (2026-12-30)

| Método y ruta | Entrada y autorización | Respuesta / comportamiento | Evidencia |
|---|---|---|---|
| GET `/api/agent` | `sameOrigin(req)` | 200 `{ info, buffer, files }`; no crea ni reinicia PTY | `terminal-routes.ts:26-34` |
| GET `/api/agent/files` | `sameOrigin(req)` | 200 `{ files }` con los archivos detectados en la salida | `terminal-routes.ts:26-34` |
| POST `/api/agent/start` | `trustedLocal(req)` o (`sameOrigin(req)` + `x-viewer-token`); cuerpo JSON límite 64 KB `{ cwd?, cols?, rows?, command? }` | 200 `{ ok: true, info }`; 400 `JSON inválido`; 501 si `node-pty` no está disponible; 500/status del error de `agent.start`; **sin allowlist de `command` en servidor** | `terminal-routes.ts:36-65`; `agent.ts:210-272` |
| POST `/api/agent/input` | igual autorización; cuerpo JSON límite 256 KB `{ data }` | 200 `{ ok: true }`; 400 JSON inválido; 409 si no hay sesión activa (`agent.write`) | `terminal-routes.ts:36-65`; `agent.ts:274-281` |
| POST `/api/agent/resize` | igual autorización; cuerpo JSON límite 4 KB `{ cols, rows }` | 200 `{ info }`; acota cols 2-500 y rows 1-300; 400 JSON inválido | `terminal-routes.ts:36-65`; `agent.ts:283-296` |
| POST `/api/agent/stop` | igual autorización; sin cuerpo | 200 `{ ok: true, info }`; 500 si falla el cierre | `terminal-routes.ts:41-48`; `agent.ts:298-325` |
| POST `/api/agent/file` | `sameOrigin(req)` + `x-viewer-token`; cuerpo JSON límite `maxFile*6+16 KB` `{ action: 'read'\|'write'\|'preview', project, path, content?, version?, copy? }`; exige `body.project === config.projectRoot` | `read`: `{ path, content, version, location? }`; `write`: snapshot actualizado; `preview`: bytes con MIME, `nosniff` y CSP `sandbox`; 400/403/404/409/413/415/500 según `terminal-files.ts` | `terminal-file-routes.ts:8-60`; `terminal-files.ts:30-146` |
| POST `/api/agent/edited` | `x-edit-session` validado por `edits.accepts(root, header)`; cuerpo JSON límite 16 KB `{ path }` | 200 `{ ok: true }`; verifica que el archivo es legible, registra edición y publica SSE `agent/edited`; 400/403 | `terminal-file-routes.ts:8-60` |
| GET `/api/overview?edited=1` | `space` opcional; archivos Git solo GET mismo origen | JSON con proyecto, documentRoot, editContext, editedFiles, gitEditedFiles, intents, token solo mismo origen; espera consulta Git antes de listar intents | `workspace-routes.ts:72-99` (histórico, fuera del snapshot focal) |
| POST `/api/agent/start` (contrato futuro de allowlist) | el intent exige rechazar lanzadores no permitidos con RFC 9457 | `send()` de `lib/http.ts` normaliza `{ error }` a `application/problem+json` con `type: about:blank`, `title`, `status`, `detail`; `sendProblem`/`sendFailure` permiten problemas específicos | `http.ts:29-79` |

### Catálogo CLI (no conectado a terminal)

`server/services/command-catalog.ts` expone `listRunners()`, `normalizeDescription(raw)` y `buildLaunchCommand(runnerId, description)`. Los runners allowlisted son `feature`, `bugfix`, `express`, `mvp`, `security-patch` y `compose`; los runners `scope` generan `/aidlc --scope <id> "<descripción>"` y `compose` genera `/aidlc compose "<descripción>"`. Las entradas inválidas lanzan error `{ status: 400, code: 'RUNNER_INVALID' | 'DESCRIPTION_INVALID' }`. `route-adapters.ts` y `cli-routes.ts` lo consumen (fuera del foco focal, referenciados por lectura de `routes.ts` y búsqueda).

### Transporte SSE en cliente

`ViewerDataService.subscribeEvents()` delega en una instancia única de `SharedEventStream` creada por el servicio (`viewer-data.service.ts:62-71`). `SharedEventStream` abre **un solo** `EventSource` por space mientras haya suscriptores, lo comparte entre todos, cierra la conexión al salir el último, ignora mensajes inválidos y no repite mensajes a nuevos consumidores (`shared-event-stream.ts:16-105`). `subscribeEventOpenings()` notifica apertura/reconexión (`{space, reconnected}`) sin replay. Esto sustituye la afirmación histórica de "una conexión por suscriptor".

### Errores y autorización (revalidado en `lib/http.ts`)

- `send()`: si `code >= 400` y el cuerpo es `{ error: string }`, responde problema RFC 9457 (`application/problem+json`) con `type: about:blank`, `title` según estado (400/401/403/404/409/500) y `detail` (sustituido por detalle genérico en 5xx).
- `sendProblem()`: emite `problemBody()` con `type`, `title`, `status`, `detail?`, `instance?`.
- `sendFailure()`: registra el mensaje interno en consola y responde `PROBLEMS.internal` 500 sin filtrar el detalle.
- `hostAllowed()`: solo `localhost:<port>` o `127.0.0.1:<port>`.
- `sameOrigin()`: host permitido y, si hay `Origin`, igual a `http://<host>`.
- `trustedLocal()`: `sameOrigin()` y sin cabecera `Origin`.
- `readBody(req, limit)`: rechaza cuerpos que superan el límite y los corta.

No se cambiaron contratos ni permisos en este escaneo. Los endpoints de `workspace-routes.ts`, `approval-routes.ts`, `ai-routes.ts`, etc. conservan documentación histórica fuera del foco.

## Documentación histórica preservada

Contenido del 2026-12-17/2026-12-29: fuera del foco no se revalida. El soporte actual de `space` en rutas leídas y las nuevas superficies anteriores prevalecen sobre las omisiones históricas. Las tablas siguientes se conservan como referencia del resto del visor.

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
| POST | `/api/agent/start` | `trustedLocal` o `sameOrigin` + token | JSON `{ cwd?, cols?, rows?, command? }` (64 KB) | 200 `{ ok: true, info }`; 501 si node-pty no disponible; 500/status del error; **hoy `command` es libre y no hay allowlist** |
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
- `server/services/command-catalog.ts`: `listRunners()`, `normalizeDescription(raw)`, `buildLaunchCommand(runnerId, description)` con runners allowlisted de `/aidlc` (flujo CLI).
- `server/services/artifact-history.ts`: `ArtifactProblem`, `canonicalArtifact`, `runGit`, `ArtifactHistoryHandler` (`history`, `content`).
- `server/adapters/ports.ts`: `HttpPort`, `SettingsPort`, `ProviderTransport`, `TerminalSession`, `PtyPort`.

## Frontend API Consumption (ACL)

- `ViewerDataService`: `GET /api/spaces`, `GET /api/overview`, `GET /api/intent`, `GET /api/stage`, `GET /api/file`, `PUT /api/file` (obtiene token de `/api/overview` y lo envía en `x-viewer-token`), y `EventSource('/api/events')` a través de `SharedEventStream` (una conexión compartida por space).
- `ApprovalsDataService`: `GET /api/approvals`, `GET /api/approvals/history`, reutiliza SSE de `ViewerDataService`.
- `ActivityDataService`: `GET /api/activity` con fallback a `GET /api/notifications` ante 404/503/0.
- `VersionHistoryClient`: `GET /api/artifact/history`, `GET /api/artifact/content`.
- `TerminalViewComponent`: `GET /api/overview?edited=1`, `GET /api/ls`, `POST /api/agent/file`, `POST /api/windows-terminal`, SSE compartido vía `ViewerDataService`.
- `AgentTerminalComponent`: `GET /api/agent`, `POST /api/agent/start|input|resize|stop`, SSE compartido vía `ViewerDataService`.
- `AiViewComponent`: `GET /api/ai/config`, `GET /api/overview`, `GET /api/ls`, `POST /api/ai/config`, `POST /api/ai/project-context`, `POST /api/ai/analyze` (fetch streaming).
- `ProjectPickerComponent`: `GET /api/project`, `GET /api/overview`, `GET /api/fs`, `POST /api/root`.
