# Dependencies — aidlc-viewer

## Dependencias externas de ejecución

| Paquete | Versión | Propósito | Acoplamiento | Notas / riesgo |
|---|---|---|---|---|
| `@fortawesome/fontawesome-free` | 7.3.1 | Iconos de la UI | Bajo (CSS/fuentes) | Servido localmente por el enrutador. |
| `@modelcontextprotocol/sdk` | 1.32.2 | Servidor MCP | Alto | Se importa con `import()` dinámico; si falla, `/mcp` falla pero el resto sigue. |
| `@xterm/xterm` | 5.5.0 | Terminal web | Medio | Cargado desde `/vendor/xterm/`. |
| `@xterm/addon-fit` | 0.10.0 | Ajuste del terminal | Medio | Depende de xterm. |
| `mermaid` | 12.4.1 | Diagramas | Medio | Carga diferida; si no está instalado, `/vendor/mermaid.js` devuelve 404. |
| `node-pty` | 1.1.0 | PTY del agente | Bajo-opcional | Nativo; su ausencia desactiva el terminal (`available: false`). |

## Dependencias externas de desarrollo

| Paquete | Versión | Propósito | Notas |
|---|---|---|---|
| `tailwindcss` | 4.3.5 | Motor de estilos | Solo build. |
| `@tailwindcss/cli` | 4.3.5 | Compilador CSS | Solo build. |

## Dependencias de plataforma (Node.js)

- `node:http`, `node:fs`, `node:path`, `node:os`, `node:crypto`, `node:child_process`.
- `node:sqlite` (`DatabaseSync`) — opcional/experimental; su ausencia activa el respaldo JSON.
- Globales modernas: `fetch`, `AbortController`, `TextDecoder`, `crypto.randomUUID` (requiere Node ≥18 o polyfill del runtime).

## Dependencias internas entre módulos

```mermaid
flowchart LR
  app["app.js"] --> routes["routes.js"]
  app --> config["config.js"]
  app --> watcher["watcher.js"]
  app --> agent["agent.js"]
  routes --> aidlc["aidlc.js"]
  routes --> project["project.js"]
  routes --> files["files.js"]
  routes --> approvals["approvals.js"]
  routes --> store["store.js"]
  routes --> mcp["mcp.js"]
  routes --> ai["ai.js"]
  routes --> http["lib/http.js"]
  routes --> fsutils["lib/fs-utils.js"]
  aidlc --> fsutils
  aidlc --> config
  project --> aidlc
  project --> watcher
  project --> db["db.js"]
  files --> fsutils
  files --> http
  approvals --> aidlc
  approvals --> store
  activity["activity.js"] --> aidlc
  activity --> store
  watcher --> approvals
  watcher --> activity
  watcher --> store
  mcp --> store
  mcp --> aidlc
  mcp --> fsutils
  ai --> db
  ai --> fsutils
  ai --> config
  agent --> store
  agent --> config
  config --> db
```

**Texto de respaldo**: el enrutador concentra las dependencias de entrada. `aidlc` y `project` forman el núcleo de lectura (con `fs-utils` y `db`). `approvals` y `activity` dependen de `aidlc` y escriben en `store`; `watcher` los coordina. `mcp` usa el store y el lector; `ai` usa el store persistente; `agent` usa el store para SSE.

## Acoplamientos y riesgos

| Acoplamiento | Descripción | Mitigación actual |
|---|---|---|
| Formato del workspace AI-DLC | Parsers frágiles sobre Markdown (`aidlc-state.md`, `audit/*.md`, `unit-of-work.md`) | Regex tolerantes y valores por defecto; riesgo de romperse si cambia el formato |
| `config` global | Todos los módulos leen el mismo objeto mutable | Cambio de raíz controlado en `applyProjectRoot`; no hay inyección para tests |
| SDK MCP | Import dinámico y API de transporte | `loadSdk` memoriza la promesa; errores se propagan al handler |
| Proveedores IA | Catálogo y formatos hardcodeados en `ai.js` | Tres estilos normalizados y reintentos; añadir un proveedor requiere editar código |
| `node-pty` / `node:sqlite` | Módulos nativos/experimentales | Carga tolerante y respaldo |
| Rutas de vendor | El enrutador conoce rutas internas de paquetes (`mermaid/dist`, `@xterm/...`) | Actualizar un paquete puede romper rutas |

## Dependencias circulares

No se detectaron ciclos directos entre módulos. `config` depende de `db`, y `project`/`ai` dependen de `db`; `project` importa `watcher` y `watcher` importa `aidlc` y `store`, sin volver a `project`. `routes` importa todos los dominios, pero ningún dominio importa `routes` (evita el ciclo).
