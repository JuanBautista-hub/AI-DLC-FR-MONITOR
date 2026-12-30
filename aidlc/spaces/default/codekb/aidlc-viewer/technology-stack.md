# Technology Stack

## Actualización focalizada — herramientas-terminal-vi (2026-12-30)

`package.json` se releyó completo. Las versiones declaradas de las tablas siguientes siguen coincidiendo con el manifiesto; las instaladas y el lockfile no se verificaron. Cambios y precisiones del área focalizada:

- **Angular 20** (`@angular/core`, `common`, `compiler`, `platform-browser`, `router` `^20.3.0`) con componentes standalone, signals y `HttpClient`; `@angular/cdk ~20.2.0`, RxJS `^7.8.2`, `zone.js ~0.15.0`.
- **xterm**: solo `@xterm/xterm ^5.5.0` y `@xterm/addon-fit ^0.10.0`. No están declarados `@xterm/addon-search`, `@xterm/addon-links` ni `@xterm/addon-serialize`; por tanto búsqueda, enlaces de rutas y exportar buffer no tienen soporte de dependencia hoy.
- **Mermaid**: `mermaid ^12.4.1` está declarado y **sí se importa en Angular** a través de `MermaidRendererComponent`, usado por `TerminalViewComponent` (`terminal-view.component.ts:47,946-952`); la afirmación histórica de "no importado en Angular" no es vigente.
- **SSE**: implementación propia con `SharedEventStream` (`Observable`/`Subject` de RxJS + `EventSource` nativo); no hay librería de SSE adicional.
- **E2E**: no hay `@playwright/test` ni configuración `playwright.config.*` en `package.json` ni en el árbol de código; el directorio `.playwright-mcp/` es caché de herramienta y no forma parte del proyecto. Los escenarios de navegador se apoyan en Karma/Jasmine + specs de aceptación y Cucumber.
- **Backend**: Express `^5.3.0`, `@modelcontextprotocol/sdk ^1.32.2`, `node-pty ^1.1.0` (nativa, degradable a `available:false`), `diff ^9.0.0`; servidor HTTP creado con `node:http` (`server/app.ts`), sin HTTP/2.
- **Pruebas**: `node:test` (servidor), Karma/Jasmine + `karma-coverage` (Angular), Cucumber `^13.3.0` + Gherkin en español con `tsx/cjs` (BDD), ESLint `^10.16.0` + typescript-eslint `^8.75.0`, Prettier `^3.10.2`.
- **Build**: scripts `build:css` (Tailwind `^4.3.5`), `build:server` (`tsc -p tsconfig.server.json`), `build:app` (`ng build`), `prestart`/`start` y `test:*`; `angular.json` mantiene base `/app/` (histórico, no releído).

## Languages and Runtime

| Tecnología | Versión | Uso |
|---|---|---|
| TypeScript | ~5.9.3 (en `package.json`) / 5.9.3 en lockfile | Servidor (`server/**/*.ts`, `server.ts`, compilado con `tsconfig.server.json`) y SPA Angular (`src/**/*.ts`) |
| JavaScript (CommonJS) | Node.js | Pruebas de servidor (`server/tests/*.test.js`), `scripts/*.mjs`, `karma.conf.cjs`, `cucumber.js`, UI heredada en `public/*.html` |
| HTML / CSS | HTML5, Tailwind CSS 4 | `src/index.html`, `src/styles.css`, `web/tailwind.css`, `public/*.html`, `public/tailwind.css` (generado) |
| Gherkin (español) | Cucumber | `features/*.feature` (23 features) |
| Node.js | `engines.node >= 18`; CI usa Node 22 | Runtime del servidor y de las herramientas; usa `node:test`, `node:sqlite` (opcional/experimental) y APIs nativas de `fs`/`http`/`crypto` |

## Frameworks and Libraries

### Backend

