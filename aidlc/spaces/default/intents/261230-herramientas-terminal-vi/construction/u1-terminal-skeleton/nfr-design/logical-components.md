# Componentes lógicos — NFR Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` y `rules.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (catálogo de componentes y responsabilidades)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (Q5 = A)

## Propósito

Inventario de componentes lógicos de U1 `u1-terminal-skeleton`, con límites de responsabilidad, dominios de fallo y radio de impacto de los patrones NFR diseñados aquí. Sirve de puente hacia Infrastructure Design: no describe despliegue (la herramienta es un monolito local), sino dónde se aplica cada patrón NFR.

## Componentes lógicos

### Backend (proceso Node/Express local, un solo dominio de fallo)

| Componente lógico | Responsabilidad NFR | Patrón / aislamiento | Dependencias |
|---|---|---|---|
| `TerminalHttpApi` (manejador de `/api/agent*`) | Autorización (`sameOrigin`/`trustedLocal`+token), validación de cuerpos y parámetros, composición de `AgentState`, errores RFC 9457 | Bloque único de entrada; traduce excepciones a `Problem`; `sendFailure` para 5xx | `TerminalSession`, `TerminalLauncherPolicy`, `TerminalContextProvider`, `SystemMetricsProvider`, `lib/http` |
| `TerminalLauncherPolicy` | Fuente única de la allowlist exacta y de la decisión de validación | Módulo puro sin E/S ni estado; fácil de probar en aislamiento | — |
| `TerminalSession` | Sesión PTY única, buffer acotado, throttle de salida, eventos SSE `agent`, revalidación de allowlist, degradación `available=false` | Cierre de estado (`term`, `buffer`, `sessionId`); `sessionId` invalida callbacks tardíos; `stopping` evita dobles paradas | `node-pty` (PtyPort), store SSE, `TerminalLauncherPolicy` |
| `TerminalContextProvider` | Lectura del contexto AI-DLC y Gates del intent activo, resolución y confinamiento del artefacto del Gate | Solo lectura del árbol `aidlc/`; bloque aislado en `GET /api/agent`; nunca lanza al exterior | Árbol `aidlc/` (active-space, active-intent, `aidlc-state.md`, carpetas de etapa) |
| `SystemMetricsProvider` | Muestreo CPU/RAM con el módulo `os` en el ciclo de estado | Bloque aislado; mantiene la muestra de CPU anterior en su cierre; nunca lanza al exterior | módulo `os` |
| `store` (SSE) y `watcher` (existentes) | Canal SSE `/api/events` (snapshot, heartbeat 25 s, retry 3000 ms) y señal `change` | Compartido con el resto del visor; `TerminalSession` y `edit-observer` publican eventos `agent` | Express/HTTP, `fs.watch` |
| `lib/http` (existente) | `sameOrigin`, `trustedLocal`, `hostAllowed`, `readBody`, `send`, `sendProblem`, `sendFailure` | Compartido; no se modifica su contrato | — |

### Frontend (SPA Angular en el navegador local)

| Componente lógico | Responsabilidad NFR | Patrón / aislamiento | Dependencias |
|---|---|---|---|
| `TerminalApiClient` | HTTP `/api/agent*`, normalización de errores (tipos base de C4), suscripción SSE compartida, re-consultas deduplicadas (`auditTime(150)`), temporizador de 5 s, reconexión (Q1 = A) | Adaptador único; sin estado de dominio; tolera fallos de red sin lanzar a la UI | `HttpClient`, `ViewerDataService`/`SharedEventStream`, `TerminalApiClient`↔`TerminalHttpApi` |
| `TerminalPreferencesStore` | Persistencia namespaced de último lanzador e historial, validación y degradación | Hoja, sin DOM; modelos puros probables sin navegador; todo acceso a `localStorage` encapsulado | `localStorage` (tolera ausencia/corrupción/cuota) |
| `TerminalWindow` | Contenedor y dueño de `TerminalUiState` (C3); orquesta los flujos y errores base | Un solo dueño de estado; hijos presentacionales con `input()`/`output()`; sin lógica de allowlist/Gates/métricas | `TerminalApiClient`, `TerminalPreferencesStore`, hijos y `TerminalFeedback` |
| `AgentTerminalHeader` (base) | Cabecera base con `[> Iniciar]` y título `h2`; punto de entrada del arranque | Presentacional; foco inicial del botón | `TerminalWindow` |
| `LauncherMenu` | Menú Iniciar: lanzadores permitidos, último marcador, historial accionable, teclado/ARIA | Presentacional; recibe `launchers`/`lastLauncher`/`history` por `input()`; no renderiza `Elegir lanzador` | `TerminalWindow` |
| `TerminalFeedback` | Alertas inline `role="alert"` con acción y confirmaciones `aria-live="polite"` | Presentacional; emite `retry`; no mueve foco a componentes ajenos | `TerminalWindow` |
| `TerminalXtermArea` (base) | xterm + `FitAddon`; estados `idle`/`loading`/`active`/`error`; escritura de buffer/SSE; `commandSubmitted` | Aislado del PTY (no lo detiene al desmontar); sin persistencia de salida | `@xterm/xterm`, `@xterm/addon-fit`, `TerminalWindow` |
| `SharedEventStream`/`ViewerDataService` (existentes) | Una conexión `EventSource` por space, compartida y sin replay | Compartido con el resto del visor; se reutiliza sin duplicar conexiones | `/api/events` |
| `SelectedDocumentService`/Router (existentes) | Apertura de artefactos/rutas en el visor (consumida por U2/U3) | Contrato existente del visor; U1 no lo modifica | `/api/file` |

