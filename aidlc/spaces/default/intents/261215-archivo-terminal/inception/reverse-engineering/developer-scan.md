## Developer Code Scan Results

### Scan Coverage
- **Analizados en profundidad**: `src/app/terminal/terminal-view/terminal-view.component.ts`, `src/app/document/document-viewer/document-viewer.component.ts`, `src/app/workspace/services/artifact-draft.service.ts`, `src/app/app-shell/app-shell.component.ts`, `server/routes/terminal-routes.ts`, `server/routes/workspace-routes.ts`, `server/services/agent.ts`, `server/services/files.ts`, `server/services/file-service.ts`, `server/routes/routes.ts`, `server/app.ts`, `server.ts`, `package.json`, `README.md`, `.github/workflows/ci.yml`.
- **Inspección superficial**: `src/app/`, `server/`, `features/`, `public/`, `web/`; se enumeraron sus áreas, no se verificó íntegramente su implementación.
- **Ampliación posterior, archivos leídos en profundidad**: `src/app/app.routes.ts`, `src/app/intents/services/viewer-state.service.ts`, `src/app/intents/services/viewer-data.service.ts`, `server/infra/config.ts`, `server/infra/db.ts`, `server/lib/fs-utils.ts`, `server/services/watcher.ts`, `server/routes/ai-routes.ts`, `server/routes/approval-routes.ts`, `server/routes/artifact-history-routes.ts`. También se inspeccionaron firmas y referencias de servicios, rutas y componentes sin leerlos íntegramente; esas áreas siguen siendo superficiales.
- **Ampliación adicional**: se leyeron `src/app/workspace/workspace-view/workspace-view.component.ts`, `src/app/workspace/editor-panel/editor-panel.component.ts`, `src/app/pipeline/pipeline-view/pipeline-view.component.ts`, `src/app/intents/intents-view/intents-view.component.ts`, `server/services/ai.ts`, `server/services/ai-context.ts`, `server/routes/route-adapters.ts`, `angular.json` y `scripts/check-coverage.mjs`. Los demás módulos de esas carpetas continúan sin análisis profundo.
- **Última ampliación**: `server/services/aidlc.ts`, `server/services/store.ts`, `server/services/artifact-history.ts`, `server/services/project.ts`, `server/lib/http.ts`, `server/adapters/mcp.ts` y `server/adapters/pty-adapter.ts`. Se inventariaron los nombres de archivos TypeScript de Angular, servidor y escenarios BDD; inventariar no equivale a analizar cada archivo.
- **Excluidos sin abrir**: instalaciones y registros AI-DLC, `.git/`, `node_modules/`, `dist/`, `coverage/`, `.angular/`, `.playwright-mcp/`, `backups/`, `data/`, cachés y archivos generados. `public/tailwind.css` es generado.
- **Limitación**: el examen de todo el repositorio solicitado no se completó. No se debe presentar esta cobertura como `kind: full`.

### Packages Found
- `aidlc-viewer`: aplicación Node/TypeScript con interfaz Angular y servidor HTTP; sin evidencia aquí de otros paquetes independientes.

### Build System
- npm, Angular CLI, TypeScript y Tailwind. `package.json` declara compilación de CSS, Angular y servidor; `npm start` ejecuta prestart y compila servidor.
- Configuraciones identificadas por nombre: `angular.json`, `tsconfig*.json`, `eslint.config.js`, `karma.conf.cjs`, `.prettierrc.json`; no se verificó su contenido.

### APIs Discovered
- HTTP: `server/routes/workspace-routes.ts` expone overview, intent, stage, ls, file, project, fs, root y raw; `terminal-routes.ts` expone estado y acciones PTY. Otros manejadores se identificaron en `routes.ts` pero sus contratos no se analizaron.
- SSE `/api/events`: consumido por terminal; evento `agent` con variantes `data`, `state`, `files`.
- MCP `/mcp`: delegado por el enrutador; contrato no examinado.

### Frameworks & Libraries
- Según `package.json`: Angular ^20.3.0, Express ^5.3.0, xterm ^5.5.0, node-pty ^1.1.0, RxJS ^7.8.2, TypeScript ~5.9.3, Cucumber ^13.3.0 y Tailwind ^4.3.5. Son rangos declarados, no versiones instaladas.

