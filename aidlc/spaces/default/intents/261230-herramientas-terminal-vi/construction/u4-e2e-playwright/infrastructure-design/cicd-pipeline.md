# Pipeline de CI/CD — Infrastructure Design (u4-e2e-playwright)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/nfr-design/security-design.md` (NFR2.1–NFR2.5; aislamiento, `AIDLC_DATA_DIR`, build en `dist/`, artefactos, CI intacto)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/nfr-design/logical-components.md` (componentes de la suite, fronteras y decisiones)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/nfr-requirements/security-requirements.md` (NFR2.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/nfr-requirements/tech-stack-decisions.md` (NFR1.x, NFR3.x, NFR4.x, NFR6.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/functional-design/functional-spec.md` (F1–F4, límites y decisiones)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalE2ETestBase`, entregable no-runtime)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C6 selectores/flujo crítico/fallos; CI sin Playwright)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/verification-command.txt` (comando de verificación aprobado)
- `.github/workflows/ci.yml` (workflow de calidad existente, leído completo: 12 pasos, sin despliegue)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (scripts/build/CI existentes)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/nfr-design/traceability.json` (IDs y decisiones)

## Enfoque

U4 **no cambia el pipeline de CI/CD**: se mantiene el único workflow existente `.github/workflows/ci.yml` (GitHub Actions, `ubuntu-latest`, Node 22, `CHROME_BIN=/usr/bin/google-chrome`, `permissions: contents: read`) con gates de calidad en `pull_request` y push a `main`, sin etapas de despliegue, empaquetado ni publicación de artefactos, y **sin ningún paso de Playwright**. U4 añade una suite E2E **local** (kind `library`, `TerminalE2ETestBase`) fuera del bundle de la aplicación: `playwright.config.ts` en la raíz, `e2e/` (specs, helpers, scripts de arranque/parada, fixture sintético, README local), `@playwright/test` como `devDependency` en `package.json`/`package-lock.json` y un script local `test:e2e`. El CI instala la devDependency con el `npm ci` existente (sin descargar navegadores), pero nunca ejecuta Playwright ni cambia sus gates.

## Pipeline actual (`.github/workflows/ci.yml`, sin cambios)

`permissions: contents: read` · `runs-on: ubuntu-latest` · `CHROME_BIN: /usr/bin/google-chrome`

| # | Etapa | Comando | Gate / criterio | Relación con U4 |
|---|---|---|---|---|
| 1 | Checkout | `actions/checkout@v4` | Código de la rama/PR | Incluye los cambios de U4 (`e2e/`, `playwright.config.ts`, fixture, `package.json`/`package-lock.json`) |
| 2 | Node | `actions/setup-node@v4` (node-version 22, cache npm) | Runtime fijado | Sin cambios para U4 |
| 3 | Install | `npm ci` | Dependencias reproducibles desde lockfile | Instala `@playwright/test` como devDependency desde el lockfile; no descarga navegadores ni ejecuta Playwright; requiere lockfile actualizado |
| 4 | Lint | `npm run lint` | ESLint (flat config) sin errores | Sin cambios; los archivos de `e2e/` no están en el alcance del script de lint actual (`server src cucumber.js server.ts`) — se revisan con Prettier/TypeScript localmente (ver más abajo) |
| 5 | Format | `npm run format:check:all` | Prettier sobre los patrones actuales (`src/app/**/*.ts`, `server/**/*.{js,ts}`, `features/steps/**/*.ts`, configs, `package.json`, `angular.json`, CI) | Sin cambios; `e2e/**` y `playwright.config.ts` no entran en los patrones actuales: se validan localmente con `npx prettier --check "e2e/**/*.ts" "playwright.config.ts" "e2e/**/*.md"` (sin modificar el script de CI) |
| 6 | BDD | `npx cucumber-js` | Escenarios Gherkin en español (`features/**`) en verde | Sin cambios; U4 no añade features BDD (su nivel es Playwright local) |
| 7 | Unit tests (Angular) | `npx ng test --watch=false --include='src/app/**/*.spec.ts'` | Karma + Jasmine sin fallos | Sin cambios; U4 no toca `src/` |
| 8 | Coverage (Angular, 80 % line floor) | `npx ng test --watch=false --code-coverage` | Genera cobertura Angular | Sin cambios; cobertura existente intacta |
| 9 | Verify Angular coverage floor | `npm run verify:coverage` | Umbral 80 % de líneas (`karma.conf.cjs` + `scripts/check-coverage.mjs`) | Sin cambios; U4 no rebaja umbrales |
| 10 | Coverage (server, 80 % line floor) | `npm run test:server:coverage` | `node:test` con `--test-coverage-lines=80` sobre `server/**/*.ts` | Sin cambios; U4 no modifica `server/` (242 pruebas existentes siguen en verde) |
| 11 | Build Angular | `npm run build:app` | `ng build` produce `dist/app/browser` | Sin cambios; U4 no es parte del bundle (`e2e/` fuera de `src/`) |
| 12 | Build CSS | `npm run build:css` | Tailwind compila `public/tailwind.css` | Sin cambios; U4 no toca `web/tailwind.css` ni `public/tailwind.css` |

