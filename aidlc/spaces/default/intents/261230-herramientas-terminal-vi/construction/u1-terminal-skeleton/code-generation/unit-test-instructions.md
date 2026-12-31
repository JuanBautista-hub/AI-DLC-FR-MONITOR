# Instrucciones de pruebas unitarias — u1-terminal-skeleton

## Marco de pruebas y configuración

- **Servidor (Node)**: `node:test` (nativo), archivos `server/tests/*.test.js` en CommonJS `'use strict'`. Los tests cargan el servidor compilado desde `dist/server/services/*` (variable `AIDLC_TEST_SERVER` o valor por defecto `../../dist/server/services`), por lo que el comando incluye `npm run build:server` antes de ejecutar `node --test`. No requiere dependencias de navegador ni PTY real.
- **Angular (SPA)**: Karma + Jasmine (`@angular/build:karma`, `karma.conf.cjs`, ChromeHeadless) con especificaciones `*.spec.ts` junto al componente/servicio. Los modelos puros (`*.models.ts`) se prueban sin Angular ni DOM.
- **BDD**: Cucumber + Gherkin en español (`@cucumber/cucumber`, `tsx/cjs`), `features/*.feature` y `features/steps/*.steps.ts`. Los escenarios de U1 validan la política de allowlist y los modelos puros de preferencias sin navegador.
- **Configuración existente que se reutiliza (sin cambios)**: `package.json`, `karma.conf.cjs`, `cucumber.js`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`. No se añaden dependencias ni archivos de configuración nuevos para U1.

## Cómo ejecutar las pruebas de ESTA unidad

Todos los comandos se ejecutan tal cual desde la raíz del workspace (sin `cd` ni cambios de carpeta). Orden recomendado: BDD (escenarios primero), luego unitarias de servidor y luego unitarias Angular.

1. **Escenarios BDD de la unidad** (ejecutable antes del primer ciclo test-first; al inicio fallan porque la política y los modelos aún no existen — Red):

```bash
npx cucumber-js features/terminal-launcher-allowlist.feature features/terminal-preferences.feature
```

2. **Unitarias e integración de servidor de la unidad** (compila el servidor y ejecuta solo los archivos de prueba de U1 y los de `agent` que U1 modifica):

```bash
npm run build:server && node --test server/tests/terminal-launcher-policy.test.js server/tests/terminal-routes.test.js server/tests/terminal-metrics.test.js server/tests/terminal-context.test.js server/tests/agent.test.js
```

3. **Unitarias Angular de la vista de terminal de la unidad**:

```bash
npx ng test --watch=false --include='src/app/terminal/terminal-view/**/*.spec.ts'
```

4. **Observación de cobertura de la unidad (solo informativa; sin umbral; ejecutar como último comando, sin pasos después)**:

```bash
node --experimental-test-coverage --test-coverage-include="dist/server/services/terminal-*.js" --test server/tests/terminal-launcher-policy.test.js server/tests/terminal-routes.test.js server/tests/terminal-metrics.test.js server/tests/terminal-context.test.js server/tests/agent.test.js
```

## Objetivos de cobertura esperados

- **Piso obligatorio de la organización/equipo**: **80 % de líneas** en la app Angular y en el servidor, verificado en CI antes de integrar a `main`. El piso lo mide Build and Test sobre la **suite completa del proyecto** (`npx ng test --watch=false --code-coverage` + `npm run verify:coverage` con `karma.conf.cjs`; `npm run test:server:coverage` con `--test-coverage-lines=80`), no las ejecuciones por unidad. No se rebaja ni se desactiva ningún umbral para que pase una ejecución por unidad.
- **Estrategia Standard (Test Strategy)**: 5–8 pruebas por componente + pruebas de integración en fronteras clave. Para U1:
  - `terminal-launcher-policy` (servidor): ≥ 6 casos (4 permitidos, rechazos de mayúsculas/caracteres/espacios/no cadena, normalización de ausente).
  - `terminal-routes`/`agent` (servidor): ≥ 8 casos (400 RFC 9457 con campos, sin tocar PTY, 403 origen/token, 400 JSON/límites/`cwd`, 409 input, stop 200/500, `GET /api/agent` extendido, `/api/agent/files`).
  - `terminal-metrics` (servidor): ≥ 5 casos (primer `cpuPct=null`, RAM redondeada, delta CPU, fallo total, parcial).
  - `terminal-context` (servidor): ≥ 8 casos (`ok`/`no-intent`/`unreadable`, `gateState` `ok`/`manual`/`unreadable`, solo `[?]`, artefacto más reciente en inception y construction, sin artefacto, confinamiento).
  - `terminal-preferences.models` (Angular puro): ≥ 6 casos (clave namespaced, saneado, parseo corrupto, tope 20 más reciente primero, sin salida/archivos, degradación).
  - `terminal-preferences.store`: ≥ 5 casos (leer/escribir, cuota, corrupto, no disponible, conservar último lanzador válido).
  - `terminal-api-client.service`: ≥ 8 casos (métodos HTTP, clasificación de errores base C4, SSE compartido sin duplicar, `auditTime(150)` + dedupe, reconexión, temporizador de 5 s).
  - `terminal-feedback`, `launcher-menu`, `agent-terminal-header`, `terminal-xterm-area`: ≥ 5 casos por componente (copy exacto, ARIA, teclado, estados, eventos).
  - `terminal-window`: ≥ 8 casos (transiciones de la máquina de estados, `sessionActive`, inicio/último lanzador, error/reintento/foco, `role="dialog"`, controles deshabilitados).
  - `agent-terminal.component.spec.ts` (existente): mantenido en verde tras el refactor de descomposición.
- Si una ejecución por unidad sale con código distinto de cero solo por el umbral de cobertura con todas las pruebas seleccionadas pasando, se registra con los resultados de la unidad como "umbral de cobertura de suite completa"; no es una prueba fallida.

## Guía de mocks y stubs

- **Servidor**: inyectar dobles por fábrica (`createTerminalService(pty, publish, config, statFile)`, `createSystemMetricsProvider({ cpus, totalmem, freemem })`, `createTerminalContextProvider({ root, readFile, readdir, stat })` o equivalente). Para `node-pty` se puede usar un `PtyPort` falso (sesión con `onData`/`onExit`/`write`/`resize`/`kill` y `pid` falso) o el patrón de `require.cache` de `server/tests/agent.test.js`; nunca abrir un PTY real en pruebas unitarias. `publish` es un `spy` que captura los eventos `{type:'agent', ...}`. Para `os`/`fs` preferir parámetros inyectados a mocks globales.
- **Angular**: usar `HttpTestingController` para `TerminalApiClient`; doble de `ViewerDataService` con un `Subject` para `subscribeEvents()` y `subscribeEventOpenings()` (sin `EventSource` real); doble de `localStorage` (o `Storage` en memoria) con fallos simulables para cuota/no disponible; `localStorage` real solo en pruebas de integración del store limpiando la clave en `afterEach`.
- **BDD**: los pasos importan la política y los modelos puros directamente (sin servidor HTTP ni navegador), coherente con `team-practices.md` ("los modelos puros se prueban sin Angular").

## Gestión de datos de prueba

- Cada prueba de servidor con sistema de archivos crea su propio árbol temporal (por ejemplo `fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-u1-'))`) con el estado `aidlc-state.md`, el cursor `active-intent`, el `aidlc/active-space` y las carpetas de etapa mínimas, y lo elimina en `afterEach`/`after`.
- Datos deterministas (fechas fijas para `mtime` con `utimesSync`, nombres de etapa conocidos) para que la resolución del "`.md` más reciente" sea estable; sin dependencias de la hora actual ni de la máquina.
- No se usan PTY reales, navegadores reales, `localStorage` persistente ni red externa en las pruebas unitarias; las pruebas no dejan archivos en el repositorio salvo los fixtures versionados.
- Textos esperados: exactamente el copy de `interaction-spec.md` (por ejemplo `No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.`, `No se puede iniciar la sesión: el lanzador seleccionado no está permitido.`, `La conexión está tardando más de lo esperado.`).
