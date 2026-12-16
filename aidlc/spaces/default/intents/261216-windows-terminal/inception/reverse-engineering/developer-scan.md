## Developer Code Scan Results

### Scan Coverage

Reescaneo completo de la raíz `./`, profundidad `Minimal`. Lectura estática por módulos, contratos y pruebas; seguimiento de llamadas de extremo a extremo en terminal y proyecto. Se analizó el árbol de trabajo, no una exportación limpia de `HEAD`: había modificaciones preexistentes y archivos sin seguimiento, entre ellos el puente de ediciones, sus rutas, modelos y pruebas.

- **Analyzed deeply**:
  - `src/` — arranque, rutas, shell, áreas funcionales, modelos, clientes HTTP/SSE y estructura de pruebas; seguimiento específico de proyecto, terminal y documentos seleccionados.
  - `server/` y `server.ts` — composición Express, handlers, servicios, puertos, adaptadores, configuración, persistencia y contratos de prueba; seguimiento específico de proyecto, PTY y editor de terminal.
  - `features/` — catálogo de escenarios y dependencias de steps; contraste de contratos y del editor de terminal.
  - `scripts/` — puente local de ediciones de OpenCode, configuración de pruebas de IA y comprobación de LCOV.
  - `public/index.html` y `public/viewer.html` — transporte, alcance funcional y relación con las rutas legadas.
  - `web/` — entrada de estilos de aplicación.
  - `.github/workflows/ci.yml`, `package.json`, `angular.json`, `tsconfig*.json`, `cucumber.js`, `karma.conf.cjs`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.gitattributes`, `.gitignore`, `README.md` y configuración propia visible en `opencode.json` — arranque, build, herramientas y reglas de exclusión.
- **Skimmed only**:
  - `package-lock.json` — cabecera y bloque del paquete raíz, no árbol transitivo generado.
  - `screenshots/` — captura PNG inventariada como evidencia visual, no código.
- **Left out**:
  - `.angular/`, `.playwright-mcp/`, `coverage/`, `dist/`, `public/tailwind.css`, `node_modules/`.
  - `data/`, `backups/`, `.viewer-state.json*`, `.viewer-ai.json*` y metadatos de `.git/`.
  - Instalación AI-DLC, carpetas de integración y registros de `aidlc/`; solo se consultaron las instrucciones, reglas y plantillas requeridas. No se inspeccionó CodeKB compartida.

### Packages Found

- `aidlc-viewer` — paquete npm privado — TypeScript, JavaScript, HTML y CSS — visor local Angular con HTTP Express; UI vanilla legada en el mismo paquete.

### Build System

- **Type**: npm; CLI Angular para la SPA, `tsc` para el servidor CommonJS, Tailwind CLI para CSS.
- **Config Files**: `package.json`, `angular.json`, `tsconfig*.json`, `web/tailwind.css`.
- **Build Dependencies**: `prestart` genera CSS y luego la SPA (la SPA importa el CSS generado); `start` compila el servidor y ejecuta `dist/server.js`.

### APIs Discovered

- HTTP JSON, SSE y estáticos en `server/routes/`; terminal embebida: 2 lecturas y 4 mutaciones PTY en `terminal-routes.ts`, 2 POST de archivos en `terminal-file-routes.ts`, y salida SSE compartida en `/api/events`. Inventario por familia en `api-documentation.md`.
- MCP Streamable HTTP en `/mcp`: ocho herramientas de consulta/aprobación en `server/adapters/mcp.ts`; no es el transporte de la terminal. IA usa su propio SSE de respuesta a POST.

### Frameworks & Libraries

- Angular `^20.3.0`, TypeScript `~5.9.3`, Express `^5.3.0`, Tailwind `^4.3.5`, xterm `^5.5.0`, node-pty `^1.1.0`, SDK MCP `^1.32.2`; rangos declarados, no versiones ejecutadas.

### Test Coverage

- **Test Directories**: `src/app/**`, `server/tests/`, `features/` y `features/steps/`.
- **Test Frameworks**: Karma/Jasmine, `node:test`, Cucumber/tsx.
- **Coverage Config**: CI declara y comprueba un mínimo de 80 % de líneas para Angular y servidor. No se ejecutó ni se leyó cobertura generada.

### Code Quality Indicators

- **Linting**: `eslint.config.js` y Prettier; los scripts de lint y formato se invocan en CI.
- **CI/CD**: `.github/workflows/ci.yml` ejecuta calidad y builds en Ubuntu/Node 22; sin despliegue.
- **Documentation**: `README.md` orienta sobre el visor, pero todavía describe `server.js` y la UI de `public/` como estructura principal.

### Technical Debt Signals

- La vista de terminal combina PTY, estado HTTP/SSE, cola de entrada, editor y gestión del documento. El feedback común de terminal prioriza `error.error?.error` sobre el mensaje de transporte y no extrae `detail` de RFC 9457 (`terminal-view.component.ts:636–638`).

## Handoff Summary

- **Intent-relevant finding**: `app.routes.ts:41–45` monta la vista que hoy inicia una PTY en `/api/agent/start` enviando `{}` (`terminal-view.component.ts:580–605`). El backend usa `config.projectRoot` por defecto, no `config.root` ni la carpeta de un intento; si existe una PTY, `start()` la cierra antes de abrir otra (`agent.ts:210–225`). En Windows el adaptador usa `ComSpec` o `cmd.exe` y ConPTY (`pty-adapter.ts:30–61`). No se encontró un lanzador de Windows Terminal ni acciones Nueva ventana/Nueva pestaña. La entrada PTY va por POST serializados; la salida vuelve por SSE, no WebSocket.
- **Risks / follow-up**: Distinguir la sesión PTY del visor de una ventana o pestaña nativa. El proyecto activo puede cambiar en servidor; no tratar el `cwd` de una sesión previa ni la ruta visible en el navegador como autoridad. Quedan sin comprobar en Windows real la disponibilidad del lanzador, el comportamiento de pestaña con/sin ventana y la carpeta inicial con espacios o caracteres especiales. No se implementó ni ejecutó nada del proyecto.
