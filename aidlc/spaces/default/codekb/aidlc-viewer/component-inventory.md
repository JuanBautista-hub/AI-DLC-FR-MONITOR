# Inventario de componentes

## Backend HTTP y configuración

- **`server.js` / `server/app.js`** — Entry-point, crea el servidor y encadena ciclo de vida watcher/PTY. Depende de routes/config y servicios.
- **`server/routes.js`** — Dispatcher HTTP central, 441 líneas; publica API completa, activos, legacy y SPA. Depende de casi todos los módulos; principal candidato a particionar por dominios.
- **`server/config.js`** — Config global mutable, raíces, límites, extensiones, defaults y token; depende de `db`.
- **`server/lib/http.js`** — Respuestas JSON/problem, lectura de cuerpos, host/origen confiable. Consumido por rutas, files y MCP.
- **`server/lib/fs-utils.js`** — Funciones FS tolerantes, navegación y resolución segura bajo root.

## Dominio, persistencia e integraciones

- **`server/aidlc.js`** — Parseo del estado Markdown, metadata, auditoría, fases/unidades/artefactos; consumido por rutas, approvals, activity, MCP, project.
- **`server/project.js`** — Metadata, escaneo TS del proyecto y cambio de root; depende de config, fs-utils, aidlc, watcher, db.
- **`server/files.js`** — Edición protegida, backup, control de concurrencia y raw con sandbox CSP.
- **`server/db.js`** — Repositorio key/value persistente; SQLite `node:sqlite` preferido con fallback JSON.
- **`server/store.js`** — Store en memoria y bus SSE para notificaciones/aprobaciones y long-poll.
- **`server/approvals.js`** — Lectura de ledger/plan approvals y derivación de pendientes read-only.
- **`server/approval-history.js`** — Proyección paginada de decisiones del audit; cache por firma de shards.
- **`server/activity.js`** — Proyección de eventos audit a feed/toasts.
- **`server/watcher.js`** — Watchers filesystem, debounce y sincronización de activity/approvals.
- **`server/ai.js`** — Config y credenciales por proveedor, selección archivos, protocolos OpenAI/Gemini/Anthropic, retry y SSE; módulo extenso a descomponer.
- **`server/agent.js`** — PTY, stream de salida, buffer y reconocimiento de paths; `node-pty` opcional.
- **`server/mcp.js`** — Adaptador MCP y su auth/session lifecycle; usa SDK dinámico.

## Frontend

- **`src/app/app-shell`, `app.config`, `app.routes`** — composición/navegación Angular.
- **`src/app/intents`** — listado/detalle, modelos y servicios de datos/estado.
- **`src/app/pipeline`** — vista, timeline, artefactos y modelos/timing.
- **`src/app/approvals`** — panel/lista/historial, modelos y servicios HTTP/estado.
- **`src/app/activity`** — feed, vista, modelos y servicio.
- **`src/app/ai`, `terminal`, `document`, `project`, `shared/toast`** — vistas por feature; terminal/xterm y toast compartidos.
- **`public/`** — UI legacy `index.html`/`viewer.html` y CSS compilado; `web/tailwind.css` y `src/styles.css` estilos/fuentes.

## Tests y dependencias

- **Backend**: `server/*.test.js` cubre actividad, AI, approvals/history, AI-DLC parser, proyecto, rutas, guardado, sincronización. Importa `node:test`/assert.
- **Frontend**: `.spec.ts` adyacentes con Jasmine/Karma.
- **BDD**: `features/*.feature`, steps TypeScript bajo `features/steps`, Cucumber.
- Los edges internos principales se detallan en `code-structure.md`; no se observa una capa formal de interfaz/DI en backend.

Los modelos de intents, pipeline, actividad, aprobaciones y documentos son adaptadores puros; los servicios de estado usan signals y suscripciones RxJS. La terminal serializa entrada y drena antes de detenerse; el visor de documentos conserva borradores y versiones ante conflicto. Las pruebas Angular y los pasos BDD se leyeron sin ejecutarlos.
