# Resumen de Code Generation — u4-e2e-playwright

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/code-generation/code-generation-plan.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/code-generation/unit-test-instructions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/functional-design/{functional-spec.md,rules.md,entities.md}`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/nfr-design/{security-design.md,logical-components.md}`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C6)

## Archivos creados

- `playwright.config.ts` — configuración local de Playwright (`testDir: 'e2e'`, `testMatch: '**/*.spec.ts'`, `outputDir: 'dist/e2e-test-results'`, reporter `list`, `baseURL` local con `E2E_PORT`, canal `chrome`/`msedge` del sistema, `headless: true`, `actionTimeout` y `expect.timeout` de 15000 ms, `timeout` de test de 90000 ms, `globalSetup`/`globalTeardown` propios; sin `webServer` genérico ni `E2E_BASE_URL`).
- `e2e/helpers/environment.ts` — entorno local (`E2E_PORT` validado 1024–65535 con default 5617, `baseUrl` de loopback, resolución de canal `chrome`/`msedge` con fallback a `chrome`, timeouts por defecto).
- `e2e/helpers/prerequisites.ts` — modelo `E2EPrerequisiteCheck` (`ok`/`missing-browser`/`missing-server`), mensajes exactos en español con causa y acción recomendada, `buildPrerequisiteCheck` y `assertPrerequisites`.
- `e2e/helpers/fixture.ts` — constantes del fixture sintético (`intentSlug`, `pendingGateStage`, `artifactPath`, `expectedArtifactSnippet`), rutas confinadas a `e2e/fixtures/project` y comprobaciones de que no apuntan al `aidlc/` real.
- `e2e/helpers/prerequisites.test.js` — 10 pruebas unitarias `node:test` de los helpers puros (puerto por defecto/personalizado/inválidos, canal por defecto/`msedge`/inválido, mensajes `missing-browser`/`missing-server`, `ok` sin mensaje y rutas del fixture).
- `e2e/scripts/global-setup.ts` — valida entorno y fixture, comprueba el lanzamiento de Chrome/Edge del sistema (sin descargar navegadores), comprueba el puerto libre, construye `dist/` con `npm run build:server` y `npm run build:app`, prepara `dist/e2e-data/<run>`, arranca `node dist/server.js` con el entorno aislado (`PROJECT_ROOT`/`AIDLC_ROOT` del fixture, `AIDLC_DATA_DIR`, `AIDLC_NO_WATCH=1`, `PORT`), espera `/api/overview` y traduce fallos a `missing-browser`/`missing-server` en español; persiste el estado activo para el teardown.
- `e2e/scripts/global-teardown.ts` — detiene el proceso del servidor de la suite (árbol completo en Windows) y limpia `dist/e2e-data/<run>` y el puntero `active-run.json`.
- `e2e/fixtures/project/aidlc/spaces/default/intents/active-intent` — `e2e-terminal-fixture`.
- `e2e/fixtures/project/aidlc/spaces/default/intents/e2e-terminal-fixture/aidlc-state.md` — `## Current Status` en formato `- **Clave**: valor` (`Lifecycle Phase: INCEPTION`, `Current Stage: requirements-analysis`, `Status: In Progress`) y `## Stage Progress` con `### Inception PHASE` y `- [?] requirements-analysis`.
- `e2e/fixtures/project/aidlc/spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md` — artefacto sintético en español sin secretos ni datos personales.
- `e2e/tests/terminal-critical-flow.spec.ts` — spec E2E del flujo crítico con selectores accesibles/testids de C6 y auto-waiting: abrir `/app/terminal`, abrir la ventana del agente, `Iniciar sesión de terminal`, `Iniciar con Otro (solo terminal)`, sesión visible en xterm, chip `Gate: requirements-analysis` con `aria-pressed="true"`, aviso `role=status`/`aria-live="polite"` con `El agente espera tu respuesta: Approve / Request Changes`, `Responder: Approve` con confirmación `Respuesta enviada: Approve`, y `Revisar artefacto` verificando `/app/workspace` + `URLSearchParams` (`path`, `returnTo`, `intent`, `phase`, `stage`) y el texto del artefacto en el visor.
- `e2e/tsconfig.json` — typecheck propio de `e2e/` y `playwright.config.ts` (sin modificar los tsconfig existentes).
- `e2e/README.md` — prerrequisitos (Node >= 20 para Playwright, Chrome/Edge del sistema, `npm ci`), comandos locales, variables opcionales, ciclo de vida del servidor aislado, artefactos y motivo por el que no corre en CI.

## Archivos modificados

- `package.json` — alta de `@playwright/test` en `devDependencies` y script local `"test:e2e": "playwright test"` (no referenciado por CI). No se tocaron dependencias de runtime ni scripts existentes.
- `package-lock.json` — versión resuelta de `@playwright/test` (1.66.1), `playwright` y `playwright-core`; solo esa alta.