## Límites y estrategia de aislamiento

- **Sin microservicios ni fronteras de red internas**: un proceso Node y una SPA local; la frontera de confianza es HTTP en `127.0.0.1:5600`.
- **Aislamiento por proveedor en `GET /api/agent` (Q5 = A)**: `SystemMetricsProvider` y `TerminalContextProvider` se invocan en bloques independientes; un fallo de uno devuelve su valor degradado (`metrics.available=false`/`null`; `contextState=unreadable`/`gateState=unreadable`) y el resto del estado se compone con 200.
- **Estado mutable confinado**: la sesión PTY y su buffer en `TerminalSession`; el estado visual en `TerminalWindow`; las preferencias en `TerminalPreferencesStore`. Ningún módulo accede al almacenamiento de otro.
- **Política pura**: `TerminalLauncherPolicy` no toca el PTY ni el sistema de archivos.
- **Lecturas confinadas**: `TerminalContextProvider` (artefactos de Gate) y el escáner de archivos de `TerminalSession` confinan toda ruta a la raíz del proyecto; ninguna escritura sobre el árbol del intent.

## Dominios de fallo y radio de impacto

| Dominio de fallo | Qué falla | Radio de impacto | Mitigación |
|---|---|---|---|
| Proceso PTY / `node-pty` | La sesión no abre o el proceso muere | Solo la terminal: `available=false`/`running=false`, `501` en `start`, xterm en `error` o `idle` | Degradación explícita y `Reintentar` manual |
| Proveedor de métricas | Lectura de `os` falla o parcial | Solo `metrics` degradado; la UI muestra `CPU n/d` o `CPU/RAM: No disponible` (U2) | Bloque aislado; `available=false`/`null`; estado 200 |
| Proveedor de contexto | `aidlc-state.md` ilegible o sin intent | Solo `context`/`gates`/`gateState` degradados (`u2-header-context` muestra `Gate: error`/`Contexto no disponible`) | Bloque aislado; `unreadable`/`manual`/`no-intent`; estado 200 |
| `localStorage` | Acceso denegado, JSON corrupto o cuota agotada | Solo preferencias/historial vacíos; el menú y el inicio siguen operativos | Lectura tolerante + estado vacío |
| SSE `/api/events` | Caída del stream | Refresco en vivo; la sesión y las peticiones HTTP siguen funcionando | `EventSource` reconecta (retry 3000 ms) + re-consulta en `reconnected` |
| Servidor local | Proceso caído | Todo el visor (herramienta local) | Error de conexión en UI + `Reintentar`; el operador reinicia con `npm start` |

## Recursos compartidos

| Recurso compartido | Consumidores | Control |
|---|---|---|
| Proceso PTY único y su buffer (≤ 400 KB) | `TerminalSession` (dueño), `TerminalHttpApi`, `TerminalXtermArea` (vía HTTP/SSE) | Un solo dueño; `sessionId` monotónico; sin acceso directo desde la UI |
| Conexión SSE por space (`SharedEventStream`) | `TerminalApiClient` y el resto de vistas del visor | Compartida y contada por consumidores; sin `EventSource` propios de terminal |
| Árbol `aidlc/` (lectura) | `TerminalContextProvider`, escáner de archivos | Solo lectura, confinada a la raíz del proyecto |
| `localStorage` del origen | `TerminalPreferencesStore` (U1) junto a otras claves del visor (`aidlc-viewer:space`, `aidlc-viewer:unsaved-draft`, bookmarks) | Namespace propio `aidlc-viewer:terminal:<space>:<projectKey>` sin colisión con esas claves |
| `store` SSE y `watcher` (existentes) | Todo el visor | Contrato existente sin cambios en U1 |

## Trazabilidad de requisitos transversales

| Requisito | Dónde se aplica en el diseño |
|---|---|
| NFR2.1, NFR2.6 | `TerminalLauncherPolicy`, `TerminalHttpApi`, `TerminalSession` |
| NFR2.2, NFR2.3 | `TerminalHttpApi` + `lib/http`; `TerminalApiClient` en el cliente |
| NFR2.4 | `TerminalPreferencesStore` |
| NFR2.5 | `TerminalContextProvider` + escáner de archivos |
| NFR5.1–NFR5.4 | `TerminalSession`, `TerminalApiClient`, `SystemMetricsProvider`, `TerminalXtermArea` |
| NFR5.5, NFR5.6 | `TerminalSession`, `SharedEventStream`, `TerminalPreferencesStore` |
| NFR4.1–NFR4.4, NFR3.1–NFR3.4 | `TerminalWindow`, `TerminalFeedback`, `TerminalXtermArea`, `LauncherMenu`, `AgentTerminalHeader` base |
| NFR4.5–NFR4.7 | `TerminalHttpApi`/`lib/http` (logs), `GET /api/agent` (estado de salud), UI |
