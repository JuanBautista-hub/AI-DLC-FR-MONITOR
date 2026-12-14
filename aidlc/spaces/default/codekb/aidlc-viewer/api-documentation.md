# API Documentation — aidlc-viewer

Servidor HTTP local (Express 5) en `http://127.0.0.1:5600`. Implementación: `server/routes/routes.ts` como dispatcher central y `server/routes/route-adapters.ts` como composición. Endpoints agrupados en `workspace-routes.ts`, `approval-routes.ts`, `ai-routes.ts`, `terminal-routes.ts` y `adapters/mcp.ts`.

## 1. Convenciones

- **Base**: `http://127.0.0.1:5600` (host fijo `127.0.0.1`, puerto `PORT` o 5600).
- **Content-Type**: JSON `application/json; charset=utf-8`; errores `application/problem+json; charset=utf-8` (RFC 9457); SSE `text/event-stream; charset=utf-8`.
- **Sin versionado de API** (no hay `/v1`): rutas planas bajo `/api`.
- **Caché**: la mayoría de respuestas se envían con `Cache-Control: no-store`.
- **Seguridad**:
  - `sameOrigin(req)`: exige host `localhost:<port>` o `127.0.0.1:<port>` y, si hay cabecera `Origin`, que coincida con el host. Base para CSRF/DNS-rebinding.
  - `trustedLocal(req)`: `sameOrigin` y **sin** cabecera `Origin` (procesos locales, no navegadores).
  - Token de visor: `config.token`, generado por proceso con `crypto.randomBytes(24)`. Viaja en cabecera `x-viewer-token`. Se entrega en `/api/overview` solo si `sameOrigin`.
  - Token MCP opcional: `AIDLC_MCP_TOKEN`; se acepta como `Authorization: Bearer <token>` o `x-mcp-token`.
- **Límites**: cuerpo JSON por ruta (64 KB a 4 MB según endpoint); `/api/file` máximo 512 KB (`maxFile`); `/raw/*` máximo 15 MB (`maxRaw`).
- **Formato de error (RFC 9457)**:

```json
{
  "type": "/problems/invalid-request",
  "title": "Solicitud no válida",
  "status": 400,
  "detail": "El archivo solicitado no está permitido.",
  "instance": "/api/file?path=..."
}
```

`send()` normaliza respuestas `>= 400` con cuerpo `{ "error": string }` a este formato (tipo `about:blank` y título según el código). Las rutas reconciliadas usan `sendProblem` con tipos nombrados (`/problems/origin-not-allowed`, `/problems/invalid-request`, `/problems/internal-error`). Los fallos `>= 500` nunca exponen el mensaje interno: se registra en consola y se responde con detalle genérico.

