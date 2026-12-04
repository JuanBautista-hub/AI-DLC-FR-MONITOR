# Code Structure — aidlc-viewer

## Organización de paquetes y módulos

El repositorio es un único paquete npm (`aidlc-viewer`) sin workspaces ni submódulos. Se organiza en tres raíces:

```
./
├── server.js                 # entrada: require('./server/app').start()
├── server/                   # backend Node.js (CommonJS)
│   ├── app.js                # creación y arranque del servidor HTTP
│   ├── config.js             # configuración central y estado mutable
│   ├── routes.js             # enrutador HTTP y estáticos
│   ├── aidlc.js              # dominio AI-DLC (intents, estado, audit, etapas)
│   ├── project.js            # escaneo de arquitectura/tecnologías y raíz
│   ├── files.js              # edición .md y entrega raw
│   ├── approvals.js          # recolección de aprobaciones del motor
│   ├── activity.js           # toasts desde eventos del audit
│   ├── watcher.js            # fs.watch + debounce
│   ├── store.js              # aprobaciones, notificaciones y SSE en memoria
│   ├── db.js                 # persistencia clave-valor (SQLite/JSON)
│   ├── mcp.js                # servidor MCP Streamable HTTP
│   ├── ai.js                 # pasarela multi-proveedor de IA
│   ├── agent.js              # terminal PTY
│   └── lib/
│       ├── fs-utils.js       # utilidades de sistema de archivos y rutas seguras
│       └── http.js           # respuesta, lectura de cuerpo y checks de origen
├── public/                   # UI servida
│   ├── index.html            # aplicación principal (HTML + JS en línea)
│   ├── viewer.html           # visor de documento a pantalla completa
│   └── tailwind.css          # CSS compilado (generado)
└── web/
    └── tailwind.css          # fuente de estilos y tokens Tailwind
```

## Clasificación de archivos

| Archivo | Categoría | Responsabilidad |
|---|---|---|
| `server.js` | Configuration/Bootstrap | Arranque mínimo; delega en `server/app.js`. |
| `server/app.js` | Configuration | Crea el servidor HTTP, escucha, arranca/detiene watcher y agente. |
| `server/config.js` | Configuration | Rutas, puerto, límites, extensiones, token y constantes de dominio; resuelve la raíz inicial. |
| `server/routes.js` | Controller/Handler | Enrutamiento, estáticos, validación ad hoc y delegación a dominios. |
| `server/lib/http.js` | Utility/Helper | `send`, `readBody`, `sameOrigin`, `trustedLocal`, `hostAllowed`. |
| `server/lib/fs-utils.js` | Utility/Helper | Lectura tolerante, listado, conteo, `resolveSafe`, `expandPath`. |
| `server/aidlc.js` | Service/UseCase | Parsea estado, audit, unidades y etapas; deriva actividad real. |
| `server/project.js` | Service/UseCase | Escanea `package.json`/`src/`, lista raíces y cambia el proyecto. |
| `server/files.js` | Service/UseCase | Reglas de edición, guardado con backup y entrega raw con CSP. |
| `server/approvals.js` | Service/UseCase | Recolecta plan approvals, preguntas abiertas y estados `awaiting`. |
| `server/activity.js` | Service/UseCase | Convierte eventos del audit en notificaciones. |
| `server/watcher.js` | Middleware/Infra | Observa raíz, space y ledger; debounce y reinicio. |
| `server/store.js` | Service/State | Map de aprobaciones, cola de notificaciones y suscriptores SSE. |
| `server/db.js` | Repository/DAO | Almacén clave-valor con backend SQLite o JSON. |
| `server/mcp.js` | Controller/Adapter | Herramientas MCP y transporte Streamable HTTP. |
| `server/ai.js` | Service/Adapter | Configuración de proveedores, selección de documentos y streaming. |
| `server/agent.js` | Service/Adapter | Ciclo de vida del PTY, búfer y detección de archivos. |
| `public/index.html` | Static/Asset + UI | Estructura, estilos de componentes y lógica de la SPA. |
| `public/viewer.html` | Static/Asset + UI | Vista de documento en pestaña independiente. |
| `web/tailwind.css` | Static/Asset | Tokens de tema claro/oscuro y clases de componentes. |

