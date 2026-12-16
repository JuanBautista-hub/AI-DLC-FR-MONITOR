# Inventario de componentes

### Shell Angular
`app-shell`, rutas y lanzador; coordina carga diferida del asistente, foco, pestañas y contador de aprobaciones. Depende de Router, `AiActionsService` y `ApprovalsStateService`.

### Intents y pipeline
`intents-view`, `intent-list`, `intent-detail`, `pipeline-view`, `pipeline-timeline`, `stage-artifacts`; `ViewerStateService` y `ViewerDataService` adaptan overview, detalles, eventos, artefactos y estado reconciliado.

### Documentos y workspace
Visor y contenido documental; vistas de origen/multimedia y resolución de referencias Markdown. Workspace agrupa contorno, contenido, edición, herramientas y acciones por bloque; análisis, borradores, historial y diff viven en servicios. `SelectedDocumentService` comparte la selección; el analizador de Markdown indexa un documento ya cargado, no es buscador del corpus.

### Actividad y aprobaciones
Feed, panel de pendientes y vista de historial; servicios Angular, modelos de adaptación y toasts. `ApprovalsStateService` mantiene estados independientes y refresca a partir de SSE. En servidor `activity`, `approvals` y `approval-history` consultan auditoría/ledgers; `store` mantiene acciones locales y suscripciones.

### Asistente IA
`ai-view`, servicio y modelos de acciones. `AiViewComponent` carga ajustes y lista de archivos, construye la solicitud y presenta texto incremental; `AiActionsService` conserva la intención, valida eventos y agrupa deltas. `ai.ts` coordina `ai-context.ts` (lectura y prompt) y `ai-providers.ts` (catálogo, HTTP, reintentos y normalización SSE).

### Selector de proyecto
`project-picker` y servicio `project`; exploración de carpetas, identificación de raíz y espacio, mapa de paquetes, módulos y archivos CodeKB. Cambia raíces, persiste y reinicia watcher.

### Terminal embebida y editor
`terminal-view`, `FileEditor` y vistas de documento/origen/multimedia; xterm y flujo de eventos. `agent` posee la PTY y publica a `store`; `pty-adapter` conecta con el host. `terminal-files`, `session-edits`, `edit-observer`, `git-edited-files` y puente local sustentan listado y edición. La terminal Windows nativa tiene handler/servicio independiente: no es el ciclo de vida de `node-pty`.

### Servidor HTTP y MCP
`app`, enrutador y handlers por dominio; utilidades `http` y `fs-utils`; adaptador Streamable HTTP en `/mcp` consume servicios de estado, lectura documental y aprobaciones.

### Dominio, archivos y persistencia
`aidlc`: estado, unidades y audit; `files`/`file-service`: archivos físicos; `artifact-history`: revisiones Git; `watcher`/`store`: cambios y difusión SSE; `config`/`db`: raíces y repositorio de estado local. La lectura de documentos para IA utiliza la raíz documental, no la raíz del editor de terminal.

### Vistas legadas
`public/index.html` y `public/viewer.html`, servidas por `/legacy` y `/view`; inventariadas, no verificadas en profundidad.

### Toolchain y pruebas
npm, Angular CLI, TypeScript, Tailwind, Node test runner, Karma/Jasmine y Cucumber; ESLint, Prettier y GitHub Actions. Véase [calidad](code-quality-assessment.md).
