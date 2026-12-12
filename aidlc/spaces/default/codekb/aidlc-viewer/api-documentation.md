# Superficies API

Servidor HTTP nativo en loopback `127.0.0.1:5600` (configurable por `PORT`, aunque host permanece loopback). El middleware/ruta valida host y origen; escrituras requieren misma procedencia y token `x-viewer-token`, salvo llamada confiable local sin `Origin`. MCP tiene regla propia y token opcional.

Las comprobaciones se aplican por ruta, no mediante un middleware global: por ejemplo `/api/overview`, `/api/intent`, `/api/stage`, `/api/ls` y `/api/project` no comprueban `sameOrigin` en su rama. Algunas ramas de la tabla no verifican explícitamente el método; el método indicado describe su uso habitual, no una restricción universal.

## Rutas observadas en `server/routes.js`

| Método y ruta | Función/contrato |
|---|---|
| `GET /`, `/index.html` | Redirección a `/app/intents` |
| `GET /app[/...]` | Sirve build Angular y fallback SPA |
| `GET /legacy`, `/view`, `/viewer.html` | Vistas estáticas anteriores |
| `GET /vendor/*`, `GET /<asset>` | Activos whitelisted desde dependencias/public |
| `GET /raw/<path>` | Archivo raw permitido, limitado y con CSP sandbox |
| `POST/GET /mcp` y métodos del transporte | MCP Streamable HTTP; tools notify, approvals, intents y read_file |
| `GET /api/events` | SSE de aprobaciones/notificaciones/cambios |
| `GET /api/notifications` | `{ notifications }` |
| `GET /api/activity` | Lista descendente de eventos de actividad; error RFC 9457 |
| `POST /api/notify` | Crea aviso; JSON con `message`, `level`, `intent` |
| `GET /api/approvals?status=` | Lista approvals locales con sync externo |
| `POST /api/approvals` | Crea approval: `title`, detail/context opcionales |
| `POST /api/approvals/{id}` | Resuelve approved/rejected y comentario |
| `GET /api/approvals/history?limit=&offset=` | Historial paginado desde audit, `{ approvals, total }` |
| `GET /api/aidlc-approvals` | Preguntas pendientes del motor |
| `GET/POST /api/ai/config` | Config pública/guardado de proveedor; no devuelve claves |
| `GET /api/ai/models` | Modelos del proveedor configurado |
| `POST /api/ai/analyze` | Análisis de contexto con respuesta SSE |
| `GET /api/agent`, `/api/agent/files` | Estado y archivos detectados del PTY |
| `POST /api/agent/start`, `/input`, `/resize`, `/stop` | Control PTY |
| `GET /api/overview` | Root/proyecto/space/intents y token si origen válido |
| `GET /api/intent?name=` | Detalle de intent |
| `GET /api/stage?intent=&phase=&stage=` | Lista de artefactos |
| `GET /api/ls?path=` | Directorio listado dentro del root |
| `GET /api/file?path=` | Texto permitido, máximo `maxFile`, mtime y editable |
| `PUT /api/file?path=` | Guarda Markdown editable con `baseMtime`, backup y atomic rename |
| `GET /api/project`, `/api/fs?path=` | Info del proyecto y navegación de carpetas |
| `POST /api/root` | Cambia root/proyecto con token de UI |

## Errores y límites

Conviven respuestas heredadas `{ error: string }` y endpoints RFC 9457 (`application/problem+json`); error interno RFC omite mensajes privados y los registra en servidor. Códigos usados incluyen 302, 200, 400, 401, 403, 404, 409, 500 y 503. Límites body varían por endpoint (4 KiB–4 MiB); límites de archivo y raw están en `config.js`. SSE usa `text/event-stream`; el análisis LLM transmite eventos JSON `start`, `delta`, `retry`, `notice`, `usage`, `done`, `aborted` y `error`.

## MCP

`server/mcp.js` carga dinámicamente `@modelcontextprotocol/sdk`, crea sesiones Streamable HTTP e implementa `notify`, `request_approval`, `list_pending`, `list_approvals`, `resolve_approval`, `wait_for_decision`, `list_intents`, `get_intent`, `read_file`. Acceso local host allowlist; `AIDLC_MCP_TOKEN` activa Bearer o `x-mcp-token`.

Inventario funcional, no contrato OpenAPI formal. Migración TS debe tipar DTOs/errores/streams sin cambiar estructuras de respuesta inadvertidamente.
