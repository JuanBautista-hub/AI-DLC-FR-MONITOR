# API Documentation — aidlc-viewer

## Modelo de seguridad y autenticación

El servidor escucha en `127.0.0.1:${PORT}` (por defecto `5600`) y aplica tres niveles:

| Mecanismo | Regla | Dónde |
|---|---|---|
| `hostAllowed` | `Host` debe ser `localhost:<puerto>` o `127.0.0.1:<puerto>` | `server/lib/http.js:23-26` |
| `sameOrigin` | `hostAllowed` y `Origin` ausente o igual a `http://<Host>` | `server/lib/http.js:29-33` |
| `trustedLocal` | `sameOrigin` y sin cabecera `Origin` (proceso local, no navegador) | `server/lib/http.js:37-39` |
| `canWrite` | `trustedLocal` **o** (`sameOrigin` y `X-Viewer-Token` = token de proceso) | `server/routes.js:30-32` |
| Token MCP | Si `AIDLC_MCP_TOKEN` está definido, exige `Authorization: Bearer` o `x-mcp-token` | `server/mcp.js:175-182` |

El token de proceso se genera al arrancar (`crypto.randomBytes(24).toString('hex')`) y se devuelve en `GET /api/overview` solo a peticiones `sameOrigin`. El guardado de `.md` exige además `sameOrigin` y token (`server/files.js:14`).

## Endpoints HTTP