## 2. Rutas de infraestructura y estáticos

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/` , `/index.html` | `302` a `/app/intents` (sin caché) |
| GET | `/legacy` | `public/index.html` (UI legada) |
| GET | `/view`, `/viewer.html` | `public/viewer.html` (visor legado) |
| GET | `/app`, `/app/*` | Build Angular (`dist/app/browser`) con fallback SPA a `index.html`; `503` si no está compilada |
| GET | `/intents`, `/intents/*` | `302` a `/app/intents...`; `403` si `!sameOrigin` |
| GET | `/vendor/mermaid.js` | `mermaid/dist/mermaid.min.js` (404 si no instalado) |
| GET | `/vendor/xterm/xterm.js`, `xterm.css`, `addon-fit.js` | assets de `@xterm` |
| GET | `/vendor/fontawesome/*` | assets de `@fortawesome/fontawesome-free` |
| GET | `/<archivo>.(css|js|mjs|map|svg|png|ico|webp|woff2?|json)` | asset de `public/` |

## 3. Workspace API (`workspace-routes.ts`)

| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| GET | `/raw/*` | ruta relativa tras `/raw/` | binario con `Content-Type` permitido y `Content-Security-Policy: sandbox; …` |
| GET | `/api/overview` | — | `{ root, project, space, exists, intents[], token }` |
| GET | `/api/intent?name=<dirName>` | nombre de intent | detalle del intent o `404 {error}` |
| GET | `/api/stage?intent=&phase=&stage=` | intent, phase, stage | `{ files: [{ unit, name, path, size, mtimeMs, rank }] }` o `404` |
| GET | `/api/ls?path=<rel>` | ruta relativa a la raíz AI-DLC | `{ items: [{ name, dir }] }` (dirs primero) |
| GET | `/api/file?path=<rel>` | ruta de archivo de texto | `{ content, mtimeMs, editable }` |
| PUT | `/api/file?path=<rel>` | `{ content, baseMtime }` + `x-viewer-token` | `{ ok, mtimeMs }` |
| GET | `/api/project` | — | `{ root, packages[], modules[], migrations, images[], nvmrc, docs[], layers[] }` |
| GET | `/api/fs?path=<abs>` | ruta absoluta; requiere `sameOrigin` | `{ path, parent, roots[], dirs[], hasAidlc, isAidlc, project }` |
| POST | `/api/root` | `{ path }` + `sameOrigin` + `x-viewer-token` | `{ ok, project, root, space }` |

### 3.1 `GET /api/overview`

Devuelve el contexto de trabajo. `intents` es la lista de `aidlc.listIntents()` (ver `code-structure.md`). `token` solo se incluye cuando `sameOrigin(req)`; en otro caso es `null`. `exists` indica si la raíz AI-DLC existe en disco.

### 3.2 `GET /api/intent?name=`

Respuesta de `aidlc.intentDetail(name)`:

```json
{
  "dirName": "261212-visor-interactivo",
  "slug": "visor-interactivo",
  "title": "Visor interactivo",
  "info": { "Scope": "feature", "Active Agent": "aidlc-developer-agent" },
  "phaseProgress": { "inception": "Active" },
  "stages": { "inception": [{ "name": "reverse-engineering", "status": "running", "action": "EXECUTE" }] },
  "current": "reverse-engineering",
  "progress": { "done": 8, "total": 33, "percent": 24 },
  "units": [], "artifacts": [],
  "live": { "stage": "...", "phase": "...", "unit": "", "agent": "...", "actor": "agent", "mismatch": false, "event": "...", "title": "...", "time": "...", "tool": "", "file": "" },
  "logs": [],
  "pipelineEvents": [],
  "workflowOpen": false,
  "updatedAt": "2026-12-12T..."
}
```

### 3.3 `GET /api/stage`

Lista archivos de la etapa; en `construction` incluye también `construction/uN-…/<stage>`. `rank` ordena por tipo (`plan`, `questions`, `summary/spec/design/requirements/rules/entities`, `review`, `memory.md`). `name` es relativo al directorio de la etapa; `path` relativo a la raíz AI-DLC.

### 3.4 `GET/PUT /api/file`

- **GET**: solo extensiones de texto permitidas (`config.textExt`: `.md`, `.json`, `.txt`, `.yml`, `.yaml`, `.tsv`, `.csv`, `.html`, `.htm`) y hasta `maxFile` (512 KB). `400` (problem `invalid-request`) si la ruta no está permitida, no existe o excede el tamaño. `editable` refleja `files.isEditable` (`.md`, no `aidlc-state.md`/`memory.md`, fuera de `audit/`).
- **PUT**: exige `sameOrigin` y `x-viewer-token`. Cuerpo `{ content: string, baseMtime: number }`.
  - `200 { ok: true, mtimeMs }` con copia previa en `backups/` y escritura atómica (tmp + rename).
  - `400` contenido inválido o JSON inválido/demasiado grande.
  - `403` archivo no editable o token/origen inválido.
  - `404` archivo inexistente.
  - `409` si `baseMtime` no coincide con el `mtime` actual (el archivo cambió en disco).

### 3.5 `GET /api/project`

Información genérica del proyecto: paquetes (`Backend` del `projectRoot`, y `Frontend` si existe `frontend/package.json`), módulos de `src/` con capas (`domain`, `application`, `infrastructure`, `presentation`), migraciones, imágenes de `docker-compose.yml`, `.nvmrc` y documentos `.md` del `codekb` del space. **En este repositorio devuelve datos parciales** (no hay `frontend/`, `migrations`, `docker-compose.yml`).

### 3.6 `GET /api/fs` y `POST /api/root`

- `GET /api/fs?path=`: explorador de carpetas absolutas. `403` sin `sameOrigin`; `404` si la carpeta no existe (se lanza con `status`).
- `POST /api/root`: cambia la raíz en caliente. Acepta una carpeta que contenga `aidlc/` o que sea la propia `aidlc` (contiene `spaces/`). Persiste `project.state` en la BD y reinicia el watcher. `400` ruta inválida/inexistente/sin `aidlc`.

## 4. Aprobaciones, actividad y SSE (`approval-routes.ts`)

| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| GET | `/api/events` | — | stream SSE |
| GET | `/api/notifications` | — | `{ notifications: Notification[] }` (últimas 50) |
| GET | `/api/activity` | — | `ActivityEvent[]` (plano) |
| GET | `/api/approvals?status=` | `status` opcional (`pending|approved|rejected`) | `{ approvals: Approval[] }` |
| GET | `/api/aidlc-approvals` | — | `{ approvals: Approval[] }` (pendientes del motor) |
| GET | `/api/approvals/history?limit=&offset=` | `limit` (def. 100, máx. 200), `offset` (def. 0) | `{ approvals: Decision[], total }` |
| POST | `/api/notify` | `{ message, level?, intent? }` | `{ ok, notification }` |
| POST | `/api/approvals` | `{ title, detail?, intent?, stage?, options? }` | `{ ok, approval }` |
| POST | `/api/approvals/:id` | `{ decision: approved|rejected, comment?, by? }` | `{ ok, approval }` o `404` |

- **GET requieren `sameOrigin`**; `403` en caso contrario (problem de origen). **POST** exigen `trustedLocal` o `sameOrigin` + token.
- El historial (`/api/approvals/history`) se deriva del **audit de todos los intents** (`approval-history.ts`), no del store en memoria; se pagina sobre decisiones y devuelve `total`.

### 4.1 Catálogo de eventos SSE (`GET /api/events`)

Al conectar, el servidor envía `retry: 3000`, un evento `snapshot` con `{ approvals: pendientes, notifications: últimas 15 }` y un comentario `: ping` cada 25 s. Eventos posteriores (campo `type`):

| `type` | Carga |
|---|---|
| `snapshot` | `{ approvals, notifications }` inicial |
| `change` | `{ time }` — cambio de archivo detectado por el watcher |
| `notify` | `{ notification }` — notificación/toast |
| `approval` | `{ approval }` — nueva aprobación solicitada |
| `decision` | `{ approval }` — aprobación resuelta |
| `sync` | `{ source, approvals }` — aprobaciones externas reconciliadas |
| `agent` | `{ event: 'data'|'state'|'files', … }` — terminal PTY |

### 4.2 Formas de datos

- **Approval** (store): `{ id, title, detail, intent, stage, source, options[], status, createdAt, decidedAt, decidedBy, comment, readOnly? }`.
- **Aprobación pendiente del motor** (`approvals.ts`): incluye `kind` (`plan-approval`, `question`, `stage-approval`), `choices`, `phase`, `chat`, `documents[]` (`{ name, label, path, unit }`), `questionsFile`, `readOnly: true`.
- **Decisión del historial**: `{ id, title, stage, status: approved|rejected, decidedAt, documents: [], intent, workspace }`.
- **ActivityEvent**: `{ id, timestamp, event, stage, actor }`.

## 5. AI API (`ai-routes.ts`)

| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| GET | `/api/ai/config` | — | `{ config: { provider, model, baseUrl, hasKey, providers[] } }` |
| GET | `/api/ai/models` | — | `{ provider, models: [{ id, label, description }] }` |
| POST | `/api/ai/config` | `{ provider, model, baseUrl, apiKey?, clearKey? }` | `{ ok, config }` |
| POST | `/api/ai/analyze` | `{ prompt, paths[], provider?, model?, baseUrl?, apiKey?, history?, system? }` | stream SSE |

- **Lectura** (`GET`): requiere `sameOrigin`; `403` si no.
- **Escritura** (`POST`): requiere `trustedLocal` o `sameOrigin` + token. Cuerpo máximo 64 KB (`config`) o 1 MB (`analyze`).
- **Proveedores** (`ai-providers.ts`): `openai` (gpt-4o-mini…), `gemini`, `anthropic`, `deepseek`, `minimax`, `groq`, `openrouter`, `ollama` (sin clave), `custom` (OpenAI compatible). Los estilos de transporte son `openai`, `gemini` y `anthropic`.
- **Validación del análisis** (`ai-context.ts`): `prompt` obligatorio; historial máx. 40 turnos / 100 000 caracteres; hasta 40 documentos de texto, 60 000 caracteres por archivo y 200 000 en total; `.env` prohibido; solo extensiones de texto (`AI_TEXT_EXT`).
- **SSE de `/api/ai/analyze`**: `start {provider, model, files}`, `delta {text}`, `usage`, `retry {attempt, waitMs, text}`, `notice {text, model}`, `done`, `error {error}`, `aborted`. Timeout de 180 s y aborto al cerrar la conexión (`AbortController`). Una validación fallida se responde como error HTTP (problem) antes de abrir el stream.

## 6. Terminal API (`terminal-routes.ts`)

| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| GET | `/api/agent` | — | `{ info, buffer, files }` |
| GET | `/api/agent/files` | — | `{ files }` |
| POST | `/api/agent/start` | `{ cwd?, cols?, rows?, command? }` | `{ ok, info }` |
| POST | `/api/agent/input` | `{ data }` | `{ ok }` |
| POST | `/api/agent/resize` | `{ cols, rows }` | `{ info }` |
| POST | `/api/agent/stop` | — | `{ ok, info }` |

- **GET** requieren `sameOrigin`; **POST** requieren `trustedLocal` o `sameOrigin` + token.
- Límites de cuerpo: `input` 256 KB, `resize` 4 KB, `start`/`stop` 64 KB.
- `info`: `{ available, running, cwd, pid, cols, rows, startedAt, command, exitCode, error, ptyError }`.
- `501` si node-pty no está disponible; `409` al escribir sin sesión activa; `500` si falla el cierre/redimensionado.
- La salida se emite por SSE `type: 'agent'`; `files` lista archivos mencionados en la salida que existen bajo la raíz AI-DLC.

## 7. MCP (`/mcp`)

Servidor **MCP Streamable HTTP** (JSON-RPC 2.0) construido con `@modelcontextprotocol/sdk`. Métodos `POST` (JSON-RPC) y `GET` (stream). Autorización: host `localhost`/`127.0.0.1` y, si `AIDLC_MCP_TOKEN` está definido, token Bearer/`x-mcp-token`; en otro caso `401`/`403`.

Herramientas expuestas:

| Herramienta | Argumentos | Efecto |
|---|---|---|
| `notify` | `message`, `level?`, `intent?` | añade notificación/toast |
| `request_approval` | `title`, `detail?`, `intent?`, `stage?`, `waitSeconds?` | crea aprobación; si `waitSeconds > 0` espera decisión (máx. 3600 s) |
| `list_pending` | — | lista aprobaciones pendientes |
| `list_approvals` | `status?` | lista aprobaciones por estado |
| `resolve_approval` | `id`, `decision`, `comment?` | resuelve como `agent` |
| `wait_for_decision` | `id`, `waitSeconds?` | long-poll de decisión (máx. 3600 s) |
| `list_intents` | — | lista intents del space activo |
| `get_intent` | `name` | detalle del intent |
| `read_file` | `path` | lee archivo de texto bajo la raíz AI-DLC (confinado) |

Errores JSON-RPC: `400 / -32700` para JSON inválido; `404 / -32000` para sesión MCP desconocida. El resto de errores de herramienta se devuelven como `isError` en el resultado.

## 8. Códigos de estado usados

`200` OK · `302` redirección · `400` solicitud inválida · `401` MCP sin token · `403` origen/host/token no permitido · `404` recurso no encontrado · `409` conflicto (`mtime`) o terminal sin sesión · `500` fallo interno · `501` PTY no disponible · `503` build Angular ausente.
