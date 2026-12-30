## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `src/app/terminal/terminal-view/terminal-view.component.ts`
  - `src/app/terminal/terminal-view/agent-terminal.component.ts`
  - `src/app/terminal/terminal-view/terminal-agents.component.ts`
  - `src/app/terminal/terminal-view/terminal-file.models.ts`
  - `src/app/terminal/terminal-view/terminal-launchers.ts`
  - `src/app/terminal/terminal-view/quick-commands.ts`
  - `src/app/terminal/terminal-view/terminal-view.component.spec.ts`
  - `src/app/terminal/terminal-view/agent-terminal.component.spec.ts`
  - `src/app/terminal/terminal-view/terminal-agents.component.spec.ts`
  - `src/app/terminal/terminal-view/terminal-file.models.spec.ts`
  - `src/app/terminal/terminal-view/terminal-launchers.spec.ts`
  - `src/app/terminal/terminal-view/quick-commands.spec.ts`
  - `src/app/terminal/terminal-view/terminal-navigation.spec.ts`
  - `src/app/intents/services/shared-event-stream.ts`
  - `src/app/intents/services/shared-event-stream.spec.ts`
  - `src/app/intents/services/viewer-data.service.ts`
  - `src/app/intents/services/viewer-data.service.spec.ts`
  - `src/app/intents/services/viewer-state.service.ts`
  - `src/app/intents/services/viewer-state.service.spec.ts`
  - `src/app/shared/confirmation-dialog/confirmation-dialog.component.ts`
  - `src/app/cli/models/launch.models.ts`
  - `server/routes/terminal-routes.ts`
  - `server/routes/terminal-file-routes.ts`
  - `server/routes/routes.ts`
  - `server/services/agent.ts`
  - `server/services/command-catalog.ts`
  - `server/services/terminal-files.ts`
  - `server/adapters/pty-adapter.ts`
  - `server/lib/http.ts`
  - `server/infra/config.ts`
  - `package.json`
  - `features/rediseno-terminal.feature`
  - `features/archivo-terminal.feature`
  - `features/retorno-terminal.feature`
  - `features/windows-terminal.feature`
  - `features/steps/rediseno-terminal.steps.ts`
  - `features/steps/archivo-terminal.steps.ts`
  - `features/steps/retorno-terminal.steps.ts`
  - `features/steps/windows-terminal.steps.ts`
- **Skimmed only**:
  - `src/app/terminal/terminal-view/acceptance/` (listado de 11 specs de aceptación; no leídos íntegros)
  - `features/` (listado completo; resto de features no relacionadas con terminal solo listadas)
  - `features/steps/` (listado completo; resto de steps no relacionados con terminal solo listados)
  - `server/routes/route-adapters.ts` y `server/routes/cli-routes.ts` (referenciados por `routes.ts` y por búsquedas de `command-catalog`, sin lectura profunda)
  - `server/tests/` (fuera del conjunto focalizado; solo coincidencias incidentales de búsqueda)
- **Left out**:
  - `node_modules/`
  - `dist/`
  - `coverage/`
  - `.angular/`
  - `.playwright-mcp/`
  - `data/`
  - `backups/`
  - `.git/`
  - `.aidlc/`, `.kiro/`, `.opencode/`, `.claude/`, `.codex/`, `.cursor/` y `aidlc/` (instalación y espacio de trabajo propios de AI-DLC)
  - `public/tailwind.css` (CSS generado)
  - archivos ignorados o temporales del proyecto

### Packages Found
- `aidlc-viewer` — aplicación web local (paquete npm raíz) — TypeScript/JavaScript — visor y monitor operativo AI-DLC con servidor Express y SPA Angular 20.

### Build System
- **Type**: npm con scripts de TypeScript (`tsc`) y Angular CLI.
- **Config Files**: `package.json` (releído completo); `tsconfig.server.json`, `tsconfig.json`, `angular.json` referenciados por scripts pero no releídos en esta pasada focalizada.
- **Build Dependencies**: `build:css` (Tailwind) → `public/tailwind.css`; `build:server` (`tsc -p tsconfig.server.json`) → `dist/`; `build:app` (`ng build`) → `dist/app/browser`; `prestart` ejecuta CSS + app y `start` compila servidor y arranca `node dist/server.js`.

### APIs Discovered
- HTTP API local — `server/routes/routes.ts` y `server/routes/terminal-routes.ts` — endpoints de terminal: `GET /api/agent`, `GET /api/agent/files`, `POST /api/agent/start`, `POST /api/agent/input`, `POST /api/agent/resize`, `POST /api/agent/stop`.
- HTTP API local — `server/routes/terminal-file-routes.ts` — `POST /api/agent/file` (acciones `read`, `write`, `preview`) y `POST /api/agent/edited` (notificación con `x-edit-session`).
- CLI/allowlist interna — `server/services/command-catalog.ts` — catálogo de runners de `/aidlc` (`listRunners`, `buildLaunchCommand`, `normalizeDescription`) consumido por el flujo CLI, no por `/api/agent/start`.
- Eventos SSE — `GET /api/events` — flujo compartido en cliente mediante `SharedEventStream`; eventos `agent` consumidos por terminal y por `TerminalAgentsComponent`.

