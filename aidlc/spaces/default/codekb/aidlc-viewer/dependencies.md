# Dependencias

| Consumidor | Dependencias y límite |
|---|---|
| Shell / pipeline / workspace | Angular Router, servicios de estado y `ViewerDataService` → `/api/overview`, `/api/intent`, `/api/stage`, `/api/file` y `EventSource`. Workspace también consume historial Git y acciones IA. |
| Panel IA | `AiActionsService`, `HttpClient` para ajustes/directorios y `fetch` para POST SSE. Los documentos seleccionados y el historial residen en memoria del componente. |
| IA en servidor | `routes` → `createAiHandler` → `createAiService` → `createContext` + `createProviderGateway`. Acceso mediante puertos de ajustes, documentos, legado y transporte. Catálogo externo: OpenAI, Gemini, Anthropic, DeepSeek, MiniMax, Groq, OpenRouter, Ollama local y endpoint compatible configurable. |
| Proyecto y auditoría | `project` → archivos, `spaceDir`, watcher y `db`; `watcher` → `activity`, `approvals`, `edit-observer`, `store`. `project` y `watcher` no se llaman mutuamente: la dirección de reinicio observada es proyecto → watcher. |
| Historial y ediciones | `artifact-history` y `git-edited-files` consultan Git del host, por procesos acotados y sin requerir la sesión PTY; `terminal-files` consulta disco. |
| Terminal | UI xterm/FitAddon → rutas terminal → `agent` → `PtyPort` y adaptador nativo. La ruta nativa de Windows depende de `wt.exe` en el host cuando está disponible, no de PTY ni de un paquete npm. |
| MCP y alertas | SDK MCP → adaptador → `store`, proyección `aidlc` y filesystem; `store` → suscriptores SSE y ajustes locales. |
| Persistencia | `infra/db` → SQLite nativo o JSON local; `ai.config`, `project.state`, `approvals.local`. El contenido AI-DLC queda en el árbol de archivos. |

Rangos de npm en [tecnologías](technology-stack.md). No se auditó todo el árbol transitivo ni se dedujo ausencia general de ciclos.