No hay archivos de modelo/entidad, migraciones, middleware framework ni tests.

## Patrones de código

- **CommonJS**: todos los módulos usan `require`/`module.exports` y `'use strict'`.
- **Módulos por responsabilidad**: funciones exportadas en un objeto; estado de módulo como singleton (`store`, `agent`, `watcher`, `config`).
- **Factories internas**: `createSqliteStore`/`createJsonStore` devuelven la misma interfaz.
- **Funciones pequeñas y utilidades tolerantes**: `readText`, `statSafe`, `listDir` devuelven `null`/`[]` en vez de lanzar.
- **Fábrica de elementos DOM**: `h(tag, attrs, ...kids)` en la UI; renderizado imperativo sin framework.
- **Parsers manuales**: `parseState`, `parseAudit`, `parseUnitTable` recorren Markdown línea a línea con regex.
- **Adaptadores de proveedor**: `streamOpenAI`, `streamGemini`, `streamAnthropic` comparten `emit`/`signal`.
- **Reintentos con espera exponencial**: `fetchWithRetry` respeta `Retry-After` y errores transitorios.
- **Degradación grácil**: `try/catch` en la carga de módulos opcionales y en operaciones de disco.
- **Idioma**: comentarios, mensajes de error y textos de UI en español; identificadores y claves en inglés/semi-inglés.

## Grafo de dependencias internas

```mermaid
flowchart TD
  server["server.js"] --> app["server/app.js"]
  app --> config["config.js"]
  app --> routes["routes.js"]
  app --> watcher["watcher.js"]
  app --> agent["agent.js"]
  routes --> config
  routes --> fsutils["lib/fs-utils.js"]
  routes --> http["lib/http.js"]
  routes --> aidlc["aidlc.js"]
  routes --> project["project.js"]
  routes --> files["files.js"]
  routes --> store["store.js"]
  routes --> mcp["mcp.js"]
  routes --> approvals["approvals.js"]
  routes --> ai["ai.js"]
  routes --> agent
  aidlc --> config
  aidlc --> fsutils
  project --> config
  project --> fsutils
  project --> aidlc
  project --> watcher
  project --> db["db.js"]
  files --> config
  files --> fsutils
  files --> http
  approvals --> config
  approvals --> fsutils
  approvals --> aidlc
  approvals --> store
  activity --> config
  activity --> fsutils
  activity --> aidlc
  activity --> store
  watcher --> config
  watcher --> store
  watcher --> aidlc
  watcher --> approvals
  watcher --> activity
  mcp --> config
  mcp --> http
  mcp --> fsutils
  mcp --> store
  mcp --> aidlc
  ai --> config
  ai --> db
  ai --> fsutils
  agent --> config
  agent --> store
  config --> db
```

**Texto de respaldo**: `app` compone enrutador, watcher y agente. El enrutador es el mayor consumidor de dominios. `aidlc` y `project` dependen de `fs-utils`; `approvals` y `activity` dependen de `aidlc` y publican en `store`. El watcher coordina `approvals` y `activity`. `config` depende de `db` para el estado guardado del proyecto; `ai` y `project` también usan `db`.

## Convenciones observadas

- Un módulo = una responsabilidad; exports al final.
- Rutas y nombres de archivo en `kebab-case`/`snake_case`; variables y funciones en `camelCase`.
- Constantes de configuración centralizadas en `config` (excepto límites locales de `ai.js` y `agent.js`).
- Errores HTTP con `{ error: string }` y códigos 400/403/404/409/500.
- La UI evita dependencias de build: JavaScript clásico, `EventSource`, `fetch` y carga dinámica de vendor.
