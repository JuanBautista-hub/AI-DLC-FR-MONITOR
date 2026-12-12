# Dependencias

## Runtime externo

- Angular: `@angular/core`, `common`, `compiler`, `platform-browser`, `router`, `cdk` — SPA.
- IA/contexto: `@modelcontextprotocol/sdk` (carga dinámica); proveedores LLM mediante `fetch` nativo, sin SDK proveedor.
- Terminal: `node-pty` (optional graceful fallback si falta); xterm en browser.
- UI: Mermaid, Font Awesome, RxJS, tslib, zone.js, Tailwind CSS.
- Backend depende principalmente de APIs nativas Node (`http`, `fs`, `path`, `crypto`, `child_process`, `node:util`, `node:sqlite` opcional).

## Desarrollo y pruebas

Angular CLI/build/compiler-cli, TypeScript 5.9, tsx, Cucumber 13, Jasmine 5, Karma 6 y adaptadores de Chrome, ESLint 10, Prettier 3, Tailwind CLI.

## Dependencias internas

`app -> routes -> (aidlc, project, files, store, mcp, approvals, approval-history, activity, ai, agent)`; `app -> config, watcher, agent`. Infraestructura compartida `config -> db`; `http -> config`; `fs-utils -> config`. `project -> aidlc, watcher, db`; `watcher -> store, aidlc, approvals, activity`; `activity -> aidlc, store`; `approvals -> aidlc, store`; `approval-history -> aidlc, approvals`. AI usa config/db/fs-utils; PTY usa config/store; MCP usa config/http/fs-utils/store/aidlc.

Frontend consume REST/SSE; `HttpClient`/servicios por feature gestionan solicitudes, los modelos TypeScript definen shape de presentaciones. BDD steps reutilizan backend a través del runtime TS y existen declaraciones `.d.ts` para imports CommonJS.

El componente de documentos utiliza `ViewerDataService` para lecturas y guardados versionados; actividad y aprobaciones reutilizan su flujo SSE. El componente de terminal usa xterm, `EventSource` y una cola FIFO de solicitudes HTTP. El shell inyecta el estado de aprobaciones y monta el asistente de IA diferidamente.

## Observaciones de versiones

Las versiones son rangos del manifest; no se hizo auditoría de advisories ni comparación de lockfile por vulnerabilidades. No concluir actualización obsoleta sin análisis específico. El paso de backend a TS necesitará decidir emisión CommonJS/NodeNext e interoperabilidad con `require`, ESM dinámico de MCP, node-pty y tests `node:test`; esos son puntos de diseño, no dependencias incorporadas.
