# Instrucciones de pruebas de integración — Build and Test

> Estrategia activa: **Standard** (5–8 pruebas por componente + pruebas de integración en fronteras clave). Este archivo cubre las fronteras entre unidades y componentes del visor de terminal; las pruebas unitarias por unidad están en `<record>/construction/<unit>/code-generation/unit-test-instructions.md`.

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/verification-command.txt`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/{u1-terminal-skeleton,u2-header-context,u3-window-tools,u4-e2e-playwright}/code-generation/unit-test-instructions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/{u1-terminal-skeleton,u2-header-context,u3-window-tools,u4-e2e-playwright}/code-generation/code-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR1, NFR4, NFR6)
- `package.json`, `karma.conf.cjs`, `cucumber.js`, `playwright.config.ts`
- `aidlc/spaces/default/memory/team.md` (`## Testing Posture`: BDD + TDD por unidad; 80 % líneas Angular y servidor; Playwright E2E local)

## Marco de pruebas y configuración

| Nivel / frontera | Herramienta y configuración | Dónde corre | Comando |
|---|---|---|---|
| BDD de comportamiento (contratos C1–C4, modelos puros U1–U3) | Cucumber + Gherkin en español, `tsx/cjs`; `features/*.feature` + `features/steps/*.steps.ts`; sin navegador ni servidor | Node 22 | `npx cucumber-js` (suite completa) |
| Integración HTTP del servidor (rutas `/api/agent*`, auth `sameOrigin`/`x-viewer-token`, validación de cuerpos, RFC 9457, proveedores de métricas/contexto) | `node:test` + `tsx/cjs`; `PtyPort` falso inyectado (nunca PTY real en unitarias); `server/tests/terminal-routes.test.js`, `server/tests/terminal-context.test.js`, `server/tests/agent.test.js`, etc. | Node 22 | `npm run build:server && node --test server/tests/terminal-launcher-policy.test.js server/tests/terminal-routes.test.js server/tests/terminal-metrics.test.js server/tests/terminal-context.test.js server/tests/agent.test.js` |
| Integración de UI Angular (componentes + servicios + Router + `SelectedDocumentService` + `ConfirmationDialog` + xterm) | Karma + Jasmine, ChromeHeadless real (Chrome 159 en este entorno); `karma.conf.cjs`; specs `*.spec.ts` junto a cada componente/servicio/modelo; dobles de `TerminalApiClient`/`ViewerDataService`/`ResizeObserver`/`documentPictureInPicture`/`navigator.clipboard` según spec | ChromeHeadless (motor de navegador real) | Comandos unitarios de U1/U2/U3 y `npx ng test --watch=false --code-coverage` (suite completa) |
| E2E local del flujo crítico (U4, `TerminalE2ETestBase`) | `@playwright/test` (devDependency), `playwright.config.ts`, `e2e/scripts/global-setup.ts`/`global-teardown.ts`, fixture sintético `e2e/fixtures/project`, spec `e2e/tests/terminal-critical-flow.spec.ts`; servidor aislado propio en `E2E_PORT` (5617) con `AIDLC_DATA_DIR=dist/e2e-data/<run>`; `channel` `chrome` (o `msedge`) del sistema; `headless: true` | Chrome del sistema (motor de navegador real) | `npm run test:e2e -- e2e/tests/terminal-critical-flow.spec.ts` (o `npx playwright test e2e/tests/terminal-critical-flow.spec.ts`) |
| Typecheck/formato de la suite E2E | `e2e/tsconfig.json` nuevo (sin tocar los tsconfig existentes) + Prettier sobre archivos nuevos | Node 22 | `npx tsc --noEmit -p e2e/tsconfig.json` y `npx prettier --check "e2e/**/*.ts" "e2e/**/*.js" "e2e/**/*.md" "e2e/**/*.json" playwright.config.ts` |

Configuración existente reutilizada sin cambios: `karma.conf.cjs`, `cucumber.js`, `tsconfig.json`, `tsconfig.server.json`, `eslint.config.js`, `.prettierrc.json`, `.github/workflows/ci.yml`. U4 añade `playwright.config.ts` y `e2e/tsconfig.json`; no modifica `src/` ni `server/`.

