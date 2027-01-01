# Unit Test Instructions — u4-e2e-playwright

## Resumen de la unidad

Unidad `u4-e2e-playwright` (kind `library`, complejidad S): construye `TerminalE2ETestBase`, la suite E2E local de Playwright (flujo crítico en `/app/terminal` + `/app/workspace`) y sus helpers puros de entorno/prerequisitos/fixture. No toca `src/`, `server/`, `.github/workflows/ci.yml`, `.gitignore` ni configuración existente de tests; solo añade `@playwright/test` como `devDependency`, script local `test:e2e`, `playwright.config.ts`, `e2e/**` y `e2e/tsconfig.json`.

## Configuración del framework de pruebas

- **Pruebas unitarias de helpers (nivel 1 de esta unidad)**: `node:test` nativo de Node + `tsx/cjs` (ya presente en el proyecto para las pruebas de servidor). Archivo `e2e/helpers/prerequisites.test.js` (CommonJS, `require('node:test')` y `require('node:assert/strict')`, requiere los helpers `.ts` vía `tsx`). No necesita configuración extra: `tsx` ya está en `devDependencies` y el runner es el de Node 22.
- **Prueba E2E local (nivel 2 de esta unidad)**: `@playwright/test` como `devDependency` (única alta en `package.json`/`package-lock.json`), configuración en `playwright.config.ts` de la raíz (`testDir: 'e2e'`, `outputDir: 'dist/e2e-test-results'`, reporter `list`, `use.channel` `chrome`/`msedge` del sistema, `headless: true`, `use.baseURL` local `http://127.0.0.1:<E2E_PORT>` con `E2E_PORT` por defecto `5617`, `use.actionTimeout` y `expect.timeout` = `actionTimeoutMs` (15000), `timeout` de test suficiente para el flujo completo, `globalSetup: e2e/scripts/global-setup.ts`, `globalTeardown: e2e/scripts/global-teardown.ts`; sin `webServer` genérico ni `E2E_BASE_URL` externo; no importa `src/`/`server/`).
- **Typecheck de la propia suite**: `e2e/tsconfig.json` nuevo (sin modificar `tsconfig.json` ni `tsconfig.server.json`), ejecutado con `npx tsc --noEmit -p e2e/tsconfig.json` porque los tsconfig existentes no cubren `e2e/` ni `playwright.config.ts` y `playwright test --list` no hace typechecking.
- **Sin cambios en los runners existentes**: no se tocan `karma.conf.cjs`, `cucumber.js`, `eslint.config.js`, `.prettierrc.json`, `tsconfig.json`, `tsconfig.server.json` ni `.github/workflows/ci.yml`.

## Cómo ejecutar las pruebas de ESTA unidad

Todos los comandos se ejecutan desde la raíz del workspace (`C:\Users\fullstack\Documents\personal\aidlc-viewer`). Cada comando está acotado a esta unidad (rutas exactas de archivo); nunca usar `npm test` sin alcance.

### 1. Verificación previa de runners (ejecutable antes del primer ciclo prueba-primero)

Comando unitario de helpers (fallará en Rojo cuando aún no existan los helpers; en Verde cuando existan y pasen):

```
node --require tsx/cjs --test e2e/helpers/prerequisites.test.js
```

Comando de compilación de la configuración y spec de Playwright (sin lanzar navegador ni servidor):

```
npx playwright test e2e/tests/terminal-critical-flow.spec.ts --list
```

Comando de typecheck de la suite (cuando existan `e2e/tsconfig.json`, helpers, scripts y config):

```
npx tsc --noEmit -p e2e/tsconfig.json
```

### 2. Prueba E2E local del flujo crítico

Comando acotado a la spec de esta unidad (arranca y detiene el servidor aislado de la suite vía `globalSetup`/`globalTeardown`; requiere Chrome o Edge del sistema; nunca descarga navegadores):

```
npx playwright test e2e/tests/terminal-critical-flow.spec.ts
```

Script local equivalente (añadido en `package.json` como script `test:e2e`, no invocado por CI):

```
npm run test:e2e -- e2e/tests/terminal-critical-flow.spec.ts
```

Variables opcionales de entorno para la ejecución local: `E2E_PORT` (entero 1024–65535, por defecto `5617`), `E2E_BROWSER_CHANNEL` (`chrome` por defecto o `msedge`). Sin `E2E_BASE_URL` ni servidor externo: la suite es dueña de su servidor y su directorio de datos aislado `dist/e2e-data/<run>`.

Comprobación de fallos claros (opcional, manual, sin dejar procesos ni temporales): ejecutar con un puerto ocupado o un canal no disponible y comprobar que el fallo previo a las aserciones es el mensaje en español `missing-server` o `missing-browser` con causa y acción recomendada.

### 3. Formato y lint de los archivos nuevos de la unidad

Los patrones de `npm run format:check:all` y `npm run lint` no cubren `e2e/**` ni `playwright.config.ts`: validar los archivos nuevos localmente con

```
npx prettier --check "e2e/**/*.ts" "e2e/**/*.js" "e2e/**/*.md" "e2e/**/*.json" playwright.config.ts
```