| Biblioteca | Versión | Propósito |
|---|---|---|
| express | ^5.3.0 | Servidor HTTP y middleware de la app |
| @modelcontextprotocol/sdk | ^1.32.2 | Servidor MCP Streamable HTTP (`/mcp`) |
| node-pty | ^1.1.0 | Sesión PTY del terminal web (dependencia nativa; degradación a `available: false` si falla) |
| diff | ^9.0.0 | Diferencia de versiones (también usado por el modelo de diff del frontend) |

### Frontend (Angular)

| Biblioteca | Versión | Propósito |
|---|---|---|
| @angular/core, common, compiler, platform-browser, router | ^20.3.0 | SPA standalone, signals, router con carga perezosa, HttpClient |
| @angular/cdk | ~20.2.0 | Overlay/Portal para toasts; estilos `overlay-prebuilt.css` |
| rxjs | ^7.8.2 | Flujos HTTP/SSE, `Subject`/`Observable` de `SharedEventStream` y operadores (`auditTime`, `filter`, `switchMap`, `forkJoin`, `takeUntilDestroyed`) |
| zone.js | ~0.15.0 | Change detection de Angular |
| tslib | ^2.8.1 | Helpers de compilación TypeScript |
| tailwindcss / @tailwindcss/cli | ^4.3.5 | Utilidades CSS y compilación de estilos (`web/tailwind.css` → `public/tailwind.css`) |
| @fortawesome/fontawesome-free | ^7.3.1 | Iconografía servida localmente en `/vendor/fontawesome` y empaquetada en el build Angular |
| mermaid | ^12.4.1 | Renderizado de diagramas en Angular mediante `MermaidRendererComponent` usado por `TerminalViewComponent`; también asset vendor `/vendor/mermaid.js` |
| @xterm/xterm | ^5.5.0 | Emulador de terminal en cliente en `AgentTerminalComponent` (también assets vendor `/vendor/xterm/*`) |
| @xterm/addon-fit | ^0.10.0 | Ajuste automático de dimensiones del terminal |

### Proveedores IA externos (integración por HTTP/SSE)

OpenAI (`api.openai.com/v1`), Google Gemini (`generativelanguage.googleapis.com/v1beta`), Anthropic (`api.anthropic.com/v1`), DeepSeek (`api.deepseek.com/v1`), MiniMax (`api.minimax.io/v1`), Groq (`api.groq.com/openai/v1`), OpenRouter (`openrouter.ai/api/v1`), Ollama local (`127.0.0.1:11434/v1`) y proveedor personalizado compatible OpenAI. La integración se hace con `fetch` global y parsing manual de SSE; no hay SDK de proveedor.

### Herramientas externas invocadas

- **Git CLI**: historial/contenido de artefactos (`git log --raw`, `git cat-file`) y archivos editados (`git status --porcelain=v1 -z`).
- **Windows Terminal (`wt.exe`)**: lanzamiento opcional de ventana/pestaña en Windows desde `/api/windows-terminal`.
- **Shell del sistema**: `cmd.exe` (Windows, con ConPTY) o `bash -l` (Unix) para la sesión PTY; `taskkill /pid ... /T /F` para cerrar el árbol en Windows desde `pty-adapter.ts`.

## Testing and Quality Tooling

| Herramienta | Versión | Uso |
|---|---|---|
| node:test (nativo) | Node 22 en CI | Pruebas del servidor (`server/**/*.test.js`); cobertura con `--experimental-test-coverage --test-coverage-lines=80` y `tsx/cjs` + `server/tests/coverage-redirect.cjs` |
| karma | ^6.4.0 | Runner de pruebas Angular (`karma.conf.cjs`, ChromeHeadless) |
| jasmine-core / karma-jasmine / karma-jasmine-html-reporter | ^5.12.0 / ^5.1.0 / ^2.1.0 | Framework y reportero de especificaciones Angular |
| karma-chrome-launcher | ^3.2.0 | ChromeHeadless en CI (`CHROME_BIN=/usr/bin/google-chrome`) |
| karma-coverage | ^2.2.1 | Cobertura Angular (líneas 80 %, reporteros html/text-summary/lcov) |
| @cucumber/cucumber | ^13.3.0 | Escenarios BDD en español (`features/`, `features/steps/*.ts`) |
| tsx | ^4.23.15 | Carga de step definitions TypeScript (`requireModule: ['tsx/cjs']`) y de módulos TS en cobertura de servidor |
| eslint + typescript-eslint | ^10.16.0 / ^8.75.0 | Lint de `server`, `src`, `cucumber.js`, `server.ts` (`eslint.config.js` flat config) |
| prettier | ^3.10.2 | Formato (`.prettierrc.json`: comillas simples, `;`, 2 espacios, 120 columnas, trailingComma all, LF) |
| @angular/cli / @angular/build / @angular/compiler-cli | ^20.3.0 | Compilación y build de la SPA (`angular.json`) |
| Playwright | no declarado | Sin dependencia ni configuración E2E en `package.json`; las pruebas BDD de navegador actuales invocan Karma + specs de aceptación |

