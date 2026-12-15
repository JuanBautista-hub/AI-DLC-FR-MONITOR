# Inventario de componentes

## Angular y servidor
- **AppShellComponent** — marco, tabs y router-outlet; no incluye tab workspace.
- **IntentsViewComponent** — vista inicial, selecciona intent activo/primero.
- **PipelineViewComponent** — timeline, artefactos y lector inline con volver.
- **StageArtifactsComponent** — lista artefactos y emite selección.
- **DocumentViewerComponent** — lectura/edición genérica de documentos.
- **WorkspaceViewComponent** — lectura interactiva Markdown, índice, herramientas y editor; requiere path para cargar.
- **ViewerStateService / ViewerDataService** — estado de intent y cliente API.
- **Servidor Express** — `server/app.ts`, rutas HTTP y servicios locales.

## Contratos de navegación
`/` → `/intents`; artefacto de pipeline → lector integrado, no workspace. Entrada actual al workspace: URL `/workspace` directa. Relación de rutas y evidencia: `architecture.md`.
