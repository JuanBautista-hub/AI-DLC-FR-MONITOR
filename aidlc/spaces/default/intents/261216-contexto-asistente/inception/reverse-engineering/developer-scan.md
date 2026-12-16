## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**: `server/services/ai-context.ts`, `server/services/ai.ts`, `server/services/ai-providers.ts`, `server/services/aidlc.ts`, `server/services/activity.ts`, `server/services/approvals.ts`, `server/services/store.ts`, `server/services/agent.ts`, `server/services/artifact-history.ts`, `server/services/project.ts`, `server/services/watcher.ts`, `server/services/files.ts`, `server/services/file-service.ts`, `server/routes/ai-routes.ts`, `server/routes/routes.ts`, `server/routes/route-adapters.ts`, `server/routes/workspace-routes.ts`, `server/routes/approval-routes.ts`, `server/routes/terminal-routes.ts`, `server/routes/terminal-file-routes.ts`, `server/routes/windows-terminal-routes.ts`, `server/routes/artifact-history-routes.ts`, `server/app.ts`, `server/infra/config.ts`, `server/infra/db.ts`, `server/lib/fs-utils.ts`, `server/lib/http.ts`, `server/adapters/mcp.ts`, `src/app/app.routes.ts`, `src/app/app-shell/app-shell.component.ts`, `src/app/ai/ai-view/ai-view.component.ts`, `src/app/ai/ai-actions.service.ts`, `src/app/workspace/services/artifact-analyzer.service.ts`, `server/tests/ai.test.js`, `server/tests/ai-stream.test.js`, `server/tests/ai-privacy.test.js`, `features/ai-actions.feature`, `package.json`, `angular.json`, `tsconfig.server.json`, `.github/workflows/ci.yml`, `README.md`, `.gitignore`.
- **Analyzed deeply (continuación)**: `server.ts`, `server/services/windows-terminal.ts`, `server/services/terminal-files.ts`, `server/services/git-edited-files.ts`, `src/app/document/models/markdown-file-reference.ts`, `src/app/intents/services/viewer-data.service.ts`, `src/app/approvals/services/approvals-state.service.ts`, `scripts/check-coverage.mjs`. El conjunto exacto de rutas verificadas está en `reverse-engineering-timestamp.md` del candidato.
- **Skimmed only**: resto de servicios/adaptadores, vistas Angular fuera de la muestra anterior, legado y estilos, pruebas no muestreadas y scripts auxiliares. Se inspeccionaron imports y puntos de entrada representativos de Intents, Pipeline, Workspace, Documento, Aprobaciones y Terminal; no se verificaron todos sus cuerpos ni cada prueba.
- **Left out**: `node_modules/`, `dist/`, `data/`, `backups/`, `coverage/`, `.angular/`, `.playwright-mcp/`; instalación y espacio de trabajo del framework excluidos del análisis de código de aplicación.
- La cobertura no constituye un análisis completo del repositorio; no debe declararse `kind: full`.

### Packages Found
- `aidlc-viewer` — aplicación npm privada TypeScript; visor local y asistente para proyectos AI-DLC.

### Build System
- **Type**: npm, Angular CLI, TypeScript, Tailwind.
- **Config Files**: `package.json`; se identificaron `angular.json`, `tsconfig.json`, `tsconfig.server.json` y `eslint.config.js`, sin análisis detallado de su contenido.
- **Build Dependencies**: `prestart` compila CSS y Angular; `start` compila el servidor y ejecuta `dist/server.js`.

### APIs Discovered
- HTTP de IA (`server/routes/ai-routes.ts`): GET `/api/ai/config`, GET `/api/ai/models`, POST `/api/ai/config`, POST `/api/ai/analyze`; análisis por SSE.
- Enrutador principal (`server/routes/routes.ts`): despacha a adaptadores de espacio de trabajo, aprobaciones, terminal embebida y nativa, archivos, historial, IA y MCP `/mcp`; inventario de rutas en `api-documentation.md` del candidato. El lanzamiento nativo de Windows ya existe en el árbol de trabajo, a diferencia de la descripción de la base anterior.

