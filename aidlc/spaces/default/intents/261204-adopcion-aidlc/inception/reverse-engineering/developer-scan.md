# Developer Code Scan — aidlc-viewer

## Developer Code Scan Results

Run: rescaneo completo de `./` sobre el commit `b52c9e28a0376b312abddc458bf7693d755761f4`.
Repositorio no registrado en `repos.json`: es la raíz del workspace (`aidlc-viewer`).

### Scan Coverage

- **Analyzed deeply**:
  - `server.js` (punto de entrada)
  - `server/app.js`, `server/config.js`, `server/routes.js`
  - `server/aidlc.js`, `server/project.js`, `server/files.js`, `server/approvals.js`, `server/activity.js`, `server/watcher.js`
  - `server/store.js`, `server/db.js`, `server/mcp.js`, `server/ai.js`, `server/agent.js`
  - `server/lib/fs-utils.js`, `server/lib/http.js`
  - `public/index.html` (UI completa, JavaScript en línea)
  - `public/viewer.html` (visor de documento)
  - `web/tailwind.css` (fuente de estilos y tokens)
  - `package.json`, `README.md`, `.gitignore` (sección propia; se omitió el bloque `BEGIN AI-DLC`)
- **Skimmed only**:
  - `package-lock.json` — solo se extrajeron las versiones resueltas de las dependencias de primer nivel; no se auditó el árbol transitivo.
- **Left out**:
  - `node_modules/` — dependencias instaladas.
  - `backups/` — copias de seguridad de tiempo de ejecución (ignorado por `.gitignore`).
  - `data/` — base SQLite/JSON de tiempo de ejecución (ignorado por `.gitignore`).
  - `public/tailwind.css` — CSS compilado y minificado de `web/tailwind.css` (salida de build).
  - `.git/` — metadatos de Git.
  - `.aidlc/`, `.opencode/`, `aidlc/` — instalación y espacio de trabajo de AI-DLC, fuera del alcance de este escaneo.
  - `AGENTS.md`, `opencode.json`, `aidlc.settings.local.json` — integraciones/configuración de AI-DLC; no son código del proyecto.

### Packages Found

- `aidlc-viewer` — aplicación Node.js monolítica modular (servidor + UI web) — JavaScript (CommonJS) / HTML / CSS — visor y monitor de solo lectura de espacios AI-DLC con edición opcional de `.md`, aprobaciones, MCP, terminal PTY y análisis IA.

### Build System

- **Type**: npm (scripts) + Tailwind CSS CLI 4.
- **Config Files**: `package.json`, `package-lock.json`, `web/tailwind.css`.
- **Build Dependencies**: `web/tailwind.css` → `public/tailwind.css` (`tailwindcss -i ./web/tailwind.css -o ./public/tailwind.css --minify`). `prestart` compila el CSS antes de `node server.js`. No hay compilación de JavaScript ni bundler.

### APIs Discovered

- HTTP REST/JSON interna — `server/routes.js` — ~30 rutas bajo `/api/*` (overview, intents, etapas, archivos, proyecto, sistema de archivos, aprobaciones, IA, agente PTY).
- SSE — `server/store.js` + `server/routes.js` — `/api/events` con eventos `snapshot`, `approval`, `decision`, `notify`, `sync`, `agent`, `change`.
- SSE de streaming IA — `server/ai.js` — `POST /api/ai/analyze` emite `start`, `delta`, `retry`, `notice`, `usage`, `done`, `error`, `aborted`.
- MCP Streamable HTTP — `server/mcp.js` — `/mcp`, 9 herramientas (`notify`, `request_approval`, `list_pending`, `list_approvals`, `resolve_approval`, `wait_for_decision`, `list_intents`, `get_intent`, `read_file`).
- Estáticos y binarios — `server/routes.js` + `server/files.js` — `/`, `/view`, `/tailwind.css`, `/vendor/*` (mermaid, xterm, Font Awesome), `/raw/*`.