### Test Coverage
- Directorios identificados: `server/tests/`, `features/steps/` y pruebas `*.spec.ts` junto a componentes. No se ejecutaron pruebas ni se midió cobertura.
- CI declara Angular, BDD, cobertura Angular y servidor, lint, formato y compilaciones. El comando de servidor fija 80 % de líneas; `scripts/check-coverage.mjs` verifica 80 % sumando `LF` y `LH` del primer `lcov.info` encontrado.

### Code Quality Indicators
- ESLint y Prettier declarados; CI los ejecuta. README describe funcionalidades pero cita `server.js` y una estructura anterior frente a `server.ts` y Angular.
- Las escrituras de archivo verifican versión mediante `mtimeMs`; el reemplazo crea backup y archivo temporal. No se demuestra atomicidad de la comprobación frente a un escritor externo concurrente.

### Technical Debt Signals
- `agent.ts` detecta menciones de rutas en salida PTY, no cambios comprobados de IA: regex, ventana de 24000 caracteres y máximo diez resultados, sin archivos ocultos (`server/services/agent.ts:40-42,111-123,157-184`).
- Terminal consume eventos `data` y `state` pero no `files` (`src/app/terminal/terminal-view/terminal-view.component.ts:262-275`).
- El servidor solo considera editable Markdown no protegido (`server/services/files.ts:9-15`); `config.root` es el límite de rutas de la detección, no necesariamente toda la raíz del proyecto.
- El comentario de relectura/rebase en `document-viewer.component.ts:415-417` no corresponde a una relectura observable en la rama de error siguiente.
- La raíz efectiva de `/api/file` es `config.root`, normalmente `<projectRoot>/aidlc` (`server/infra/config.ts:63-73`); `resolveSafe` rechaza segmentos ocultos y enlaces simbólicos (`server/lib/fs-utils.ts:71-93`). Por tanto, un archivo de código habitual fuera de `aidlc/` no es accesible a través de ese contrato actual.
- Los eventos de watcher vigilan la raíz AI-DLC y el espacio activo, no todos los archivos del proyecto (`server/services/watcher.ts:80-118`); no constituyen por sí solos un inventario de archivos de proyecto modificados.
- La API de lectura solo admite las extensiones de `config.textExt`, menos amplias que las reconocidas por la heurística PTY (`server/infra/config.ts:110`, `server/services/agent.ts:16-39`).
- Workspace abre el editor solo para Markdown editable (`workspace-view.component.ts:54-64,156-167,346-350`); el editor conserva borrador ante 409 y ofrece recarga previa confirmación que lo descarta (`editor-panel.component.ts:250-273,286-302`). Pipeline navega a Workspace para Markdown y abre otros tipos en el visor (`pipeline-view.component.ts:186-204`).
- El asistente de IA analizado arma contexto y transmite respuestas de proveedores, pero ese flujo no escribe los documentos seleccionados (`server/services/ai.ts:137-159`, `server/services/ai-context.ts:74-114`); no confundirlo con un agente externo ejecutado en la PTY.
- El historial Git acepta artefactos Markdown bajo `aidlc/`, valida ruta canónica, revisión y límites de lectura (`server/services/artifact-history.ts:40-69,240-256`), por lo que tampoco es un detector general de archivos de proyecto modificados.

## Handoff Summary
- **Hallazgo relevante**: existe un visor reutilizable con borradores y guardado condicionado por versión (`document-viewer.component.ts:338-420`), pero la terminal no lo integra y la detección actual solo infiere menciones (`agent.ts:157-184`). No equivale a una lista fiable de archivos modificados.
- **Riesgos / seguimiento**: precisar selección, límites de raíz, editabilidad y conflictos. Los nueve candidatos se prepararon con alcance verificado conservador, `kind: partial`, limitado a los 15 archivos declarados en el timestamp; las lecturas adicionales arriba no se reclaman en la huella. El store previo estaba `STALE`; la comparación final devolvió `NARROWER`: `./`; componentes `IntentsViewComponent, PipelineViewComponent, StageArtifactsComponent, WorkspaceViewComponent, ViewerStateService, ViewerDataService`. `--check` devolvió `VALID` y huella coincidente; `codekb --json` enumeró exactamente nueve archivos. No se publicó. No se ejecutaron pruebas ni programas del proyecto. Los candidatos son parciales y no sustituyen un escaneo completo verificado.
