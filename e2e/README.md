# Suite E2E local de terminal (`TerminalE2ETestBase`)

Suite local de [Playwright](https://playwright.dev/) (`@playwright/test` como `devDependency`) que
recorre el flujo crítico de `/app/terminal` contra el visor real: abrir la ventana del agente,
iniciar una sesión con el lanzador permitido `Otro (solo terminal)`, ver la sesión en xterm,
observar el aviso y el Gate pendiente del fixture, responder `Approve` y abrir `Revisar artefacto`
en `/app/workspace` comprobando que se muestra el artefacto sintético.

## Prerrequisitos

- **Node.js 20 o superior** (la versión instalada de `@playwright/test` declara `engines.node >= 20`;
  el runtime de la aplicación mantiene `>=18`, y CI usa Node 22). Este es un requisito de la
  herramienta local de pruebas, no de la aplicación.
- **Chrome o Edge instalado en el sistema**. La suite usa el navegador del sistema por canal
  (`chrome` por defecto o `msedge` con `E2E_BROWSER_CHANNEL=msedge`) y **no descarga navegadores**
  ni ejecuta `playwright install`.
- Dependencias instaladas con `npm ci` (o `npm install`). `@playwright/test` está en
  `devDependencies`; `npm ci` no descarga binarios de navegador.
- El puerto local dedicado de la suite libre (por defecto `5617` en `127.0.0.1`).

## Comandos locales

Desde la raíz del workspace:

```bash
# Ejecuta toda la suite E2E local (será la única spec de la suite)
npx playwright test

# Ejecuta solo la spec del flujo crítico
npx playwright test e2e/tests/terminal-critical-flow.spec.ts

# Script local equivalente (no lo ejecuta CI)
npm run test:e2e -- e2e/tests/terminal-critical-flow.spec.ts

# Lista la spec sin arrancar navegador ni servidor
npx playwright test e2e/tests/terminal-critical-flow.spec.ts --list

# Pruebas unitarias de los helpers puros de entorno/prerequisitos/fixture
node --require tsx/cjs --test e2e/helpers/prerequisites.test.js

# Typecheck de la propia suite (los tsconfig existentes no cubren e2e/)
npx tsc --noEmit -p e2e/tsconfig.json
```

Variables de entorno opcionales:

- `E2E_PORT`: puerto local de la suite (entero entre `1024` y `65535`; por defecto `5617`). Un
  valor inválido detiene la ejecución con un mensaje en español.
- `E2E_BROWSER_CHANNEL`: `chrome` por defecto; `msedge` usa Edge del sistema. Cualquier otro
  valor o ausencia cae a `chrome`.

No se admite `E2E_BASE_URL` ni un servidor externo: la suite es dueña de su servidor local.

## Qué hace el ciclo de vida de la suite

`e2e/scripts/global-setup.ts` y `e2e/scripts/global-teardown.ts` (configurados en
`playwright.config.ts`) se encargan de:

1. Validar `E2E_PORT` y `E2E_BROWSER_CHANNEL`.
2. Comprobar que el canal Chrome/Edge del sistema puede lanzarse; si no, falla con un mensaje en
   español `missing-browser` (causa + acción) antes de las aserciones y sin descargar navegadores.
3. Preparar/limpiar el directorio de datos aislado `dist/e2e-data/<run>` (ignorado por Git).
4. Construir `dist/` con `npm run build:server` y `npm run build:app` (no ejecuta `build:css` ni
   `npm start`, para no reescribir `public/tailwind.css`).
5. Arrancar `node dist/server.js` en `127.0.0.1` con el entorno aislado del fixture:
   `PROJECT_ROOT`/`AIDLC_ROOT` apuntando al árbol `aidlc` sintético de
   `e2e/fixtures/project/aidlc`, `AIDLC_DATA_DIR=dist/e2e-data/<run>`, `AIDLC_NO_WATCH=1` y
   `PORT=<E2E_PORT>`.
6. Esperar disponibilidad en `http://127.0.0.1:<puerto>/api/overview` dentro de
   `serverStartTimeoutMs` (180 s). Si el puerto está ocupado, falla el build o el servidor no
   responde, falla con un mensaje en español `missing-server` (URL/puerto + acción).
7. Al terminar, detener el proceso del servidor y eliminar el directorio temporal de la ejecución.
   No toca `data/` ni el árbol `aidlc/` real del proyecto.

El fixture sintético versionado en `e2e/fixtures/project/` contiene el intent activo
`e2e-terminal-fixture`, un `aidlc-state.md` con el Gate pendiente `requirements-analysis` y el
artefacto `inception/requirements-analysis/requirements.md`; no tiene secretos, tokens ni datos
personales y no se modifica durante la suite.

Los artefactos de Playwright (capturas en fallo, salida) quedan bajo `dist/e2e-test-results/`
(ignorado por Git); el reporter es `list`.

## Por qué no corre en CI

Playwright es una herramienta local de desarrollo: no se añade ningún paso de Playwright al
workflow `.github/workflows/ci.yml`, no se instalan navegadores en CI y los gates existentes
(lint, formato, BDD, unitarias y cobertura Angular/servidor con piso del 80 % de líneas y builds)
permanecen intactos. El script `test:e2e` no es invocado por CI.

## Interpretación de fallos de prerequisitos

- **`missing-browser`**: no se encontró Chrome o Edge en el sistema (o no pudo lanzarse). Instala
  el navegador o ejecuta la suite con `E2E_BROWSER_CHANNEL=msedge` (o `chrome`).
- **`missing-server`**: el servidor local de la suite no pudo arrancar o responder en
  `http://127.0.0.1:<puerto>`. Libera el puerto o cámbialo con `E2E_PORT`; si falla el build,
  revisa la salida local de `npm run build:server` y `npm run build:app`.

Los mensajes no incluyen trazas crudas, JSON de error ni secretos. El detalle técnico del
servidor de la suite queda en `dist/e2e-data/<run>/server.log` durante la ejecución y se limpia
en el teardown.