No se modificaron `src/`, `server/`, `.github/workflows/ci.yml`, `.gitignore`, `tsconfig.json`, `tsconfig.server.json`, `karma.conf.cjs`, `cucumber.js`, `eslint.config.js`, `.prettierrc.json`, `README.md` ni `public/tailwind.css` de forma intencionada.

## Decisiones clave

- **Suite local y CI intacto**: `@playwright/test` solo en `devDependencies`, `playwright.config.ts` y `e2e/` fuera del bundle; ningún paso nuevo en `.github/workflows/ci.yml`; `e2e/README.md` documenta comandos, prerrequisitos y por qué no corre en CI.
- **Navegador del sistema**: canal `chrome` por defecto y `msedge` con `E2E_BROWSER_CHANNEL=msedge`; `globalSetup` lanza el canal configurado para comprobar disponibilidad antes de las aserciones y falla con `missing-browser` en español. Sin `playwright install` ni descarga de navegadores.
- **Servidor y datos aislados**: `globalSetup`/`globalTeardown` propios (sin `webServer` genérico), puerto dedicado validado (`E2E_PORT`, default 5617), datos en `dist/e2e-data/<run>` mediante `AIDLC_DATA_DIR`, `AIDLC_NO_WATCH=1`, build con `npm run build:server` + `npm run build:app` (sin `build:css` ni `npm start`), parada del proceso y limpieza en teardown. No se toca `data/` ni el árbol `aidlc/` real.
- **Fixture determinista**: intent sintético `e2e-terminal-fixture`, Gate pendiente `requirements-analysis` en fase `INCEPTION` y artefacto existente; estructura compatible con `parseState`/`resolveArtifact` de `server/services/terminal-context.ts`.
- **Flujo crítico real sin atajos**: solo UI real, selectores accesibles/testids de C6 y auto-waiting de Playwright (`expect(locator)...`, `toHaveURL`, `toHaveAttribute`), sin `waitForTimeout`, sin `request`/`fetch` y sin mocks de API/UI; `outputDir` y capturas bajo `dist/` ignorado y reporter `list`.

## Desviaciones del plan

- **Registro npm y versión de Node**: `npm install --save-dev @playwright/test` contra el registro privado de `C:\Users\fullstack\.npmrc` devolvió `E401`; se instaló con `--registry=https://registry.npmjs.org/` como en U3 (brecha del registro privado ya conocida). La versión instalada `@playwright/test@1.66.1` declara `engines.node >= 20`; local y CI usan Node 22 (`v22.19.0` local), mientras el runtime de la aplicación mantiene `>=18`. Se documenta como requisito de la herramienta local de pruebas en `e2e/README.md`.
- **`PROJECT_ROOT` del servidor de la suite y `artifactPath` relativo a la raíz AI-DLC**: el plan fijaba `PROJECT_ROOT=<fixtureProject>` y `artifactPath=aidlc/spaces/...`. Con esa combinación, `terminal-context.ts` devuelve `artifactPath` relativo a `projectRoot` (`aidlc/spaces/...`), pero el visor resuelve `/api/file` relativo a `AIDLC_ROOT` y rechaza esa ruta con 400 (`Solicitud no válida` al mostrar el artefacto en `/app/workspace`). Para cumplir AC8.1.1 sin modificar runtime (`src/`/`server/` fuera del alcance de U4), el setup arranca el servidor aislado con `PROJECT_ROOT=<fixtureProject>/aidlc` y `AIDLC_ROOT=<fixtureProject>/aidlc`, de modo que `terminal-context.ts` devuelve `artifactPath=spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md` (convención que sí consume `/api/file`) y el visor muestra el artefacto. Las rutas del fixture siguen siendo `e2e/fixtures/project/aidlc/...` y `e2e/helpers/fixture.ts` exporta `artifactPath` en esa forma relativa a la raíz; `e2e/helpers/prerequisites.test.js` verifica el valor actualizado y que las rutas siguen confinadas al fixture. Hallazgo de integración a revisar fuera de U4: la diferencia de convención entre `terminal-context.ts` (relativa a `PROJECT_ROOT`) y `/api/file` (relativa a `AIDLC_ROOT`).
- **Selectores C6 con diferencias en el runtime actual**: el menú de lanzadores expone `Iniciar con Otro (solo terminal)` con `role="menuitem"` (C6 lo describe como `button`), y `<app-agent-terminal id="agent-terminal-panel">` no lleva `data-testid="agent-terminal-panel"` ni tiene caja propia (la ventana visible es el diálogo interno). La spec usa `.or()` entre `button` y `menuitem` por nombre accesible, verifica el contenedor C6 por `#agent-terminal-panel`/`[data-testid="agent-terminal-panel"]` y comprueba la visibilidad del diálogo `Terminal del agente`, sin modificar `src/`.
- **`testMatch: '**/*.spec.ts'`** añadido en `playwright.config.ts` para que Playwright no intente ejecutar `e2e/helpers/prerequisites.test.js` (pruebas `node:test`).

## Pruebas ejecutadas (resultados reales)

