# Business Overview

## Actualización focalizada — herramientas-terminal-vi (2026-12-30)

`/app/terminal` es la vista operativa del visor para revisar archivos del proyecto, editar borradores y operar la terminal del agente. El escaneo focalizado del 2026-12-30 releyó la vista Angular, el componente de terminal del agente, el servicio de transporte SSE, los contratos de `/api/agent/*` y `/api/agent/file`, la allowlist del flujo CLI y los escenarios BDD de terminal.

Estado actual comprobado en código:

- **Lanzadores**: el selector de inicio (`src/app/terminal/terminal-view/terminal-launchers.ts`) es una lista estática de interfaz con `opencode`, `claude`, `kiro-cli` y `Otro (solo terminal)` (comando vacío). El backend `/api/agent/start` no valida una allowlist: `server/routes/terminal-routes.ts:58` pasa el cuerpo directamente a `agent.start`, y `server/services/agent.ts:222,262-269` acepta `command` como texto libre y lo inyecta en el shell tras 400 ms. El catálogo allowlisted de `server/services/command-catalog.ts` sirve a los runners de `/aidlc` (flujo CLI), no al arranque del PTY.
- **Terminal del agente**: `AgentTerminalComponent` (~882 líneas) monta `@xterm/xterm` con `FitAddon`, carga estado y buffer desde `GET /api/agent`, escucha eventos SSE `agent` y ofrece comandos rápidos, arrastre, resize, maximizar/minimizar y Picture-in-Picture. La búsqueda, enlaces de rutas y exportación de buffer en xterm no están implementados (solo se declaran `@xterm/xterm` y `@xterm/addon-fit`).
- **Persistencia local**: en terminal, `localStorage` solo guarda el borrador sin guardar (`aidlc-viewer:unsaved-draft`) y, en `ViewerDataService`, el space activo (`aidlc-viewer.space`). No hay historial de comandos ni último launcher persistido.
- **Contexto y aviso de espera**: el header de Terminal muestra título, accesos a terminal del agente, selector de terminal externa y (en el visor de archivos) un popover de contexto AI-DLC del archivo abierto (`intent/fase/etapa/unidad/bolt`). No hay chips de Gate dinámicos, botón "Revisar artefacto" ni aviso de "esperando tu respuesta".
- **Estado del sistema**: no hay endpoint ni componente que exponga CPU/RAM mediante el módulo `os`; `server/routes/terminal-routes.ts` solo devuelve `info`, `buffer` y `files`.
- **Archivos y edición**: `TerminalViewComponent` (~2146 líneas) concentra árbol de archivos del intent, búsqueda/filtro, pestañas, edición con borradores, detección de conflictos, vista previa de Markdown/HTML/tabla/PDF/imagen/código, resaltado Mermaid, referencias relativas y acciones con IA. El backend `terminal-files.ts` aplica confinamiento de rutas, rechazo de symlinks, `O_NOFOLLOW`, hash de versión y escritura atómica.
- **SSE**: `SharedEventStream` (`src/app/intents/services/shared-event-stream.ts`) mantiene **una** conexión EventSource por propietario/space, la comparte entre consumidores y la cierra al salir el último. `ViewerDataService.subscribeEvents()` delega en esa instancia; esto sustituye la afirmación histórica de una conexión por suscriptor.
- **Pruebas**: existen specs unitarios de `TerminalViewComponent`, `AgentTerminalComponent`, `TerminalAgentsComponent`, modelos de archivo, lanzadores y comandos rápidos; specs de `SharedEventStream`, `ViewerDataService` y `ViewerStateService`; y escenarios BDD `rediseno-terminal.feature`, `archivo-terminal.feature`, `retorno-terminal.feature` y `windows-terminal.feature`. No hay configuración ni dependencias de Playwright E2E en `package.json`.

El detalle de brechas frente al intent activo (`allowlist` en `/api/agent/start`, chip CPU/RAM, contexto AI-DLC en header, aviso de espera, herramientas xterm, historial/último launcher, E2E Playwright) está en `code-quality-assessment.md`; la cobertura vigente, en `reverse-engineering-timestamp.md`.

## Contexto previo preservado — retorno-terminal (2026-12-29)

El recorrido reportado entonces fue `/app/terminal → /app/intents → /app/terminal`: al regresar no llegaban datos. Se inspeccionó estáticamente el ciclo de navegación y transporte, sin reproducir ni cambiar la aplicación. La continuidad esperada abarca archivos, árbol del intent, actividad histórica, aprobaciones y sesión PTY; no implica reiniciar el proceso al cambiar de pestaña.

El área actual sí contiene recordatorios y renderizado Mermaid Angular, además de rutas `live`, `codekb`, `design` y terminal de agente embebida (`src/app/app.routes.ts:4-64`, `terminal-view.component.ts:193-195,946-952`). El hallazgo histórico H1 (una conexión SSE por suscriptor) quedó sustituido por `SharedEventStream`, que multiplexa una conexión por propietario/space.

## Contexto histórico preservado (2026-12-17)

La prosa siguiente procede del escaneo del 2026-12-17. Fuera del foco actual no se revalida; sus recuentos y referencias al entonces intent activo son históricos.

## Domain and Purpose