### Mapa etapa → gate (NFR1 y FR8)

| Gate de calidad | Etapas del pipeline | Evidencia esperada en U4 |
|---|---|---|
| Piso del 80 % de líneas Angular y servidor | 8, 9 (Angular) y 10 (servidor) | U4 no añade ni modifica código de `src/`/`server/`; la cobertura y el piso permanecen intactos; sin cambios en `karma.conf.cjs`, `cucumber.js` ni scripts de cobertura |
| BDD, unitarias Angular y de servidor existentes | 6, 7, 10 | Suites existentes en verde tras añadir `@playwright/test` como devDependency y la configuración local de Playwright |
| ESLint + Prettier | 4, 5 | Archivos previos de U4 (`package.json`, `package-lock.json`) conformes; los archivos nuevos de `e2e/`/`playwright.config.ts` se validan localmente con `npx prettier --check` (no entran en los patrones actuales del script; no se modifica el script ni el CI) |
| Builds (Angular y CSS) | 11, 12 | Sin cambios en el bundle; `npm run build:app`/`build:css` en verde |
| Sin Playwright en CI | No hay etapas 13+ | `git diff .github/workflows/ci.yml` vacío; `test:e2e` no lo invoca el workflow; `npm ci` no descarga navegadores ni ejecuta Playwright |
| Dependencia dev acotada | 3 | `package.json`/`package-lock.json` con solo alta `@playwright/test` en `devDependencies` (y script local `test:e2e`); sin altas de runtime; lockfile reproducible |

## Construcción y ejecución local de la suite E2E

1. **Prerequisitos**: Node >= 18 (local), dependencias instaladas con `npm ci` (en el entorno del proyecto puede requerirse `--registry=https://registry.npmjs.org/` si el registro privado de usuario devuelve `E401`, documentando la brecha), Chrome o Edge instalado en el sistema (canal `chrome` por defecto; `E2E_BROWSER_CHANNEL=msedge` para Edge), y el puerto local dedicado disponible (por defecto 5617, `E2E_PORT` opcional). No hace falta `npx playwright install` ni servicios externos.
2. **Comando de la suite**: desde la raíz del workspace, `npm run test:e2e` o `npx playwright test`. El `globalSetup` de la suite:
   - valida `E2E_PORT` (entero 1024–65535; por defecto 5617) y el canal Chrome/Edge configurado; si el navegador no está disponible o falla su lanzamiento, falla con el mensaje en español `missing-browser` (causa + acción: instalar Chrome/Edge o usar `E2E_BROWSER_CHANNEL=msedge`);
   - prepara el fixture sintético (solo lectura) y el directorio de datos aislado `dist/e2e-data/<run>` (ignorado por Git), ejecutando `npm run build:server` y `npm run build:app` para dejar el build actual en `dist/` (sin `npm start`/`build:css`, para no reescribir el archivo versionado `public/tailwind.css`), y arranca `node dist/server.js` con `PROJECT_ROOT`/`AIDLC_ROOT` apuntando al fixture, `AIDLC_DATA_DIR=dist/e2e-data/<run>`, `AIDLC_NO_WATCH=1` y `PORT=<puerto>`; si el puerto está ocupado, el build falla o el servidor no responde dentro de `serverStartTimeoutMs`, falla con el mensaje en español `missing-server` (URL/puerto + acción);
   - en teardown detiene el servidor arrancado y limpia el directorio de datos temporal; nunca toca `data/`, el árbol `aidlc/` real, `src/`, `server/` ni `.gitignore`.
3. **Flujo crítico**: `e2e/tests/terminal-critical-flow.spec.ts` usa solo selectores/roles/nombres/testids de C6 y auto-waiting con `actionTimeoutMs`/`expect.timeout` (`timeout` de test definido en `playwright.config.ts` para cubrir el flujo completo; p. ej. `test.setTimeout`/`timeout` ≥ 2× expectativa): abre `/app/terminal` (baseHref `/app/`), abre la ventana con `agent-terminal-toggle`/`agent-terminal-panel`, pulsa `Iniciar sesión de terminal`, elige `Iniciar con Otro (solo terminal)`, comprueba la sesión en `main[aria-label="Salida de la terminal"]`, el chip `Gate: requirements-analysis` con `aria-pressed="true"` y el aviso `role=status[aria-live="polite"]` con `El agente espera tu respuesta: Approve / Request Changes`, pulsa `Responder: Approve` y comprueba el toast `Respuesta enviada: Approve`, y pulsa `Revisar artefacto` comprobando la navegación a la ruta real del visor bajo `baseHref` (`/app/workspace` con query params `path`, `returnTo=/terminal`, `intent`, `phase`, `stage` codificados — validar con `URL`/`URLSearchParams` y `pathname` que incluya `/workspace`, no una cadena literal `/workspace?...`) y el contenido del artefacto del fixture.
4. **Verificación local adicional de la propia suite** (fuera de CI, sin cambios en scripts existentes):
   - `npx prettier --check "e2e/**/*.ts" "playwright.config.ts" "e2e/**/*.md"` (los archivos nuevos no están cubiertos por `format:check:all` actual);
   - `npx playwright test --list` (Playwright carga/compila la configuración y specs TypeScript) y ejecución real `npx playwright test` si el entorno tiene Chrome/Edge;
   - si no hay navegador disponible en el entorno, registrar la brecha y verificar al menos los helpers puros de prerequisito/mensajes (`missing-browser`/`missing-server`) y la compilación de la suite; no se afirma un paso E2E real no ejecutado.
