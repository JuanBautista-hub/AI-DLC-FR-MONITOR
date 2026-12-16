# Panorama funcional

`aidlc-viewer` es un monitor local para personas que desarrollan o revisan proyectos con AI-DLC. Reúne el progreso de intents y etapas, artefactos, auditoría y aprobaciones en una interfaz web. El estado del motor procede del árbol documental; la aplicación gestiona aparte sus ajustes y aprobaciones locales.

| Actividad | Resultado actual |
|---|---|
| Seguir un trabajo | Intents, progreso, unidades, artefactos y cronología reconciliada con eventos de auditoría (`server/services/aidlc.ts:362-396`). |
| Revisar evidencia | Lectura y edición acotada de Markdown, navegación por secciones y comparación con revisiones Git (`src/app/workspace/`, `server/services/artifact-history.ts`). |
| Controlar el flujo | Pendientes de solo lectura del motor y avisos de actividad; el visor también expone aprobaciones locales a clientes HTTP/MCP (`server/services/approvals.ts:306-326`, `server/services/store.ts`). |
| Trabajar en el proyecto | Selector de carpeta, terminal embebida, revisión de archivos editados y, en Windows, lanzamiento de ventana o pestaña nativa (`server/services/project.ts:135-157`, `server/routes/windows-terminal-routes.ts`). |
| Consultar al asistente | Chat, adjuntos manuales y acciones desde bloques del workspace. El flujo inspeccionado no recupera automáticamente documentos ni muestra fuentes verificadas por respuesta (`src/app/ai/ai-view/ai-view.component.ts:381-491`, `server/services/ai.ts:137-151`). |

El intent `contexto-asistente` propone cubrir esta última brecha; el inventario de CodeKB existente puede aportar documentos candidatos, pero hoy se usa como inventario de proyecto, no como recuperación para el chat (`server/services/project.ts:84-94`). La cobertura del análisis es parcial; véase [registro](reverse-engineering-timestamp.md).
