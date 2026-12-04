# Component Inventory — aidlc-viewer

Resumen de componentes y luego ficha de cada uno. Los nombres de los encabezados `##` son los identificadores estables usados por el bloque *Scope of Analysis*.

| Componente | Archivos | Tipo | Depende de |
|---|---|---|---|
| HTTP Server & Router | `server/app.js`, `server/routes.js`, `server/lib/http.js` | Backend | Configuration, Filesystem Utilities, AI-DLC Domain Reader, Project Scanner, File Editor & Raw Server, Shared Store & SSE Hub, Approvals Collector, AI Provider Gateway, Agent PTY Terminal, MCP Server, Filesystem Watcher |
| Configuration | `server/config.js` | Backend | Persistence Store |
| Filesystem Utilities | `server/lib/fs-utils.js` | Backend | Configuration |
| Persistence Store | `server/db.js` | Backend | — (Node `node:sqlite` opcional) |
| AI-DLC Domain Reader | `server/aidlc.js` | Backend | Configuration, Filesystem Utilities |
| Project Scanner | `server/project.js` | Backend | Configuration, Filesystem Utilities, AI-DLC Domain Reader, Filesystem Watcher, Persistence Store |
| File Editor & Raw Server | `server/files.js` | Backend | Configuration, Filesystem Utilities, HTTP Server & Router (`lib/http`) |
| Shared Store & SSE Hub | `server/store.js` | Backend | — (Node `crypto`) |
| Approvals Collector | `server/approvals.js` | Backend | Configuration, Filesystem Utilities, AI-DLC Domain Reader, Shared Store & SSE Hub |
| Activity Notifier | `server/activity.js` | Backend | Configuration, Filesystem Utilities, AI-DLC Domain Reader, Shared Store & SSE Hub |
| Filesystem Watcher | `server/watcher.js` | Backend | Configuration, Shared Store & SSE Hub, AI-DLC Domain Reader, Approvals Collector, Activity Notifier |
| MCP Server | `server/mcp.js` | Backend | Configuration, Filesystem Utilities, HTTP Server & Router (`lib/http`), Shared Store & SSE Hub, AI-DLC Domain Reader |
| AI Provider Gateway | `server/ai.js` | Backend | Configuration, Persistence Store, Filesystem Utilities |
| Agent PTY Terminal | `server/agent.js` | Backend | Configuration, Shared Store & SSE Hub, `node-pty` |
| Web UI | `public/index.html` | Frontend | API HTTP/SSE, xterm.js, mermaid, Font Awesome, Styling & Theme |
| Document Viewer | `public/viewer.html` | Frontend | API HTTP, mermaid, Font Awesome, Styling & Theme |
| Styling & Theme | `web/tailwind.css`, `public/tailwind.css` | Frontend | Tailwind CSS 4 |

## HTTP Server & Router

Crea el servidor HTTP, escucha en loopback, arranca/detiene watcher y agente, y enruta todas las peticiones. Sirve estáticos y vendor, valida origen y token, y delega en los dominios. Responsabilidad crítica: es la única superficie pública del proceso.

## Configuration

Resuelve la raíz AI-DLC y del proyecto (argumento CLI, variables `AIDLC_ROOT`/`PROJECT_ROOT`, estado guardado), define puerto/host, límites de tamaño, extensiones de texto, fases, etapas de unidad, capas y nombres/dirs protegidos. Es un singleton mutable que `applyProjectRoot` reescribe en caliente.

## Filesystem Utilities

Utilidades tolerantes a errores: lectura de texto/binario, comprobaciones de tipo, listado, conteo y recolección recursiva. `resolveSafe` confina rutas a la raíz AI-DLC y rechaza segmentos ocultos; `expandPath` expande `~` y rutas relativas.

## Persistence Store

Almacén clave-valor de configuración global. Usa `node:sqlite` (`DatabaseSync`) cuando está disponible con tabla `settings` y WAL; si no, un archivo JSON con escritura atómica. Expone `get/set/del/keys/backend` y variantes JSON. Silencia solo el `ExperimentalWarning` de SQLite.

## AI-DLC Domain Reader