5. **Comando de verificación registrado de Construction** (sigue siendo el mismo y debe quedar verde tras U4):
   `npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css`
6. **Fixture**: `e2e/fixtures/project/aidlc/spaces/default/intents/active-intent` = `e2e-terminal-fixture`; `.../e2e-terminal-fixture/aidlc-state.md` con `## Current Status` en formato `- **Clave**: valor` (`- **Intent**: e2e-terminal-fixture`, `- **Lifecycle Phase**: INCEPTION`, `- **Current Stage**: requirements-analysis`, `- **Status**: In Progress`) y `## Stage Progress` con `### Inception PHASE` y `- [?] requirements-analysis`; artefacto de texto sintético en `.../e2e-terminal-fixture/inception/requirements-analysis/requirements.md`. No contiene secretos, tokens ni datos personales y no se modifica en la suite.

## Estrategia de despliegue y rollback

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estrategia de despliegue | Ninguna (sin despliegue): suite local ejecutada por el operador; la aplicación sigue ejecutándose con `npm ci`/`npm start` | `requirements.md` NFR6/FR8.3; `team.md ## Deployment`; U4 es no-runtime y no se ejecuta en CI |
| Blue-green / canary / rolling | No aplican | No hay entornos desplegados ni tráfico que conmutar |
| Promoción de entornos | No hay promoción; el CI es efímero y solo de calidad (sin Playwright) | Un único entorno local de desarrollo |
| Rollback | Revertir el commit/PR en la rama del proyecto (GitHub Flow: rama de feature → PR a `main`), incluyendo `package.json`/`package-lock.json` y `e2e/`/`playwright.config.ts`, y volver a ejecutar `npm ci`; no hay datos migrados ni artefactos desplegados | El control de versiones es el mecanismo de rollback; U4 es aditivo y no toca runtime |
| Feature flags | No se introducen | Sin despliegue gradual; la suite se controla por ejecución local y variables `E2E_PORT`/`E2E_BROWSER_CHANNEL` |
| Gestión de artefactos | Sin repositorio de artefactos/imágenes: build local en `dist/`, datos temporales `dist/e2e-data/<run>`, salida de Playwright en `dist/e2e-test-results` (ignorado) y reporter `list`; sin `playwright-report/` versionable ni cambios en `.gitignore` | Mantiene el árbol limpio; todo lo generado por la suite queda bajo `dist/` ignorado o en consola |
| Verificación de dependencia | `@playwright/test` solo en `devDependencies` con versión fijada en `package-lock.json`; si `npm ci`/instalación falla por registro, documentar la brecha en Code Generation sin cambiar de librería ni tocar CI | NFR2.5/NFR6.2; dependencia oficial local sin descargar navegadores |

## Secretos y configuración en CI/CD

- El workflow no usa secretos: `permissions: contents: read` y ningún paso de publicación/despliegue; no hay tokens de despliegue ni credenciales de nube. El `npm ci` existente usa el registro disponible del proyecto y el lockfile; no requiere secretos nuevos.
- U4 no añade secretos ni configuración de CI: el token del visor (`config.token`) es aleatorio por proceso en memoria del servidor local; la suite usa su propio servidor aislado (token en memoria, no persistido) y un fixture sintético sin credenciales; los helpers no imprimen tokens ni cabeceras; las trazas/screenshots se limitan a `dist/e2e-test-results` (ignorado) o reporter `list`.
- Sin archivos de configuración previos modificados: no se tocan `.github/workflows/ci.yml`, `.gitignore`, `karma.conf.cjs`, `cucumber.js`, `tsconfig*.json`, `eslint.config.js` ni `.prettierrc.json`; las únicas altas son `@playwright/test` en `devDependencies`, script local `test:e2e`, `playwright.config.ts` y `e2e/`.
- Convenciones de commit del equipo: Conventional Commits en español (`test(e2e): ...`, `feat(e2e): ...`, `docs(aidlc): ...`); ningún PR se integra sin pasar los gates de `team.md ## Testing Posture` y `## Code Style` (el CI existente).
