## Developer Code Scan Results

Escaneo de código del repositorio `aidlc-viewer` (raíz del workspace) para el intent `visor-interactivo`. Barrido **FULL** (rescan completo), profundidad **Standard**. Solo lectura: no se ejecutaron pruebas, builds ni programas del proyecto.

### Scan Coverage

- **Analyzed deeply**:
  - `server.ts` — entrada del servidor (`require('./server/app').start()`).
  - `server/app.ts` — arranque Express 5, middleware de error y ciclo de vida del watcher/agente.
  - `server/infra/config.ts` — configuración central: raíces AI-DLC/proyecto, puerto/host, tokens, límites y catálogos de tipos.
  - `server/infra/db.ts` — almacén clave/valor con `node:sqlite` y respaldo JSON (`data/`).
  - `server/lib/http.ts` — respuestas, problema RFC 9457, lectura de cuerpo, `sameOrigin`/`trustedLocal`.
  - `server/lib/fs-utils.ts` — lectura tolerante, `resolveSafe` (confinamiento de rutas) y utilidades de directorio.
  - `server/routes/routes.ts` — enrutador central, estáticos, vendor, SPA Angular bajo `/app/` y adaptadores.
  - `server/routes/route-adapters.ts` — cableado de dependencias de los handlers.
  - `server/routes/workspace-routes.ts`, `ai-routes.ts`, `approval-routes.ts`, `terminal-routes.ts` — endpoints `/api/*`, SSE y `/raw/*`.
  - `server/adapters/ports.ts`, `mcp.ts`, `pty-adapter.ts` — puertos hexagonales, servidor MCP Streamable HTTP y adaptador node-pty.
  - `server/services/aidlc.ts` — parseo de `aidlc-state.md`, audit, intents, unidades y artefactos de etapa.
  - `server/services/store.ts` — aprobaciones/notificaciones en memoria, persistencia y suscripción SSE.
  - `server/services/approvals.ts`, `approval-history.ts`, `activity.ts` — pendientes del motor, historial durable desde audit y feed de actividad.
  - `server/services/watcher.ts` — `fs.watch` con debounce y publicación SSE.
  - `server/services/project.ts`, `files.ts`, `file-service.ts` — información de proyecto, explorador de carpetas, guardado con copia y conflicto por `mtime`.
  - `server/services/ai.ts`, `ai-providers.ts`, `ai-context.ts` — configuración de proveedores, streaming SSE y contexto documental.
  - `server/services/agent.ts` — terminal PTY con buffer, detección de archivos y eventos SSE.
  - `src/main.ts`, `src/app/app.config.ts`, `src/app/app.routes.ts`, `src/app/app-shell/app-shell.component.ts` — bootstrap, rutas lazy y shell con asistente flotante.
  - `src/app/intents/**` (modelos/ACL, `viewer-data.service.ts`, `viewer-state.service.ts`, `intents-view`, `intent-list`, `intent-detail`).
  - `src/app/pipeline/**` (modelos de pipeline y tiempos, `pipeline-view`, `pipeline-timeline`, `stage-artifacts`).
  - `src/app/document/**` (render Markdown seguro, `document-viewer` con edición/zoom/pantalla completa/marca).
  - `src/app/activity/**`, `src/app/approvals/**` (modelos, ACL, estado con signals, componentes).
  - `src/app/ai/ai-view`, `src/app/terminal/terminal-view`, `src/app/project/project-picker`, `src/app/shared/toast/**`.
  - `features/*.feature` (7 features Gherkin en español) y step definitions leídos: `intents.steps.ts`, `migration.steps.ts` (muestra del patrón BDD).
  - `package.json`, `angular.json`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `cucumber.js`, `.gitignore`, `README.md`.
  - `.github/workflows/ci.yml` — pipeline de calidad (BDD, unitarias, cobertura, build).
  - `web/tailwind.css`, `src/styles.css`, `src/index.html`, CSS de componentes Angular.
  - `public/index.html` (legado) y `public/viewer.html` (visor de documento legado).
- **Skimmed only**:
  - `src/app/**/*.spec.ts` — pruebas unitarias Karma/Jasmine por componente/servicio (enumeradas; leídas solo algunas).
  - `server/tests/**` — 25 archivos `.test.js` de `node:test` y `coverage-redirect.cjs` (enumerados; no se leyó cada aserción).
  - Resto de `public/index.html` más allá de la sección leída (UI legada extensa en JS imperativo).
  - `features/steps` distintos de `intents.steps.ts` y `migration.steps.ts`.
  - `screenshots/` (no abiertas).