## Cómo ejecutar las pruebas de integración

Todos los comandos se ejecutan tal cual desde la raíz del workspace (`C:\Users\fullstack\Documents\personal\aidlc-viewer`). En PowerShell 5 encadenar con `cmd /c` o ejecutar paso a paso.

### 1. Fronteras de servidor (HTTP + PTY simulado + contexto/Gates)

```
npm run build:server && node --test server/tests/terminal-launcher-policy.test.js server/tests/terminal-routes.test.js server/tests/terminal-metrics.test.js server/tests/terminal-context.test.js server/tests/agent.test.js
```

Cubre: allowlist exacta y revalidación en `TerminalSession` (400 RFC 9457 sin tocar PTY), autorización `sameOrigin`/`x-viewer-token` (403), límites de cuerpo (64/256/4 KB) y JSON inválido (400), input sin sesión (409), stop 200/500 con detalle seguro, `GET /api/agent` extendido en un ciclo con métricas/contexto/Gates y degradación aislada, `GET /api/agent/files`, resolución de Gate/artefacto por `TerminalContextProvider` con confinamiento y solo lectura. Resultado en esta ejecución: **42/42 pass**.

### 2. Fronteras de UI Angular (componentes + servicios + Router/xterm/diálogo)

```
npx ng test --watch=false --include='src/app/terminal/terminal-view/**/*.spec.ts'
```

Cubre la integración de U1–U3: `TerminalWindow` con `TerminalApiClient`/`TerminalXtermArea`/`TerminalHeader`/`QuickCommandBar`/`WindowMenu`/`MoreCommandsMenu`/`ConfirmationDialog`, `TerminalViewComponent` con `Router`/`SelectedDocumentService`, `WorkspaceViewComponent.returnToList()` con `returnTo=/terminal`, búsqueda/exportación/limpieza/rutas/PiP/minimizado/maximizado y selectores accesibles C6. Resultado en esta ejecución: **337/337 SUCCESS** (ChromeHeadless).

Comandos acotados adicionales por unidad (deduplicados de las instrucciones de U2 y U3; se ejecutaron una vez cada uno): ver `test-results.md` § Pruebas por unidad — U2 **173/173 SUCCESS**, U3 **235/235 SUCCESS** tras los loop-backs 1 y 2 (incluye 14 casos de arrastre/redimensionado de la ventana flotante y 7 nuevos del rediseño visual de cabecera/barra/menús).

### 3. Flujo crítico E2E local (navegador real + servidor aislado con fixture)

```
npm run test:e2e -- e2e/tests/terminal-critical-flow.spec.ts
```

- Arranca en `globalSetup`: valida `E2E_PORT` y canal, comprueba lanzamiento de Chrome/Edge del sistema, comprueba puerto libre, construye `dist/` con `npm run build:server` y `npm run build:app` (sin `build:css`/`npm start` para no reescribir `public/tailwind.css`), crea `dist/e2e-data/<run>`, arranca `node dist/server.js` con `PROJECT_ROOT`/`AIDLC_ROOT` del fixture, `AIDLC_DATA_DIR=dist/e2e-data/<run>`, `AIDLC_NO_WATCH=1`, `PORT=<E2E_PORT>` y espera `/api/overview`; traduce fallos a `missing-browser`/`missing-server` en español.
- Recorre: `/app/terminal` → abrir ventana del agente (`agent-terminal-toggle`/`agent-terminal-panel`) → `Iniciar sesión de terminal` → `Iniciar con Otro (solo terminal)` → sesión visible en xterm (`main[aria-label="Salida de la terminal"]`) → chip `Gate: requirements-analysis` (`aria-pressed="true"`) → aviso `role=status[aria-live="polite"]` con `El agente espera tu respuesta: Approve / Request Changes` → `Responder: Approve` y confirmación `Respuesta enviada: Approve` → `Revisar artefacto` → URL `/app/workspace` con `path`, `returnTo=/terminal`, `intent`, `phase`, `stage` (validada con `URL`/`URLSearchParams`) y texto del artefacto del fixture visible.
- `globalTeardown` detiene el árbol de proceso del servidor y limpia `dist/e2e-data/<run>` y `active-run.json`; artefactos de Playwright en `dist/e2e-test-results` (ignorado), reporter `list`. No toca `data/`, `aidlc/` real, `.gitignore` ni CI.
- Resultado en esta ejecución: **1 passed (12,2 s primera pasada; 9,7 s tras loop-back 1; 10,5 s tras loop-back 2)** en Chrome del sistema; helpers puros **10/10** (`node --require tsx/cjs --test e2e/helpers/prerequisites.test.js`); `--list` 1 test; `tsc --noEmit -p e2e/tsconfig.json` sin errores. **Motor de navegador real**: este flujo no se ejecutó en Node ni en un emulador DOM.

