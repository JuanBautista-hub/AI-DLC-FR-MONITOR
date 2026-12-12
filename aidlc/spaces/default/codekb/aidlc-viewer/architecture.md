# Arquitectura del sistema

## Vista general

Aplicación local monolítica Node.js más frontend Angular compilado y servido desde el mismo proceso HTTP. `server.js` delega el arranque en `server/app.js`; este crea el servidor, inicializa watchers y administra el cierre. `server/routes.js` enruta API, activos, aplicación y MCP a módulos funcionales. El backend comparte configuración y un almacén local; el frontend Angular consume endpoints HTTP y SSE. Se mantienen páginas estáticas antiguas además de la app Angular.

## Estilo arquitectónico

Monolito modular por responsabilidad, CommonJS en el servidor y Angular/TypeScript en `src/app`. No hay contenedores, servicios distribuidos ni base de datos externa. El servidor actual está escrito en JavaScript; los tipos declarativos existentes son puntuales (`server/lib/http.d.ts`, `server/approvals.d.ts`, `server/approval-history.d.ts`, `server/activity.d.ts`).

## Componentes y flujo

```mermaid
flowchart TD
  Browser[Angular y páginas estáticas] -->|HTTP y SSE| Server[server.js / app.js]
  Server --> Router[routes.js]
  Router --> Domains[aidlc / project / files / approvals / activity / AI / agent]
  Router --> MCP[mcp.js]
  Domains --> Store[store.js: memoria y SSE]
  Domains --> Disk[Workspace aidlc y archivos de proyecto]
  Config[config.js] --> Server
  Config --> Domains
  DB[db.js: SQLite o JSON] --> Config
  Watcher[watcher.js] --> Store
  Watcher --> Domains
  AI[ai.js] -->|fetch y SSE| Providers[Proveedores LLM]
  MCP -->|SDK MCP Streamable HTTP| Clients[Clientes MCP locales]
```

Fallback textual: el navegador se conecta al único servidor local; el router distribuye solicitudes a módulos backend, que consultan configuración/almacenamiento y filesystem. Watcher propaga cambios a la UI. AI y MCP son adaptadores externos opcionales.

## Flujo de transacción

```mermaid
sequenceDiagram
  participant U as Usuario/UI Angular
  participant R as routes.js
  participant D as Módulo dominio
  participant F as Workspace/filesystem
  participant S as store.js/SSE
  U->>R: solicitud HTTP (origen/token validados)
  R->>D: parseo de parámetros y delegación
  D->>F: leer/escribir estado del workspace
  F-->>D: datos/resultado
  D-->>R: modelo de respuesta o error
  R-->>U: JSON, problem+json, recurso o stream
  D->>S: publicar notificación/evento
  S-->>U: evento SSE
```

Fallback textual: una solicitud autorizada se valida y delega; el dominio opera sobre disco o DB local, devuelve respuesta y puede notificar por SSE.

## Decisiones y límites observados

- La persistencia de ajustes usa `node:sqlite` cuando está disponible y JSON como fallback; los datos efímeros (aprobaciones, notificaciones, suscriptores SSE) viven en mapas/arreglos del proceso.
- `routes.js` incluye entrega de estáticos, parsing, autorización y dispatch de múltiples áreas (441 líneas). `ai.js` combina proveedores, configuración/secretos, selección de documentos, retry y parsing SSE (729 líneas). Son focos evidentes para descomposición en la iniciativa.
- `aidlc.js` realiza parsing y lectura de modelos de workflow; módulos separados agregan actividad e historial de aprobaciones. `approval-history.js` importa `approvals.js`; no se observó importación inversa directa entre ambos.
- `config.js` centraliza límites, rutas y valores mutables; `project.applyProjectRoot` modifica configuración en caliente y reinicia watchers.

## Oportunidades

Separar rutas por dominio y mantener un ensamblador/router pequeño; distinguir controladores, validación/DTOs, servicios de aplicación, acceso a datos/FS y adaptadores de proveedores. Incorporar tipado estricto en límites HTTP, formatos de audit, estados y streams. No cambiar contratos ni seguridad como parte incidental de esa extracción.
