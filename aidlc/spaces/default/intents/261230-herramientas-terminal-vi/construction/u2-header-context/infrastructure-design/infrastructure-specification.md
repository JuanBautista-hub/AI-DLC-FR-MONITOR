# Especificación de infraestructura — Infrastructure Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/performance-design.md` (NFR5.1–NFR5.4: derivación, red, ancho)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/security-design.md` (NFR2.1–NFR2.7: confinamiento, navegación, comandos, salida segura)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/logical-components.md` (componentes lógicos, fronteras y recursos compartidos)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (catálogo de componentes y dependencias externas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (flujos F1–F6 y límites de U2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2, C3, C4, C6; contrato existente del visor)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (pila y configuración de build existentes)

## Contexto

U2 es una unidad de UI sobre la aplicación local existente (un proceso Node/Express en `127.0.0.1:5600` que sirve la SPA Angular en `/app/` y el visor en `/workspace`). **No añade servicios de infraestructura, despliegue, contenedores, cloud, IaC ni recursos gestionados**: su única superficie nueva es código Angular en `src/app/terminal/terminal-view/` y el cambio aditivo mínimo en `WorkspaceViewComponent.returnToList()` (visor existente). La infraestructura base ya está definida en el repositorio y en U1; esta especificación mapea lo que U2 reutiliza y confirma que no requiere recursos nuevos.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | Un único proceso Node.js local con Express 5 (`dist/server.js` vía `npm start`) que sirve la SPA Angular en `/app/`; sin contenedores, serverless ni VMs nuevas | `requirements.md` NFR6 y `team.md ## Deployment`: solo local; U2 es UI y no cambia el proceso de servidor |
| Networking topology | Solo loopback `127.0.0.1:5600` (`PORT` configurable), HTTP/1.1 (`node:http`); U2 no añade endpoints, conexiones ni egress: reutiliza `GET /api/agent`, `POST /api/agent/input` y el SSE compartido `/api/events` de U1; la navegación interna es Router a `/workspace` y el visor lee por `/api/file` | `security-design.md`, contratos C1/C2/C3; local por diseño; U2 no introduce tráfico de red nuevo |
| Storage strategy | Sin almacenamiento nuevo de U2: el árbol del repositorio (`aidlc/`, `src/`, `server/`, `public/`, `dist/`) sigue siendo la fuente de verdad; `localStorage` del navegador solo se usa a través de `TerminalPreferencesStore` (U1) con la clave `aidlc-viewer:terminal:<space>:<projectKey>` (historial de 20 comandos); el artefacto del Gate lo lee el visor desde `/api/file` (solo lectura); sin BD, caché ni cola | Contrato C3, `security-design.md` NFR2.3; U2 no persiste datos propios |
| Environments | Un único entorno: máquina de desarrollo local (Windows, Node >= 18, Chrome/Edge). CI efímero de calidad en GitHub Actions (Node 22) sin etapas de despliegue | `team.md ## Deployment`, `requirements.md` NFR6; sin staging/producción |
| IaC approach | Ninguna herramienta de IaC (sin CDK/Terraform/CloudFormation): la aplicación se reproduce con `npm start` (`prestart` → `build:css`, `build:app`; `build:server`; `node dist/server.js`) y el árbol de código versionado; U2 no añade archivos de infraestructura ni configuración de build | No hay recursos cloud que declarar; U2 solo añade código fuente Angular y su allowlist en el visor |
| Resource sizing | Una máquina de desarrollo; el bundle Angular crece con componentes standalone pequeños (sin dependencias runtime nuevas); en el cliente U2 añade un único `ResizeObserver` sobre la ventana de terminal, sin temporizadores ni conexiones propias; memoria/CPU del servidor sin cambios | `performance-design.md` NFR5.1–NFR5.4; `tech-stack-decisions.md` NFR6.2 |
| OS / runtime | Windows local; Node >= 18 (CI Node 22); navegador Chrome/Edge; TypeScript 5.9 y Angular 20 standalone + signals; Tailwind 4 y Font Awesome local | `technology-stack.md`; `requirements.md` NFR6 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Servidor local Node/Express (`server.ts`, `server/app.ts`) | compute (runtime) | Escucha en `127.0.0.1:5600` (`PORT` configurable); sirve `/app/*`, `/api/*`, `/api/events`, `/mcp`, assets de `public/` | Existente; **U2 no modifica servidor, rutas ni endpoints** |
| SPA Angular servida en `/app/` | static assets / frontend | Build en `dist/app/browser` (base `/app/`), Tailwind en `public/tailwind.css`; componentes standalone + signals; `strict: true` y `strictTemplates` | Existente; U2 añade los componentes de `frontend-components.md` en `src/app/terminal/terminal-view/` y el cambio aditivo mínimo en `WorkspaceViewComponent.returnToList()` (visor) |
| `TerminalApiClient` + `SharedEventStream` (cliente, U1) | client service / SSE consumer | Una conexión SSE compartida por space; `GET /api/agent`, `POST /api/agent/input`; `auditTime(150)` y dedupe en vuelo | Reutilizado por U2 sin modificar su contrato; U2 no crea `EventSource` ni peticiones nuevas |
| Canal SSE `/api/events` (store existente) | messaging / event channel | `retry: 3000`, heartbeat 25 s, eventos `agent`/`change`/`sync`/`approval`/`decision`/`notify` | Existente; U2 no publica ni añade eventos; solo consume el refresco de `agent`/`change` a través de U1 |
| `node-pty` (PTY del sistema) | compute (ejecución de shell/agente) | Sesión PTY única; `cols` 2–500, `rows` 1–300; degradación `available: false` + `ptyError` | Existente y propiedad funcional de U1; U2 solo envía literales fijos de comandos rápidos por el pipeline existente de U1 |
| `localStorage` del navegador | client-side preference store | Clave `aidlc-viewer:terminal:<space>:<projectKey>`; historial de comandos (máx. 20, más reciente primero); degradación explícita | Dueño U1 (`TerminalPreferencesStore`); U2 no accede directamente, solo registra comandos enviados a través de U1 |
| `SelectedDocumentService` + Router + `/api/file` (visor) | visor de artefactos existente | Navegación a `/workspace?path=…&returnTo=/terminal`; lectura confinada `GET /api/file` (sin cambios); el visor muestra sus propios errores de lectura | U2 consume la integración existente; añade de forma aditiva la allowlist `returnTo=/terminal` en `WorkspaceViewComponent.returnToList()` |
| Árbol `aidlc/` | file storage (solo lectura para U2) | Estado, intents y artefactos; U2 no lee archivos directamente (recibe `AgentState` de U1) | Fuente de verdad AI-DLC; `TerminalContextProvider` (U1) es el único lector de `aidlc-state.md` |
| Base de datos / caché / cola / CDN / DNS / balanceador | — | No se provisiona ninguno | U2 es UI local; no aplican |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Proceso Node/Express local y SPA servida en `/app/` | Visor existente (infraestructura base del repo) | U1, U2, U3, U4 (mismo proceso y mismo repositorio) | HTTP loopback `127.0.0.1`; lecturas `sameOrigin`; escrituras `trustedLocal` o `sameOrigin` + `x-viewer-token` |
| Canal SSE `/api/events` y `store` (publicación de eventos `agent`/`change`) | Visor existente (compartido) | U1 (`TerminalApiClient` vía `SharedEventStream`), U2, U3 | `sameOrigin`; una conexión `EventSource` por space compartida; sin replay; U2 no añade conexiones |
| `TerminalApiClient`, `TerminalFeedback`, `TerminalXtermArea`, `TerminalPreferencesStore` y modelos de U1 | U1 | U2 (consume y amplía de forma aditiva `TerminalErrorType`/`actionLabel()` con `state-load`/`metrics-load`), U3 (extiende) | Contratos C3/C4; U2 no redefine los contratos base ni añade llamadas fuera de su API |
| `localStorage` del origen del visor (namespace `aidlc-viewer:terminal:*`) | U1 (`TerminalPreferencesStore`) | U2/U3 consumen a través del store de U1 | Namespace propio; claves de otras vistas intactas; U2 sin acceso directo |
| `SelectedDocumentService` / Router `/workspace` / `GET /api/file` | Visor existente | U2 (apertura del artefacto del Gate), U3 (apertura de rutas de proyecto) | Contrato existente del visor; U2 añade solo la allowlist `returnTo=/terminal` en `WorkspaceViewComponent.returnToList()`; `/api/file` sin cambios |
| Árbol `aidlc/` (estado, intents, artefactos) | Fuente de verdad AI-DLC / workflow | U1 (solo lectura vía `TerminalContextProvider`), resto de etapas del workflow; U2 indirectamente vía `AgentState` | Lecturas confinadas a la raíz del proyecto; U2 nunca escribe ni lee directamente |
| `data/` (configuración local del visor: SQLite/JSON) | Visor existente | Resto del visor; U1/U2 no acceden | Proceso local |

## Alternativas consideradas

| Alternativa | Decisión | Motivo |
|---|---|---|
| Contenedor Docker local o infraestructura cloud para U2 | Descartada | U2 es UI sobre una app local ya ejecutable con `npm start`; `requirements.md` NFR6 y `team.md ## Deployment` fijan solo local, sin contenedores ni cloud |
| Nuevo endpoint o servicio backend para el estado del header | Descartada | El estado ya lo compone U1 en `GET /api/agent`; añadir red/backend vulneraría NFR5.2 y NFR2.4 |
| Almacenamiento propio de U2 (p. ej. `localStorage` para preferencias/avisos) | Descartada | Q3 = A de NFR Requirements: sin persistencia ni telemetría propias; solo el historial de U1 |
| Cambios en el workflow de CI o etapas de despliegue | Descartada | El CI de calidad existente ya cubre lint, formato, BDD, cobertura Angular/servidor y builds; sin despliegue; U2 no añade etapas ni secretos |
| Monitorización externa (APM, logs remotos, trazas) | Descartada | Observabilidad mínima local: estados visibles en la ventana y alertas accesibles; sin telemetría (ver `monitoring-design.md`) |