### 4. Suite completa y comando de verificación registrado

```
npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css
```

- Ejecuta BDD completo, unitarias Angular con cobertura, piso Angular (`verify:coverage`), unitarias/cobertura de servidor y builds.
- Resultado en esta ejecución: **código 0** en la pasada final tras el loop-back 1 (la spec preexistente `terminal-view.component.spec.ts:696` volvió a fallar de forma intermitente en el primer intento del replay y pasó en el reintento; ver `test-results.md` § Fallo intermitente).

## Objetivos de cobertura esperados

- **Piso del proyecto (equipo/org)**: **80 % de líneas en la app Angular y en el servidor**, verificado sobre la suite completa del proyecto ensamblado (`npx ng test --watch=false --code-coverage` + `npm run verify:coverage` con `karma.conf.cjs`; `npm run test:server:coverage` con `--test-coverage-lines=80`). Resultado actual tras el rediseño: Angular **90,5 %** (6155/6801 líneas; `verify:coverage`: 90.50 %), servidor **91,49 %** de líneas (242/242 pruebas). Los umbrales no se modificaron.
- **Cobertura funcional por unidad**: U4 es `library` (no añade código a `src/`/`server/`): no tiene piso propio de líneas; su objetivo funcional son ≥8 casos `node:test` de helpers (10/10 logrados) y 1 spec E2E del flujo crítico completo (logrado). U1–U3 mantienen sus specs/BDD y el piso global.
- **Cobertura de integración**: fronteras clave cubiertas por los comandos anteriores (42 pruebas de servidor, 337 de terminal Angular, 10 de helpers U4 y 1 E2E real). El detalle por objetivo está en `build-and-test-summary.md` § Target Verification Matrix.

## Gestión de datos y entorno de prueba

- **Datos deterministas**: cada prueba de servidor crea su árbol temporal (`fs.mkdtempSync` en `os.tmpdir()`) y lo elimina; las pruebas de componente usan fixtures inline de `AgentState`/`GatePending`/`TerminalFile`/métricas; los escenarios BDD usan modelos puros sin E/S.
- **Aislamiento de la suite E2E**: fixture sintético versionado en `e2e/fixtures/project/` (`intentSlug = e2e-terminal-fixture`, `active-intent`, `aidlc-state.md` con `## Stage Progress`/`### Inception PHASE`/`- [?] requirements-analysis`, artefacto `inception/requirements-analysis/requirements.md`); servidor propio en `E2E_PORT`; datos aislados en `dist/e2e-data/<run>` (`AIDLC_DATA_DIR`), limpiados en teardown; contexto limpio por test; sin mocks de API/UI ni `waitForTimeout`/atajos de red en el flujo crítico; no se modifica el fixture ni `data/` real.
- **Sin red externa**: todo el tráfico es `127.0.0.1` (loopback); no hay CDN, servicios externos, descargas de navegadores ni secretos en el fixture o los mensajes.
- **Limpieza**: `afterEach`/`ngOnDestroy` liberan temporizadores, observers, listeners, dobles de API y ventanas PiP simuladas; `globalTeardown` mata el proceso del servidor de la suite; no quedan procesos ni archivos versionables fuera de `dist/`.
- **No ejecución en CI**: `.github/workflows/ci.yml` no contiene pasos de Playwright; la suite E2E es local por diseño (`FR8.3`, `AC8.1.3`). El resto de niveles (BDD, Angular, servidor, cobertura y builds) sí se ejecuta en CI en la etapa CI Pipeline posterior.