### Frameworks & Libraries
- Angular `^20.3.0` (core/common/compiler/platform-browser/router) — SPA standalone con signals y `HttpClient`.
- Express `^5.3.0` — servidor HTTP local.
- `@xterm/xterm` `^5.5.0` y `@xterm/addon-fit` `^0.10.0` — emulador de terminal y ajuste de tamaño en `AgentTerminalComponent`.
- `node-pty` `^1.1.0` — sesión PTY nativa en `server/adapters/pty-adapter.ts`.
- RxJS `^7.8.2` — suscripciones HTTP/SSE; `SharedEventStream` multiplexa una conexión EventSource por propietario/space.
- `@cucumber/cucumber` `^13.3.0` + `tsx` `^4.23.15` — escenarios BDD en español.
- Karma/Jasmine — pruebas unitarias Angular.
- ESLint `^10.16.0` + Prettier `^3.10.2` — lint y formato (configurados en scripts; configs no releídas en esta pasada).
- No se declararon dependencias de Playwright ni addons `@xterm/addon-search`, `@xterm/addon-links` o `@xterm/addon-serialize` en `package.json`.

### Test Coverage
- **Test Directories**: `src/app/terminal/terminal-view/` (specs unitarios junto al código), `src/app/terminal/terminal-view/acceptance/` (specs de aceptación listados), `src/app/intents/services/*.spec.ts`, `features/` y `features/steps/` (BDD).
- **Test Frameworks**: Karma + Jasmine para Angular; Cucumber + Gherkin en español (con `tsx/cjs`) para BDD; `node:test` en scripts del servidor (fuera del foco).
- **Coverage Config**: scripts `test:server:coverage` con umbral `=80` y `verify:coverage` presentes en `package.json`; configuración de Karma no releída en esta pasada.

### Code Quality Indicators
- **Linting**: ESLint en script `lint` (`eslint server src cucumber.js server.ts`); configuración `eslint.config.js` no releída.
- **CI/CD**: referenciado en scripts y en la práctica del proyecto; no se abrió `.github/workflows/ci.yml` por estar fuera del snapshot focal.
- **Documentation**: comentarios en español útiles en servicios y componentes; `terminal-view.component.ts` concentra plantilla y lógica (2146 líneas); `agent-terminal.component.ts` (882 líneas) y `shared-event-stream.ts` documentados con JSDoc/comentarios de contrato.

### Technical Debt Signals
- `server/services/agent.ts:210-272` acepta `opts.command` como texto libre y lo inyecta en el shell abierto a los 400 ms (`term.write(command + '\r')`); `server/routes/terminal-routes.ts:49-62` no valida allowlist de lanzadores antes de llamar a `agent.start(body)`.
- `src/app/terminal/terminal-view/terminal-launchers.ts:9-38` es una lista estática de UI (`opencode`, `claude`, `kiro-cli`, `other`), no una allowlist backend.
- `server/services/command-catalog.ts` sí implementa catálogo allowlisted, pero para runners de `/aidlc` (`listRunners`/`buildLaunchCommand`); no está conectado a `terminal-routes.ts` ni a `agent.ts`.
- `src/app/terminal/terminal-view/agent-terminal.component.ts:409-431` solo carga `Terminal` y `FitAddon`; no usa addons de búsqueda, enlaces ni serialización/exportación de buffer. `localStorage` en terminal solo persiste borradores (`DRAFT_STORAGE_KEY`) y el space activo (`aidlc-viewer.space` en `viewer-data.service.ts`); no hay historial ni último launcher.
- `server/routes/terminal-routes.ts` solo expone `info`, `buffer` y `files`; no existen métricas CPU/RAM ni chips de Gate/artefacto en el header de terminal.
- `terminal-view.component.ts` (2146 líneas) y `agent-terminal.component.ts` (882 líneas) son archivos grandes con mezcla de UI y lógica; `ViewerStateService`/`ViewerDataService` concentran transporte y estado.
- `SharedEventStream` (implementación actual) comparte conexión por propietario/space y cierra al último consumidor, mitigando el fan-out histórico; `ViewerDataService.subscribeEvents()` delega en una única instancia `eventStream`.

## Handoff Summary
- **Intent-relevant finding**: `/api/agent/start` no tiene allowlist de lanzadores: `server/routes/terminal-routes.ts:58` pasa `body || {}` directamente a `agent.start`, y `server/services/agent.ts:222,262-269` acepta `command` (string) y lo escribe en el shell tras 400 ms. La allowlist de UI (`src/app/terminal/terminal-view/terminal-launchers.ts:9-38`) no se valida en servidor, y `server/services/command-catalog.ts` pertenece al flujo CLI (`/aidlc`), no al endpoint PTY. Tampoco existen aún el chip CPU/RAM (`os` no se usa para métricas; solo `os.homedir` en `fs-utils` fuera del foco), el contexto AI-DLC con chips de Gate/botón "Revisar artefacto", el aviso de espera, ni búsqueda/enlaces/exportación en xterm; `localStorage` en terminal solo guarda borradores y el space activo.
- **Risks / follow-up**: el rechazo por allowlist debe emitir RFC 9457 (`application/problem+json`) mediante `send`/`sendProblem` de `server/lib/http.ts`; `send` normaliza `{ error }` pero no incluye un catálogo específico para launcher inválido. Los escenarios y pruebas actuales de terminal (`terminal-launchers.spec.ts`, `agent-terminal.component.spec.ts`, `rediseno-terminal.feature`, `archivo-terminal.feature`, `retorno-terminal.feature`) cubren UI, edición, PTY y SSE, pero no la validación backend de allowlist ni el aviso de espera. `SharedEventStream` ya corrige el fan-out SSE previo; el conocimiento histórico que afirma una conexión por suscriptor está obsoleto y debe sustituirse en la síntesis. No se ejecutaron pruebas, builds ni programas en este escaneo (solo lectura).