Núcleo de lectura del workspace AI-DLC: resuelve el space activo, lista intents, parsea `aidlc-state.md` (fases, etapas, estados), `audit/*.md`, `unit-of-work.md` y artefactos de etapa. Deriva la actividad real desde el audit (`deriveLive`), reconcilia el estado declarado y calcula progreso y módulos.

## Project Scanner

Escanea el proyecto de código para la vista de arquitectura: lee `package.json` (backend y `frontend/`), cuenta archivos TS/TSX y specs en `src/`, detecta migraciones, imágenes de `docker-compose.yml`, `.nvmrc`, capas hexagonales y documentos del CodeKB. También lista raíces de disco, navega carpetas y cambia la raíz del proyecto.

## File Editor & Raw Server

Define qué archivos son editables (solo `.md`, no `aidlc-state.md`/`memory.md`, no `audit/`), guarda con copia de seguridad y control de `mtime` (409 si cambió), y sirve imágenes/HTML crudos con CSP `sandbox` sin scripts y tipos permitidos.

## Shared Store & SSE Hub

Estado en memoria compartido entre MCP y UI: `Map` de aprobaciones, cola de notificaciones (máx. 200) y `Set` de suscriptores SSE. Difunde `approval`, `decision`, `notify`, `sync` y `change`; mantiene long-poll para decisiones y sincroniza aprobaciones externas como solo lectura.

## Approvals Collector

Recolecta aprobaciones y preguntas abiertas del motor AI-DLC: `ask-*.json` de plan approval, ledgers `open-questions-<hash>.json` y `stage-questions-<hash>.json`, cruzados con el audit y el estado. Genera documentos de revisión por etapa y publica en el store como `source: aidlc`, solo lectura.

## Activity Notifier

Lee el audit del intent activo y convierte eventos notables (`STAGE_AWAITING_APPROVAL`, `QUESTION_ASKED`, `STAGE_COMPLETED`, etc.) en notificaciones con nivel. Evita duplicados con una clave por tiempo/evento/pregunta/etapa/unidad y limita los toasts por ciclo.

## Filesystem Watcher

Observa solo la raíz (nivel 1, para `active-space`), el space activo (recursivo) y el directorio del ledger de aprobaciones. Aplica debounce (600 ms por defecto), ignora carpetas ruidosas (`.aidlc-sessions`, `.aidlc-engine`, `active-memory`, `node_modules`, etc.) y reinicia al cambiar de space.

## MCP Server

Servidor MCP Streamable HTTP con 9 herramientas. Carga el SDK por `import()` dinámico, mantiene un mapa de transportes por sesión, valida host y token opcional, y traduce cada herramienta a operaciones del store o del lector AI-DLC.

## AI Provider Gateway

Configura proveedores (OpenAI, Gemini, Anthropic, DeepSeek, MiniMax, Groq, OpenRouter, Ollama, custom), guarda claves por proveedor en el store persistente, selecciona y trunca documentos, arma el prompt y hace streaming con reintentos y mensajes de error localizados. Normaliza tres estilos de API.

## Agent PTY Terminal

Gestiona una sesión PTY (`node-pty`) con búfer de 400 KB, flush cada 25 ms y difusión por SSE. Detecta rutas de archivo en la salida (limpiando ANSI), las resuelve dentro de la raíz y las expone para abrir o revisar con IA. En Windows mata el árbol con `taskkill`.

## Web UI

Aplicación de una sola página en JavaScript vanilla: lista y búsqueda de intents, timeline de fases, módulos, feed de actividad, arquitectura, árbol de archivos, panel de etapa con vista/edición, aprobaciones, notificaciones, IA, terminal y configuración. Incluye su propio renderizador Markdown/Mermaid, manejo de tema y conexión SSE.

## Document Viewer

Vista independiente de un documento (`/viewer.html?path=`). Renderiza Markdown (con Mermaid), JSON con resaltado, TSV/CSV como tabla, imágenes y HTML en iframe con `sandbox`. Reutiliza el mismo estilo y lógica de render que la UI principal.

## Styling & Theme

Fuente Tailwind CSS 4 con tokens de color claros/oscuros (`@theme`, `.dark`), alias históricos y clases de componentes (header, tarjetas, timeline, árbol, modales, IA, terminal, Markdown). `public/tailwind.css` es el artefacto compilado y minificado que se sirve.