- **Rojo inicial (paso 3)**: `node --require tsx/cjs --test e2e/helpers/prerequisites.test.js` falló con `Cannot find module './environment.ts'`; `npx playwright test e2e/tests/terminal-critical-flow.spec.ts --list` falló con `Cannot find module '../helpers/fixture'` (pruebas escritas antes de implementar).
- **Helpers puros (verde)**: `node --require tsx/cjs --test e2e/helpers/prerequisites.test.js` — **10/10 pruebas en verde**.
- **Typecheck de la suite**: `npx tsc --noEmit -p e2e/tsconfig.json` — **verde, sin errores**.
- **Listado de la spec**: `npx playwright test e2e/tests/terminal-critical-flow.spec.ts --list` — **1 test en 1 archivo**.
- **E2E real**: `npx playwright test e2e/tests/terminal-critical-flow.spec.ts` — **1 passed (9.6s)** con Chrome del sistema (`C:\Program Files\Google\Chrome\Application\chrome.exe`, canal `chrome`), incluyendo build y servidor aislado en `globalSetup` y limpieza en `globalTeardown`. La URL final verificada fue `/app/workspace` con `path=spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md`, `returnTo=/terminal`, `intent=e2e-terminal-fixture`, `phase=INCEPTION` y `stage=requirements-analysis`, y el texto del artefacto visible en el visor.
- **Fallo claro de puerto ocupado**: con un listener local en `127.0.0.1:5618` y `E2E_PORT=5618`, la suite falló antes de las aserciones con el mensaje en español `missing-server: El servidor local del visor no disponible...` (URL, puerto, causa «el puerto está ocupado por otro proceso» y acción recomendada) y código de salida 1; sin dejar procesos ni directorios temporales.
- **Fallo claro de `E2E_PORT` inválido**: con `E2E_PORT=0`, falló antes de arrancar con `El puerto E2E_PORT no es válido: debe estar entre 1024 y 65535. Ajusta E2E_PORT o elimínalo para usar el valor por defecto 5617.` y código 1.
- **Formato de los archivos nuevos**: `npx prettier --write` y `npx prettier --check "e2e/**/*.ts" "e2e/**/*.js" "e2e/**/*.md" "e2e/**/*.json" playwright.config.ts package.json` — **verde** (`All matched files use Prettier code style!`).
- **Comando de verificación registrado** ejecutado completo vía `cmd /c` (PowerShell no acepta `&&` encadenado): **código 0**.
  - `npm run lint` — verde.
  - `npm run format:check:all` — verde.
  - `npx cucumber-js` — **280 escenarios / 4492 pasos en verde**.
  - `npx ng test --watch=false --code-coverage` — **TOTAL: 931 SUCCESS**.
  - `npm run verify:coverage` — verde; **Cobertura Angular: 90.33 % (6051/6699 líneas)**.
  - `npm run test:server:coverage` — **242/242 pass, 0 fail**; cobertura de servidor **91.53 % de líneas**, 77.13 % ramas, 80.18 % funciones.
  - `npm run build:app` — verde (avisos no bloqueantes preexistentes: NG8102 en `document-content.component.ts` y CommonJS de `@xterm/addon-search`).
  - `npm run build:css` — verde.

## Pruebas escritas no ejecutadas o brechas honestas

- **`missing-browser` real no provocado**: la máquina tiene Chrome y Edge instalados (`chrome` y `msedge` disponibles), por lo que el camino de fallo real `missing-browser` no se pudo disparar sin desinstalar o alterar el entorno; la comprobación de lanzamiento existe en `e2e/scripts/global-setup.ts` y el mensaje/estado `missing-browser` está cubierto por las pruebas unitarias de `e2e/helpers/prerequisites.test.js`.
- **`npm ci` contra el registro privado**: no se validó la autenticación del registro CodeArtifact de `C:\Users\fullstack\.npmrc` (devolvió E401); la instalación de `@playwright/test` se hizo contra `registry.npmjs.org`, con `package-lock.json` actualizado y URLs `resolved` de npm público, igual que U3. CI usa Node 22 y ejecuta `npm ci` sin pasos de Playwright.
- **Playwright no se ejecuta en CI** por decisión de diseño (AC8.1.3); la verificación en CI cubre lint, formato, BDD, unitarias/cobertura Angular y servidor y builds existentes.
- La spec E2E usa `#agent-terminal-panel`/`[data-testid="agent-terminal-panel"]` y `role="menuitem"`/`button` acoplados por nombre accesible debido a las diferencias del runtime descritas en Desviaciones; si el runtime añade `data-testid="agent-terminal-panel"` o cambia el rol del menú a `button`, la spec sigue funcionando.

## Trazabilidad

- `traceability.json` actualizado con todas las filas `OK` apuntando a archivos existentes de la unidad (`e2e/**`, `playwright.config.ts`, `package.json`).
- `source-manifest.json` declara todas las rutas de aplicación/configuración creadas o modificadas por U4: `package.json`, `package-lock.json`, `playwright.config.ts` y los archivos de `e2e/**`.