### Estáticos y binarios

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/` , `/index.html` | Aplicación principal. |
| GET | `/view` , `/viewer.html` | Visor de documento (`?path=`). |
| GET | `/tailwind.css`, `/*.css|js|svg|png|ico|webp|woff2|json` | Sirve desde `public/` con tipo permitido. |
| GET | `/vendor/mermaid.js` | `mermaid/dist/mermaid.min.js` de `node_modules`. |
| GET | `/vendor/xterm/xterm.js`, `/vendor/xterm/xterm.css`, `/vendor/xterm/addon-fit.js` | xterm.js y addon-fit. |
| GET | `/vendor/fontawesome/*` | Archivos de `@fortawesome/fontawesome-free`. |
| GET | `/raw/*` | Imágenes/HTML crudos con `hostAllowed` y CSP `sandbox` (sin scripts). |

### API de datos

| Método | Ruta | Auth | Entrada | Salida |
|---|---|---|---|---|
| GET | `/api/overview` | — (`token` solo si `sameOrigin`) | — | `{ root, project, space, exists, intents[], token }` |
| GET | `/api/intent` | — | `?name=<dirName>` | Detalle del intent (info, fases, etapas, unidades, logs, live). |
| GET | `/api/stage` | — | `?intent=&phase=&stage=` | `{ files[] }` con `unit`, `name`, `path`, `size`, `mtimeMs`, `rank`. |
| GET | `/api/ls` | — | `?path=<rel>` | `{ items: [{ name, dir }] }` (oculta dotfiles). |
| GET | `/api/file` | — | `?path=<rel>` | `{ content, mtimeMs, editable }`; solo extensiones de `textExt` y ≤ `maxFile`. |
| PUT | `/api/file` | `sameOrigin` + token | `?path=`, body `{ content, baseMtime }` | `{ ok, mtimeMs }`; 409 si `baseMtime` no coincide; backup previo. |
| GET | `/api/project` | — | — | `{ root, packages[], modules[], migrations, images[], nvmrc, docs[], layers[] }` |
| GET | `/api/fs` | `sameOrigin` | `?path=<abs>` | `{ path, parent, roots[], dirs[], hasAidlc, isAidlc, project }` |
| POST | `/api/root` | `sameOrigin` + token | `{ path }` | `{ ok, project, root, space }`; cambia la raíz en caliente. |

### Aprobaciones, notificaciones y SSE

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/events` | `sameOrigin` | Stream SSE. Eventos: `snapshot`, `approval`, `decision`, `notify`, `sync`, `agent`, `change`. Heartbeat cada 25 s. |
| GET | `/api/notifications` | `sameOrigin` | Últimas 50 notificaciones. |
| POST | `/api/notify` | `canWrite` | `{ message, level?, intent? }` → crea notificación y la difunde. |
| GET | `/api/approvals` | `sameOrigin` | Lista del store, filtro `?status=`. Dispara `approvals.sync()`. |
| GET | `/api/aidlc-approvals` | `sameOrigin` | Recolecta aprobaciones/preguntas abiertas de AI-DLC sin sincronizar el store. |
| POST | `/api/approvals` | `canWrite` | `{ id?, title, detail?, intent?, stage?, options? }` → crea aprobación MCP. |
| POST | `/api/approvals/:id` | `canWrite` | `{ decision: "approved"|"rejected", comment?, by? }` → resuelve. |

### IA

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/ai/config` | `sameOrigin` | Configuración pública: proveedor, modelo, `baseUrl`, `hasKey`, catálogo de proveedores. Nunca devuelve claves. |
| POST | `/api/ai/config` | `canWrite` | Guarda `{ provider, model, baseUrl, apiKey?, clearKey? }`. Claves por proveedor. |
| GET | `/api/ai/models` | `sameOrigin` | Lista modelos disponibles según el proveedor/clave actual. |
| POST | `/api/ai/analyze` | `canWrite` | Body `{ paths[], prompt, provider?, model?, baseUrl?, apiKey?, system? }`. Responde `text/event-stream`. |

Eventos SSE de `/api/ai/analyze`: `start` (`provider`, `model`, `files`), `delta` (`text`), `retry` (`attempt`, `status?`, `waitMs`, `text`), `notice` (`text`, `model?`), `usage` (objeto del proveedor), `done`, `error` (`error`), `aborted`.

### Agente (PTY)

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/agent` | `sameOrigin` | `{ info, buffer, files }`. |
| GET | `/api/agent/files` | `sameOrigin` | `{ files }` detectados en la salida. |
| POST | `/api/agent/start` | `canWrite` | `{ command?, cols?, rows?, cwd? }` → abre PTY. 501 si `node-pty` falta. |
| POST | `/api/agent/input` | `canWrite` | `{ data }` → escribe en el PTY. |
| POST | `/api/agent/resize` | `canWrite` | `{ cols, rows }`. |
| POST | `/api/agent/stop` | `canWrite` | Detiene el proceso. |

## Servidor MCP (`/mcp`)

Transporte **Streamable HTTP** (`@modelcontextprotocol/sdk`), sesiones por `mcp-session-id`, respuesta JSON habilitada. Herramientas expuestas (`server/mcp.js:23-113`):

| Herramienta | Entrada | Comportamiento |
|---|---|---|
| `notify` | `{ message, level?, intent? }` | Crea notificación y toast. |
| `request_approval` | `{ title, detail?, intent?, stage?, waitSeconds? }` | Crea aprobación; si `waitSeconds > 0` espera la decisión (máx. 3600 s). |
| `list_pending` | `{}` | Aprobaciones pendientes. |
| `list_approvals` | `{ status? }` | Filtra por estado. |
| `resolve_approval` | `{ id, decision, comment? }` | Resuelve como `agent`. |
| `wait_for_decision` | `{ id, waitSeconds? }` | Long-poll (por defecto 120 s, máx. 3600 s). |
| `list_intents` | `{}` | Intents del space activo. |
| `get_intent` | `{ name }` | Detalle del intent. |
| `read_file` | `{ path }` | Lee archivo dentro de la raíz AI-DLC. |

## Contratos internos entre módulos

| Módulo | Exporta |
|---|---|
| `server/aidlc.js` | `spaceDir`, `parseState`, `progressOf`, `intentDirs`, `safeIntent`, `activeIntentName`, `listIntents`, `parseUnitTable`, `modulesOf`, `parseAudit`, `stageFiles`, `intentDetail`, `fileRank` |
| `server/project.js` | `getProjectInfo`, `listRoots`, `browseData`, `applyProjectRoot` |
| `server/files.js` | `isEditable`, `saveFile`, `serveRaw` |
| `server/approvals.js` | `sync`, `listPending`, `planDir` |
| `server/activity.js` | `sync` |
| `server/watcher.js` | `start`, `stop`, `restart` |
| `server/store.js` | `addNotification`, `requestApproval`, `listApprovals`, `getApproval`, `resolveApproval`, `waitForDecision`, `subscribe`, `recentNotifications`, `publish`, `syncExternal` |
| `server/db.js` | `get`, `set`, `del`, `keys`, `backend`, `getJSON`, `setJSON`, `DB_FILE`, `JSON_FILE`, `DATA_DIR` |
| `server/mcp.js` | `handle`, `TOOLS` |
| `server/ai.js` | `PROVIDERS`, `publicConfig`, `saveConfig`, `analyze`, `listModels` |
| `server/agent.js` | `info`, `start`, `write`, `resize`, `stop`, `getBuffer`, `getFiles`, `shutdown` |
| `server/lib/http.js` | `send`, `readBody`, `hostAllowed`, `sameOrigin`, `trustedLocal` |
| `server/lib/fs-utils.js` | `readText`, `readBuffer`, `isDir`, `isFile`, `statSafe`, `listDir`, `countFiles`, `collectFiles`, `resolveSafe`, `expandPath`, `fs`, `path` |

No hay contrato OpenAPI/AsyncAPI ni versionado de API; las rutas no llevan prefijo de versión.
