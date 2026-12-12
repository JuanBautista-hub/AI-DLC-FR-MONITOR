# Estructura y clasificación del código

## Módulos

| Ruta | Clasificación | Responsabilidad |
|---|---|---|
| `server.js`, `server/app.js` | configuración/arranque | Crear y cerrar HTTP; iniciar watcher y agente |
| `server/routes.js` | controlador/handler | Dispatcher central de activos, API, SPA y delegación |
| `server/config.js` | configuración | Rutas, límites, estado de proyecto, extensiones y configuración mutable |
| `server/aidlc.js` | servicio/modelo | Parsear estado, intents, audit, unidades y artefactos |
| `server/project.js` | servicio | Información y navegación del proyecto, cambio de raíz |
| `server/files.js` | servicio/handler | Seguridad de archivos, guardado, backup y entrega raw |
| `server/approvals.js`, `approval-history.js`, `activity.js` | servicio/modelo | Preguntas abiertas, decisiones auditables, actividad y traducción a vistas |
| `server/ai.js` | integración/servicio | Configurar proveedores, construir contexto y streaming/reintentos |
| `server/agent.js` | integración/servicio | Ciclo de vida PTY, buffer, SSE y detección de archivos |
| `server/mcp.js` | adaptador/controlador | MCP Streamable HTTP y herramientas MCP |
| `server/store.js` | repositorio en memoria/eventos | Aprobaciones, notificaciones, SSE y long-poll |
| `server/db.js` | repositorio | Ajustes key-value sobre SQLite o JSON |
| `server/watcher.js` | infraestructura | Observar workspace y sincronizar eventos |
| `server/lib/http.js` | utilidad/middleware | Respuestas, RFC 9457, lectura body y protección de origen |
| `server/lib/fs-utils.js` | utilidad | Lecturas seguras, listados, rutas dentro del root |
| `src/app/**` | UI, modelos, servicios y tests | Frontend Angular organizado por feature: intents, pipeline, approvals, activity, AI, terminal, documentos, proyecto y toast |
| `features/**` | pruebas BDD | Especificaciones `.feature` y steps Cucumber TypeScript |
| `server/**/*.test.js` | pruebas backend | node:test para rutas, servicios y estado |

## Convenciones y patrones

Backend CommonJS con `'use strict'`, funciones y módulos que exportan objetos; acceso a filesystem mediante `fs-utils` en buena parte de dominios, pero acceso directo también existe. Las rutas usan `node:http` sin framework. Angular usa componentes standalone y servicios feature-scoped; tests `.spec.ts`. Los contratos de visualización frontend se expresan en modelos TS en cada feature. El backend tiene declaraciones `.d.ts` parciales consumidas también por BDD.

## Dependencias internas (adyacencia principal)

- `server.js -> server/app.js`
- `server/app.js -> config, fs-utils, routes, watcher, agent`
- `routes -> config, fs-utils, http, aidlc, project, files, store, mcp, approvals, approval-history, activity, ai, agent`
- `aidlc -> config, fs-utils`; `project -> config, fs-utils, aidlc, watcher, db`
- `files -> config, fs-utils, http`; `http -> config`
- `approvals -> config, fs-utils, aidlc, store`; `approval-history -> config, fs-utils, aidlc, approvals`
- `activity -> config, fs-utils, aidlc, store`; `watcher -> config, store, aidlc, approvals, activity`
- `agent -> config, store`; `ai -> config, db, fs-utils`
- `mcp -> config, http, fs-utils, store, aidlc`
- `config -> db`; `db` no depende del resto del dominio.

## Pruebas y activos

Backend tests colocados junto a módulos bajo `server/`; Angular specs adyacentes a cada componente/modelo/servicio; escenarios BDD y step definitions bajo `features/`. HTML/CSS legacy en `public/`, fuentes Tailwind en `web/`, aplicación Angular en `src/`.

`src/app/intents/intent-detail/intent-detail.component.ts` se conserva según su comentario sin utilizar en la vista actual. `features/steps/` mezcla adaptadores puros y llamadas directas al backend con algunas simulaciones de estado; no todos los escenarios ejecutan integración real.