(si algún archivo nuevo no está formateado, ejecutar `npx prettier --write` solo sobre esos archivos nuevos y repetir el `--check`).

### 4. Comando de verificación registrado de Construction (no-regresión; el mismo de Build and Test)

`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/verification-command.txt` contiene el comando registrado del intent; Build and Test lo ejecuta sobre el proyecto ensamblado. Su ejecución es responsabilidad de Build and Test; en Code Generation se ejecuta igualmente para confirmar que la unidad no rompe nada:

```
npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css
```

Nota de cobertura: el piso del 80 % de líneas (Angular y servidor) es un objetivo de proyecto que Build and Test verifica sobre la suite completa del proyecto ensamblado; ninguna ejecución acotada a esta unidad lo juzga (esta unidad no añade ni modifica código medido en `src/`/`server/`, por lo que no cambia la cobertura existente). No se relaja ni modifica ningún umbral.

## Objetivos de cobertura esperados

- **Sin piso nuevo propio de U4**: U4 es una unidad `library` de pruebas/configuración; no añade código a `src/` ni a `server/`, por lo que el piso del 80 % de líneas Angular y de servidor permanece igual y lo verifica Build and Test sobre la suite completa.
- **Cobertura funcional de la unidad (objetivo propio, comprobada por los tests de esta unidad)**:
  - Helpers puros (`e2e/helpers/environment.ts`, `prerequisites.ts`, `fixture.ts`): ≥8 casos `node:test` que cubren puerto por defecto 5617, puerto válido personalizado, rechazo de puerto inválido (0, 70000, texto, vacío), canal por defecto `chrome`, `msedge` válido, canal inválido cae a `chrome`, `missing-browser`/`missing-server` con mensajes en español (causa + acción), `ok` sin mensaje, rutas de fixture/artefacto esperadas y que no apuntan al `aidlc/` real. Happy path + casos de error/borde.
  - Spec E2E (`e2e/tests/terminal-critical-flow.spec.ts`): 1 prueba del flujo crítico completo (AC8.1.1) con selectores C6, aserciones de accesibilidad (`role`, `aria-live`, `aria-pressed`), URL `/app/workspace` + `URLSearchParams` y artefacto del fixture; auto-waiting sin `waitForTimeout` ni atajos de API.
- **Escenario real no ejecutado**: si el entorno no dispone de Chrome/Edge del sistema, registrar la brecha en `code-summary.md` (suite compilada/`--list`, typecheck y helpers en verde; sin afirmar un paso E2E real no ejecutado).

## Guía de mocking/stubbing

- **Helpers puros**: no usar red ni navegador; probar `resolveEnvironment(env)`/`validatePort`/`resolveBrowserChannel`/`formatPrerequisiteMessage`/`buildPrerequisiteCheck`/constantes de fixture con entradas controladas (objetos `env` sintéticos) y aserciones exactas de mensajes en español. No se hacen llamadas reales a `/api/overview` ni lanzamientos de navegador en las pruebas unitarias.
- **Spec E2E**: sin mocks de API/UI ni intercepción de red (`page.route`) para el flujo crítico: la prueba usa el visor real (`src/` compilado) y el servidor local aislado (`node dist/server.js` con el fixture). No usar atajos por API (`request`/`fetch`) ni `waitForTimeout`; usar auto-waiting y aserciones de Playwright.
- **Aislamiento del servidor**: no reutilizar el servidor del operador ni el puerto 5600; el setup/teardown de la suite es dueño del proceso y de `dist/e2e-data/<run>`. No escribir en `data/` ni en el árbol `aidlc/` real.

## Gestión de datos de prueba

- Fixture estático sintético versionado en `e2e/fixtures/project/`:
  - `aidlc/spaces/default/intents/active-intent` con una línea `e2e-terminal-fixture`;
  - `aidlc/spaces/default/intents/e2e-terminal-fixture/aidlc-state.md` con `## Current Status` en formato `- **Clave**: valor` (`- **Intent**: e2e-terminal-fixture`, `- **Lifecycle Phase**: INCEPTION`, `- **Current Stage**: requirements-analysis`, `- **Status**: In Progress`) y `## Stage Progress` con `### Inception PHASE` y `- [?] requirements-analysis`;
  - `aidlc/spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md` con texto sintético estable en español, sin secretos, tokens ni datos personales.
- La estructura debe ser compatible con `parseState`/`resolveArtifact` de `server/services/terminal-context.ts` (fase `inception`: `intentDir/<phase>/<gateId>/*.md`), de modo que el Gate sea `requirements-analysis` y el artefacto sea `aidlc/spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md` con `artifactExists=true`.
- Datos de ejecución de la suite: `dist/e2e-data/<run>` (ignorado por Git), creado/reseteado por el setup y eliminado por el teardown; salida de Playwright en `dist/e2e-test-results` (ignorado), reporter `list`; sin cambiar `.gitignore`.
- El fixture no se modifica durante la suite; cada test de Playwright usa su propio contexto limpio.