### Frameworks & Libraries
- Angular `^20.3.0`, Express `^5.3.0`, TypeScript `~5.9.3`, RxJS `^7.8.2`, MCP SDK `^1.32.2`, `node-pty` `^1.1.0`; versiones declaradas en `package.json`, no verificadas contra instalación.

### Test Coverage
- **Test Directories**: `server/tests/`, pruebas Angular en `src/app/`, escenarios en `features/`.
- **Test Frameworks**: Node test runner, Karma/Jasmine y Cucumber, según `package.json`.
- **Coverage Config**: CI ejecuta cobertura del servidor con umbral de 80 % y cobertura Angular con verificación separada. No se ejecutaron pruebas ni se midió cobertura.

### Code Quality Indicators
- **Linting**: scripts ESLint y Prettier en `package.json`; configuración detallada no inspeccionada.
- **CI/CD**: `.github/workflows/ci.yml`, Node 22; lint, formato, BDD, pruebas, cobertura y builds; sin despliegue en ese workflow.
- **Documentation**: `README.md` describe la ejecución y funciones, pero menciona `server.js` como entrada aunque la fuente actual es `server.ts`.

### Technical Debt Signals
- El prompt documental incorpora el contenido de archivos seleccionados en el mensaje de usuario; la instrucción de sistema pide citar cuando sea útil, pero no garantiza fuentes estructuradas verificables (`server/services/ai-context.ts:42-45,109-115`).
- El proveedor puede emitir `usage` y `notice`, mientras el validador SSE del cliente solo admite `start`, `delta`, `retry`, `done`, `aborted` y `error`; los eventos adicionales se rechazan (`server/services/ai-providers.ts:257,296-300,327,363`; `src/app/ai/ai-actions.service.ts:5-44`).
- La interfaz muestra los documentos seleccionados, pero no consume ni presenta como fuentes los `files` del evento `start` (`src/app/ai/ai-view/ai-view.component.ts:124-139,464-486`).
- La selección manual limita a 40 archivos, 60000 caracteres por archivo y 200000 en total, rechaza `.env` y valida rutas (`server/services/ai-context.ts:36-40,74-105`).
- Contraste Git: `git status --short` y `git diff --stat` identificaron cambios preexistentes en IA, aprobaciones, documentos, terminal y workspace. Se contrastaron con el código de las rutas y servicios actuales. Navegación por referencias Markdown, archivos editados según Git, vistas previas y lanzamiento Windows no equivalen a recuperación para el asistente. No se modificó código de aplicación.

## Handoff Summary
- **Intent-relevant finding**: `analyzeStream` acepta `paths` opcionales; sin selección envía solo la pregunta, y el evento `start` informa las rutas efectivamente seleccionadas (`server/services/ai.ts:137-150`). No se observó recuperación automática en esa ruta.
- **Proyecto y selección**: `/api/overview` expone proyecto, espacio e intents; `/api/project` inventaría documentos CodeKB. La selección de proyecto modifica `config.projectRoot` y `config.root` en caliente (`server/routes/workspace-routes.ts`, `server/services/project.ts`). La recuperación debe resolver la raíz en cada solicitud y evitar conservar resultados de otro proyecto.
- **Estado de la interfaz**: `ViewerStateService` conserva el intent seleccionado en memoria; `SelectedDocumentService` conserva la última ruta elegida. Estos estados son distintos del cursor de intent activo y no garantizan que exista un documento seleccionado.
- **Risks / follow-up**: `resolveSafe` limita la selección a la raíz AI-DLC, rechaza segmentos ocultos y enlaces simbólicos (`server/lib/fs-utils.ts:71-94`); `project.ts:84-94` inventaría archivos CodeKB pero no conecta ese inventario con `analyzeStream`. Evitar tratar los textos documentales como instrucciones; al definir fuentes visibles, separar rutas verificadas por el servidor de citas generadas por el modelo. No se ejecutaron aplicaciones, builds ni pruebas.
- **Entrega**: nueve archivos candidatos en `.aidlc-engine/codekb-stage-aidlc-viewer/` del intent. Cobertura `partial`; no se publicó. El comparador devolvió `NARROWER`: la cobertura profunda anterior de `./` no se vuelve a declarar y se conserva como antecedente en la cobertura superficial.
