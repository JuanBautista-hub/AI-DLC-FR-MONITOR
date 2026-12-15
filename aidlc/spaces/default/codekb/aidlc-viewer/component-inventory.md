# Inventario de componentes

## TerminalViewComponent
Terminal Angular xterm, HTTP y SSE; no procesa eventos `files`.

## DocumentViewerComponent
Renderiza documentos, edita los autorizados, usa `ViewerDataService` y `ArtifactDraftService`, mantiene borradores ante errores.

## ArtifactDraftService
Mapa en memoria por ruta; conserva contenido y versión base.

## AppShellComponent
Navegación principal, router outlet y panel del asistente.

## TerminalService
`server/services/agent.ts`: sesiones PTY, buffer, salida SSE y heurística de nombres de archivos mencionados.

## WorkspaceHandler
`server/routes/workspace-routes.ts`: rutas de espacio, archivos y proyecto; delega operaciones.

## FileService
`server/services/file-service.ts` y `files.ts`: autorización, verificación de versión, backup y reemplazo.

## Otros grupos observados superficialmente
Intents, pipeline, workspace, aprobaciones, actividad, IA, proyecto, integración MCP, configuración y watcher. La lista no afirma un inventario exhaustivo de clases.