- **Left out** (por "What to Skip" y por ser instalación/artefacto de AI-DLC o salida generada): `node_modules/`, `dist/`, `coverage/`, `.angular/`, `backups/`, `data/`, `public/tailwind.css` (CSS compilado), `package-lock.json`, `.git/`, y toda la instalación AI-DLC (`.aidlc/`, `aidlc/`, `.opencode/`, `.claude/`, `.kiro/`, `.codex/`, `.cursor/`). `public/index.html` y `public/viewer.html` sí se abrieron porque el brief los nombra como fuente; `public/tailwind.css` se dejó fuera por ser build de Tailwind.

### Packages Found

- `aidlc-viewer` — aplicación de un solo paquete (`private: true`) — TypeScript/JavaScript — visor/monitor web de la estructura AI-DLC (backend Express + frontend Angular + UI legada).
- No hay `workspaces` ni monorepo; un único `package.json` raíz gobierna servidor, cliente y pruebas.

### Build System

- **Type**: npm + `tsc` (servidor) + Angular CLI/`@angular/build` + Tailwind CLI + Cucumber + Karma.
- **Config Files**: `package.json`, `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.server.json`, `tsconfig.spec.json`, `cucumber.js`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`.
- **Build Dependencies / secuencia**:
  - `build:server` (`tsc -p tsconfig.server.json`) → `dist/server.js`/`dist/server/**`.
  - `build:app` (`ng build`) → `dist/app/browser` (servido por el backend bajo `/app/`).
  - `build:css` (`tailwindcss -i ./web/tailwind.css -o ./public/tailwind.css --minify`).
  - `start` = `build:server && node dist/server.js`; `prestart` = `build:css && build:app`.

### APIs Discovered

- **HTTP JSON API** — `server/routes/*.ts` — 28 rutas `/api/*` (workspace, aprobaciones/actividad, IA, terminal) más `/raw/*` y `/mcp`.
- **Server-Sent Events** — `GET /api/events` (store) y `POST /api/ai/analyze` (stream de IA).
- **MCP Streamable HTTP** — `POST/GET /mcp` — 9 herramientas (`notify`, `request_approval`, `list_pending`, `list_approvals`, `resolve_approval`, `wait_for_decision`, `list_intents`, `get_intent`, `read_file`).
- **Estáticos/SPA** — `/app/*` (build Angular con fallback SPA), `/legacy`, `/view`, `/viewer.html`, `/vendor/{mermaid,xterm,fontawesome}`, assets de `public/`.

### Frameworks & Libraries

- Angular 20 (`@angular/core`, `common`, `compiler`, `platform-browser`, `router` ^20.3.0; `@angular/cdk` ~20.2.0).
- Express ^5.3.0 (servidor HTTP).
- TypeScript ~5.9.3.
- Tailwind CSS ^4.3.5 (`tailwindcss`, `@tailwindcss/cli`).
- RxJS ^7.8.2, zone.js ~0.15.0, tslib ^2.8.1.
- mermaid ^12.4.1; `@xterm/xterm` ^5.5.0 y `@xterm/addon-fit` ^0.10.0; node-pty ^1.1.0.
- `@modelcontextprotocol/sdk` ^1.32.2; `@fortawesome/fontawesome-free` ^7.3.1.
- Pruebas/calidad: `@cucumber/cucumber` ^13.3.0, `jasmine-core` ^5.12.0, `karma` ^6.4.0 (+ launcher/coverage/jasmine/html-reporter), `eslint` ^10.16.0, `typescript-eslint` ^8.75.0, `prettier` ^3.10.2, `tsx` ^4.23.15.
- Runtime declarado: Node `>=18` (`engines`); CI usa Node 22.

### Test Coverage

- **Test Directories**: `server/tests/` (unitarias de servidor), `src/app/**/*.spec.ts` (unitarias Angular), `features/` + `features/steps/` (BDD).
- **Test Frameworks**: `node:test` + `tsx` (servidor), Karma + Jasmine + ChromeHeadless (Angular), Cucumber.js 13 + Gherkin en español (BDD).
- **Coverage Config**: sí — `test:server:coverage` usa `--experimental-test-coverage` con `--test-coverage-lines=80` y `coverage-redirect.cjs`; Angular mide con `ng test --code-coverage` en CI (`angular.json` deja `codeCoverage: false` por defecto).

### Code Quality Indicators

- **Linting**: ESLint 10 flat config (`eslint.config.js`) con `@typescript-eslint/parser`; el script `lint` cubre `server`, `cucumber.js` y `server.ts`. Prettier 3 con `.prettierrc.json` (comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF).
- **CI/CD**: `.github/workflows/ci.yml` (GitHub Actions, Node 22): `cucumber-js`, `ng test`, `ng test --code-coverage` (piso 80%), `build:app`, `build:css`. **No hay despliegue**: el repo se ejecuta en local (`npm start`, `127.0.0.1:5600`).
- **Documentation**: `README.md` breve y en español; comentarios de intención abundantes en `server/` y en modelos de UI; los `.feature` documentan el comportamiento esperado.

### Technical Debt Signals

- Mezcla de ESM (`import`/`export`) y CommonJS (`require`/`module.exports`) en los mismos archivos de `server/`; `tsconfig.server.json` con `strict: false` frente a `tsconfig.json` (Angular) `strict: true`.
- UI legada vanilla en `public/index.html` (~900+ líneas visibles, con su propio render Markdown) coexistiendo con la app Angular; se sirve en `/legacy` y duplica lógica de `document-view.models.ts`.
- `src/app/intents/intent-detail/intent-detail.component.ts` está marcado como conservado **sin uso**.
- `project.ts` (`getProjectInfo`) asume una forma de proyecto ajena (carpeta `frontend/`, `src/migrations`, `.nvmrc`, `docker-compose.yml`) que no existe en este repositorio; produce datos parciales.
- `mermaid` está instalado y lo usan las páginas legadas, pero el render Markdown de Angular (`document-view.models.ts`) **no** procesa bloques mermaid (los muestra como código escapado).
- Respuestas de error mixtas: rutas reconciliadas devuelven RFC 9457 (`application/problem+json`), pero varias ramas aún devuelven el legado `{ error }`.
- Pruebas de servidor en `.js` bajo `server/tests` mientras las fuentes son `.ts` (dependencia de `tsx` para cubrir).
- Ausencia de autenticación de usuario: la seguridad se basa en enlace local (localhost/127.0.0.1), `Origin`, token efímero en memoria y token MCP opcional por entorno.

## Handoff Summary

- **Intent-relevant finding**: el visor actual ya expone lectura de intents/etapas/artefactos y un visor de documento con edición (`GET/PUT /api/file`), render Markdown escapado (`src/app/document/models/document-view.models.ts`), zoom, pantalla completa y marcadores (`document-viewer.component.ts`), más un asistente IA flotante global (`app-shell.component.ts` + `ai-view.component.ts`) y una terminal (`terminal-view.component.ts`). **No** existen aún: índice/esquema por encabezados, contador de invariantes `<!-- INVARIANT: ... -->`, filtros rápidos, pestañas Vista Previa/Raw/Diff ni comparación contra versiones previas de la etapa, acciones por bloque (`Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes`), inserción de plantillas de sección, ni panel de herramientas AI-DLC contextual por etapa. El render Angular tampoco dibuja mermaid.
- **Risks / follow-up**:
  - Toda escritura pasa por `x-viewer-token`; el token se obtiene de `/api/overview` solo con `sameOrigin`, y los PUT/DELETE exigen `sameOrigin` + token. Cualquier acción nueva de edición/IA debe respetar ese modelo.
  - La lectura de estado está acoplada a la forma del `aidlc-state.md` y del audit (`server/services/aidlc.ts`); nuevas vistas (diff por etapa) deben derivarse de esos mismos artefactos o de un endpoint nuevo.
  - `GET /api/stage` solo devuelve metadatos de archivos; el contenido se obtiene por `/api/file` (texto) o `/raw/*` (imagen/HTML). Un "diff" requerirá leer versiones/backups o añadir contrato.
  - El asistente IA es global (overlay), no contextual por documento/bloque; "Preguntar IA" por sección necesitará pasar contexto al panel flotante.
  - `mermaid` no se renderiza en Angular: si el nuevo visor debe mostrar diagramas, hay que portar el renderizado (hoy solo en `public/`).
  - `project.ts` y `getProjectInfo` no describen este repo con exactitud; no confiar en sus métricas para decisiones de arquitectura.
  - El repo **sí** tiene CI (`.github/workflows/ci.yml`) aunque la memoria de equipo diga "sin CI/CD": el CI corre calidad, no despliegue.
