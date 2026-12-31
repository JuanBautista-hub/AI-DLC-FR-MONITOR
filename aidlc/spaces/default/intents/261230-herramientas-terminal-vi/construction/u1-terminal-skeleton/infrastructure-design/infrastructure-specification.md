# Especificación de infraestructura — Infrastructure Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/tech-stack-decisions.md`, `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/infrastructure-design/infrastructure-design-questions.md` (Q1 = A, Q2 = A, Q3 = A)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` y `architecture.md`

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | Un proceso Node.js local con Express 5 (`dist/server.js` vía `npm start`) que sirve la SPA Angular en `/app/`; sin contenedores, serverless ni VMs | `requirements.md` NFR6 y `team.md ## Deployment`: solo local; Q1 = A de infrastructure-design |
| Networking topology | Solo loopback: `127.0.0.1:5600` (`PORT` configurable); `hostAllowed` limita `Host` a `localhost:<port>`/`127.0.0.1:<port>`; HTTP/1.1 (`node:http`); SSE `/api/events` (retry 3000 ms, heartbeat 25 s); sin ingress/egress externo | `security-design.md`, contrato C1/C2, `architecture.md`; local por diseño |
| Storage strategy | Árbol del repositorio como fuente de verdad: `aidlc/` (U1 solo lectura para contexto/Gates), `src/`, `server/`, `public/`, `dist/`; configuración local del visor en `data/` (SQLite/JSON existente); `localStorage` del navegador solo para último lanzador e historial en `aidlc-viewer:terminal:<space>:<projectKey>`; sin BD, caché ni cola nuevos | Contrato C3, `security-design.md` NFR2.4, `scalability-design.md` NFR5.6 |
| Environments | Un único entorno: máquina de desarrollo local (Windows, Node >= 18, Chrome/Edge). CI efímero de calidad en GitHub Actions (Node 22) sin despliegue | `team.md ## Deployment`, `requirements.md` NFR6; sin staging/producción |
| IaC approach | Ninguna herramienta de IaC (sin CDK/Terraform/CloudFormation): la "infraestructura" se reproduce con `npm start` (`prestart` → `build:css`, `build:app`; `build:server`; `node dist/server.js`) y el árbol de código versionado | Q1 = A; no hay recursos cloud que declarar |
| Resource sizing | Una máquina de desarrollo; proceso Node único con memoria acotada (buffer 400 KB, 10 archivos, 20 comandos en historial, cuerpos 64/256/4 KB); un proceso PTY del sistema (`node-pty`) por sesión | `performance-design.md` NFR5.4, `scalability-design.md` NFR5.6 |
| OS / runtime | Windows local; Node >= 18 (CI Node 22); navegador Chrome/Edge; TypeScript 5.9 compilado a CommonJS para el servidor y Angular 20 para la SPA | `tech-stack-decisions.md` NFR6.1, `technology-stack.md` |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Servidor local Node/Express (`server.ts`, `server/app.ts`) | compute (runtime) | Escucha en `127.0.0.1:5600` (`PORT` configurable); proceso único; sirve `/app/*`, `/api/*`, `/api/events`, `/mcp`, assets de `public/` | Existente; U1 añade rutas/lógica de terminal en `server/routes/terminal-routes.ts` y `server/services/agent.ts` |
| SPA Angular servida en `/app/` | static assets / frontend | Build en `dist/app/browser` (base `/app/`), Tailwind en `public/tailwind.css`; componentes standalone + signals | Existente; U1 evoluciona `src/app/terminal/terminal-view/` |
| `node-pty` (PTY del sistema) | compute (ejecución de shell/agente) | Sesión PTY única; `cols` 2–500, `rows` 1–300; `cmd.exe`/ConPTY o `bash -l` según SO; degradación `available: false` + `ptyError` si no carga | Dependencia nativa existente (`pty-adapter.ts`); dueño funcional U1 (`TerminalSession`) |
| Canal SSE `/api/events` (store existente) | messaging / event channel | Una conexión compartida por space (`SharedEventStream`), snapshot inicial, `retry: 3000`, heartbeat `: ping` cada 25 s; eventos `agent` (data/state/files/edited), `change`, `sync`, `approval`, `decision`, `notify` | Existente; U1 publica `agent`/data y refresca con `agent`/`change` |
| Configuración local `data/` | config store | SQLite (`viewer.db`) o JSON (`viewer.json`) para configuración local del visor | Existente; U1 no lo modifica |
| `localStorage` del navegador | client-side preference store | Clave `aidlc-viewer:terminal:<space>:<projectKey>`; último lanzador e historial (máx. 20); degradación explícita | Dueño U1 (`TerminalPreferencesStore`); namespace propio sin colisión con `aidlc-viewer:space`, `aidlc-viewer:unsaved-draft` ni bookmarks |
| Árbol `aidlc/` | file storage (solo lectura para U1) | `aidlc-state.md`, cursor `active-intent`, artefactos de etapa; lecturas confinadas a la raíz del proyecto | Fuente de verdad AI-DLC; `TerminalContextProvider` solo lee |
| Base de datos / caché / cola / CDN / DNS / balanceador | — | No se provisiona ninguno | Q1 = A: infraestructura solo local; no aplican a herramienta local de un usuario |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Proceso Node/Express local y SPA servida en `/app/` | Visor existente (infraestructura base del repo) | U1, U2, U3, U4 (mismo proceso y mismo repositorio) | HTTP loopback `127.0.0.1`; escrituras con `trustedLocal` o `sameOrigin` + `x-viewer-token`; lecturas `sameOrigin` |
| Canal SSE `/api/events` y `store` (publicación de eventos `agent`/`change`) | Visor existente (compartido) | U1 (`TerminalApiClient` vía `SharedEventStream`), U2, U3 | `sameOrigin`; una conexión `EventSource` por space compartida; sin replay |
| Árbol `aidlc/` (estado, intents, artefactos) | Fuente de verdad AI-DLC / workflow | U1 (solo lectura), resto de etapas del workflow | Lecturas confinadas a la raíz del proyecto; U1 nunca escribe |
| Configuración local `data/` (SQLite/JSON) | Visor existente | Resto del visor; U1 no accede | Proceso local |
| `localStorage` del origen del visor | U1 para el namespace `aidlc-viewer:terminal:*` | U2/U3 consumen a través de `TerminalPreferencesStore` | Namespace propio; claves de otras vistas intactas |
| `SelectedDocumentService`/Router hacia `/api/file` | Visor existente | U2/U3 (apertura de artefactos/rutas); U1 no lo modifica | Contrato existente del visor |

## Alternativas consideradas

| Alternativa | Decisión | Motivo |
|---|---|---|
| Contenedor Docker local para empaquetar la herramienta | Descartada | Fuera de alcance (`scope-document.md`, NFR6) y sin necesidad para ejecución local con `npm start`; Q1 = A |
| Infraestructura cloud (CDK/Terraform, contenedores gestionados, APM) | Descartada | La herramienta es local y de un usuario; no hay requisitos de nube ni despliegue; Q1/Q3 = A |
| Base de datos o cola para sesión/historial | Descartada | La sesión vive en memoria del proceso y el historial en `localStorage`; persistir salida queda prohibido (NFR2.4) |
