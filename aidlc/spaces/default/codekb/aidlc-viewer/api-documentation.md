# Documentación de API

## API del cliente
- Angular Router: `/` redirige a `/intents`; rutas lazy `/intents`, `/pipeline`, `/document`, `/workspace`, `/activity`, `/approvals`, `/project`, `/terminal`; `/ai` redirige a intents con `assistant=1`; comodín vuelve a intents.
- `/document` es lector genérico; `/workspace` recibe contexto/path mediante binding de inputs, y no se observa un vínculo de navegación desde el shell.

## API HTTP interna
Express registra las rutas desde `server/routes/routes.ts`; `server/routes/workspace-routes.ts` entrega funcionalidades de documentos/versiones del workspace. `ViewerDataService` adapta solicitudes de documentos. Los detalles completos de métodos no se enumeran aquí; consultar las rutas fuente.

## Navegación de artefactos
La selección en `StageArtifactsComponent` emite `open`; `PipelineViewComponent` monta `DocumentViewerComponent` inline y configura «Volver a artefactos». No se efectúa navegación a `/workspace`.