`aidlc-viewer` (título de proyecto `AI-DLC-FR-MONITOR`) es una herramienta local de observabilidad para espacios de trabajo **AI-DLC**. Se ejecuta en la máquina del desarrollador (`127.0.0.1:5600`, puerto configurable con `PORT`) y ofrece una interfaz web para inspeccionar el estado de un proyecto gestionado con AI-DLC: espacios, intents, fases, etapas, unidades, artefactos, auditoría y aprobaciones del motor.

El propósito es doble:

- **Visor de solo lectura** de la estructura AI-DLC (`aidlc/` es la fuente de verdad en el sistema de archivos): qué intent está activo, en qué etapa y fase está, qué artefactos ha producido cada etapa, qué eventos registra la auditoría y qué aprobaciones están pendientes o ya se decidieron.
- **Monitor operativo** con edición opcional de artefactos `.md` no protegidos, actualización en vivo por SSE (sin polling), lanzamiento de terminal PTY sobre el proyecto, panel del asistente IA y servidor MCP para que agentes/clientes locales interactúen con el visor.

## Key Functionality

- **Intents y pipeline**: lista de intents con progreso por etapa (reconciliando `aidlc-state.md` con el audit), detalle por fases/etapas, timeline con métricas de tiempo y archivo más reciente, y listado de artefactos por etapa.
- **Visor de documentos**: renderizado Markdown escapado, JSON con formato, tablas CSV/TSV, imágenes, HTML en iframe con `sandbox`, y código fuente con resaltado ligero y zoom.
- **Workspace de artefactos**: índice H1–H6, filtros de tareas pendientes e invariantes (`<!-- INVARIANT: ... -->`), acciones por bloque (editar, preguntar IA, resumir, verificar invariantes), edición con borradores y control optimista de versión (`baseMtime`), vista Raw/Previa y comparación de versiones Git (diff).
- **Aprobaciones**: pendientes del motor AI-DLC (plan approvals, preguntas abiertas, etapas en espera) en ámbito de workspace, e historial durable de decisiones derivado del audit de todos los intents, paginado.
- **Actividad y avisos**: feed del audit del intent activo y toasts por eventos notables (aprobaciones, preguntas, revisiones, etapas completadas).
- **Asistente IA**: configuración de proveedor/modelo/clave, análisis con streaming SSE, selección manual de documentos, recuperación local de contexto del proyecto (intent activo + CodeKB) y acciones rápidas por bloque/sección. Proveedores soportados: OpenAI, Google Gemini, Anthropic, DeepSeek, MiniMax, Groq, OpenRouter, Ollama y compatible OpenAI personalizado.
- **Terminal y archivos editados**: sesión PTY en el navegador (xterm), detección de archivos mencionados en la salida, lista de archivos editados por la sesión y por Git, visor/editor de archivos con vista previa binaria (PDF/imágenes), lanzamiento de Windows Terminal en el proyecto activo y comandos rápidos de AI-DLC.
- **Selección de proyecto**: explorador de carpetas para cambiar en caliente la raíz AI-DLC/proyecto activo (persistida en la base local).
- **Integración MCP**: servidor Streamable HTTP en `/mcp` con herramientas para notificaciones, solicitar/listar/resolver aprobaciones, listar/obtener intents y leer archivos de `aidlc/`.
- **UI heredada**: páginas vanilla `public/index.html` y `public/viewer.html` mantenidas por compatibilidad (`/legacy`, `/view`, `/viewer.html`).

## Users and Stakeholders

- Desarrolladores y operadores que trabajan con AI-DLC en local y necesitan seguir el estado del workflow, revisar artefactos y decidir aprobaciones sin abrir archivos manualmente.
- Agentes locales (por ejemplo opencode) que usan el visor como panel de observabilidad y como servidor MCP; el plugin `scripts/terminal-edits.mjs` notifica ediciones de archivo desde procesos lanzados en la terminal del visor.

## Constraints and Operating Context

- **Modelo local**: solo ejecución local en desarrollo; sin contenedores, staging ni producción. `npm start` compila Tailwind y Angular (`prestart`), compila el servidor y arranca `dist/server.js` en `127.0.0.1`.
- **Fuente de verdad**: el árbol de archivos AI-DLC (`aidlc/`). El servidor solo persiste estado local del visor (configuración de proyecto, configuración/secretos de IA, aprobaciones locales y preferencias) en `data/` mediante SQLite nativo (`node:sqlite`) o un almacén JSON de respaldo.
- **Protecciones**: `aidlc-state.md`, `memory.md` y los directorios `audit/` no son editables desde el visor; las rutas se confinan a la raíz AI-DLC con rechazo de symlinks, rutas absolutas y segmentos ocultos; escritura con token de sesión y copia de seguridad previa.
- **Estado relevante para el intent activo (`herramientas-terminal-vi`)**: el visor es una app Angular 20 standalone con rutas `/intents`, `/pipeline`, `/document`, `/workspace`, `/activity`, `/approvals`, `/project` y `/terminal`, con vistas adicionales de Pre-Construction/Mermaid y terminal de agente embebida. Las mejoras solicitadas para `/app/terminal` (allowlist backend de lanzadores, chip CPU/RAM, contexto AI-DLC en header, aviso de espera, herramientas xterm, historial/último launcher y E2E Playwright) no están implementadas todavía; el estado base y las pruebas actuales se detallan en `code-quality-assessment.md`.