## Build and Configuration Files

- `package.json` scripts: `build:css`, `build:server`, `build:app`, `build`, `prestart`, `start`, `test`, `test:server`, `test:server:coverage`, `test:intents`, `test:pipeline-document`, `test:approvals`, `test:bdd`, `test:bdd:intents`, `test:bdd:pipeline`, `test:bdd:approvals`, `lint`, `format`, `format:check`, `format:check:all`, `format:all`, `verify:coverage`.
- `angular.json`: proyecto `aidlc-viewer-app`, `sourceRoot: src`, `outputPath: dist/app`, `baseHref: /app/`, builder `@angular/build:application`, pruebas con `@angular/build:karma`.
- `tsconfig.json`: `strict: true`, `strictTemplates: true`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, target ES2022, `module: preserve`, `moduleResolution: bundler`.
- `tsconfig.server.json`: target ES2022, `module: CommonJS`, `outDir: dist`, `strict: false`, `noEmitOnError: true`, incluye `server.ts` y `server/**/*.ts` (excluye `server/**/*.test.js`).
- `tsconfig.app.json` / `tsconfig.spec.json`: configuración Angular de aplicación y pruebas.
- `karma.conf.cjs`: Jasmine, ChromeHeadless, cobertura con umbral global de líneas 80 en `coverage/aidlc-viewer-app`.
- `cucumber.js`: `features/steps/**/*.ts` con `tsx/cjs`, formato `progress`.
- `scripts/karma.ai-actions.conf.cjs` y `scripts/karma.terminal-desktop.conf.cjs`: perfiles locales de viewport (1024×768 y 1440×900).
- `eslint.config.js`: flat config para JS CommonJS (`server/**/*.js`, `cucumber.js`), TS de servidor y `src/**/*.ts`.
- `.github/workflows/ci.yml`: CI en `pull_request` y push a `main` con Node 22; pasos: `npm ci`, Lint, Format (`format:check:all`), BDD (`npx cucumber-js`), Unit tests Angular, Coverage Angular (`ng test --code-coverage`), `verify:coverage`, Coverage servidor (`test:server:coverage`), Build Angular, Build CSS.

## Arquitectura de Estilos

- Tailwind v4 en `web/tailwind.css` con `@theme` de tokens de color (`--color-bg`, `--color-panel`, `--color-panel-2`, `--color-border`, `--color-ink`, `--color-dim`, `--color-brand`, `--color-brand-soft`, `--color-green`, `--color-yellow`, `--color-red`, `--color-orange`, `--color-blue`, `--color-violet`) y tema oscuro bajo `.dark`; alias históricos `--bg`, `--panel`, `--border`, `--text`, `--dim`, `--yellow`, `--green`, `--red`, `--blue`, `--orange`.
- `src/styles.css` importa `@angular/cdk/overlay-prebuilt.css`, `@xterm/xterm/css/xterm.css`, `@fortawesome/fontawesome-free/css/all.min.css` y `../public/tailwind.css`, y añade ajustes específicos de componentes (`app-approvals-panel`, `app-terminal-view`, `.agent-terminal-*`, `.workspace-filters`, resaltado de bloques y tokens de código).
- Sin sistema de componentes UI de terceros más allá de Angular CDK Overlay y Tailwind.
