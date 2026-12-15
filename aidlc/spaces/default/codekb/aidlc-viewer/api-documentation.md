# Superficies API

| Ruta | Contrato observado |
|---|---|
| `GET /api/agent` | Devuelve `info`, `buffer`, `files`; mismo origen. |
| `GET /api/agent/files` | Devuelve `files`; mismo origen. |
| `POST /api/agent/start`, `/input`, `/resize`, `/stop` | Control PTY; proceso local confiable o mismo origen con token. |
| `GET /api/file?path=...` | Contenido, `mtimeMs`, `editable`; extensión y tamaño limitados. |
| `PUT /api/file?path=...` | `{content, baseMtime}`, token y mismo origen; 409 si cambia la versión, 403 si no editable. |
| `/api/overview`, `/api/intent`, `/api/stage`, `/api/ls`, `/api/project`, `/api/fs`, `/api/root` | Consultas de espacio y proyecto y selección de raíz; consultar `workspace-routes.ts` para métodos y parámetros. |
| `GET /api/events` | SSE; eventos de estado y salida de agente, entre otros. |
| `/api/ai/config`, `/api/ai/models`, `/api/ai/analyze` | Configuración, modelos y análisis en flujo. |
| `/api/artifact/history`, `/api/artifact/content` | Lecturas de historial Git para Markdown en `aidlc/`. |
| `/mcp` | MCP Streamable HTTP; herramientas de avisos, aprobaciones, intents y lectura. |

Errores enviados por `send` normalizan cuerpos `{error}` a `application/problem+json`; `instance` es opcional en la implementación. Los demás contratos, métodos y controles no se presentan como inventario exhaustivo.
