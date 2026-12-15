# Dependencias

`package.json` es el manifiesto npm principal. Dependencias adicionales declaradas: Angular CDK, Font Awesome, MCP SDK, addon-fit, diff, Mermaid, tslib y zone.js; desarrollo con Angular CLI/build, Jasmine, Karma, TypeScript y tsx.

Relaciones verificadas:
- `server.ts` → `server/app.ts` → `server/routes/routes.ts` → adaptadores de rutas → servicios.
- `TerminalViewComponent` → HTTP, xterm y SSE; rutas PTY → `TerminalService` → adaptador node-pty → SSE.
- `DocumentViewerComponent` → `ViewerDataService`, `ArtifactDraftService`; guardado → `FileService` → filesystem.
- `AppShellComponent` → router, aprobaciones y asistente.

No se completó el grafo por archivo ni la detección sistemática de ciclos; no se ejecutó auditoría de vulnerabilidades.