### Frameworks & Libraries

- `mermaid` — 12.4.1 — render de diagramas en la UI.
- `@xterm/xterm` — 5.5.0 — terminal web; `@xterm/addon-fit` — 0.10.0 — ajuste de tamaño.
- `node-pty` — 1.1.0 — terminal PTY nativa (opcional; degrada si no está disponible).
- `@modelcontextprotocol/sdk` — 1.32.2 — servidor MCP Streamable HTTP (import ESM dinámico).
- `@fortawesome/fontawesome-free` — 7.3.1 — iconos servidos localmente.
- `tailwindcss` / `@tailwindcss/cli` — 4.3.5 (dev) — estilos y tokens de tema.
- Plataforma: Node.js `http`, `fs.watch`, `fetch` global, `AbortController`, `TextDecoder`, `crypto.randomUUID`, `node:sqlite` (experimental, opcional).

### Test Coverage

- **Test Directories**: ninguna.
- **Test Frameworks**: ninguno configurado.
- **Coverage Config**: ausente.

### Code Quality Indicators

- **Linting**: sin configuración de ESLint/Prettier ni `.editorconfig`; no hay script de lint.
- **CI/CD**: sin pipeline (no existe `.github/`).
- **Documentation**: `README.md` breve pero correcto (requisitos, uso, estructura, build CSS). Comentarios en español en casi todos los módulos; sin JSDoc ni tipos. Sin documentación de API formal (OpenAPI/AsyncAPI).

### Technical Debt Signals

- Ausencia total de pruebas automatizadas.
- JavaScript sin tipos; contratos implícitos entre módulos.
- `server/ai.js` (467 líneas) y `server/routes.js` (247 líneas) concentran muchas responsabilidades.
- `public/index.html` (1595 líneas) contiene toda la UI y ~1500 líneas de JavaScript en línea; el renderizador Markdown está duplicado en `public/index.html` y `public/viewer.html`.
- Uso extendido de `catch { /* ignore */ }`: errores silenciados que dificultan el diagnóstico.
- `config` es un singleton mutable compartido por todos los módulos.
- Catálogo de proveedores IA hardcodeado en `server/ai.js`.
- `killTree` depende de `taskkill` (solo Windows); otras plataformas usan `term.kill()`.
- Supresión manual del `ExperimentalWarning` de `node:sqlite` en `server/db.js`.
- Sin validación de esquema formal en las entradas JSON; validaciones ad hoc por ruta.
- Números mágicos de tamaño/límite dispersos (`config.maxFile`, `maxRaw`, límites de `readBody`).

## Handoff Summary

- **Intent-relevant finding**: el proyecto ya consume la estructura AI-DLC desde `server/aidlc.js` (lee `active-space`, `spaces/<space>/intents`, `aidlc-state.md`, `audit/*.md`, `unit-of-work.md` y artefactos de etapa) y desde `server/project.js` (lee `spaces/<space>/codekb/<repo>/*.md`). Cualquier cambio de formato del workspace AI-DLC impacta directamente en `parseState`, `parseAudit`, `modulesOf`, `stageFiles` y en la vista Arquitectura. Evidencia: `server/aidlc.js:17-46`, `server/aidlc.js:100-142`, `server/aidlc.js:146-205`, `server/aidlc.js:221-256`.
- **Risks / follow-up**: (1) no hay pruebas ni CI, así que un cambio de comportamiento no tiene red de seguridad; (2) el estado global mutable (`config`) y los singletons (`store`, `agent`, `watcher`) complican el testeo y el cambio de proyecto en caliente; (3) el token de escritura se expone en `GET /api/overview` a peticiones del mismo origen, por lo que la superficie de escritura depende del control de `Host`/`Origin`; (4) `node:sqlite` y `node-pty` son opcionales y su ausencia cambia el backend/feature silenciosamente.
