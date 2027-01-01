# Instrucciones de build — Build and Test

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/verification-command.txt` (comando de verificación registrado de Construction)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/{u1-terminal-skeleton,u2-header-context,u3-window-tools,u4-e2e-playwright}/code-generation/{code-generation-plan.md,unit-test-instructions.md,code-summary.md}`
- `package.json` (scripts `build:server`, `build:app`, `build:css`, `start`, `test:e2e`) y `angular.json` / `tsconfig.server.json`
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md`
- `.github/workflows/ci.yml` (workflow de calidad existente, sin cambios)
- `e2e/README.md` y `playwright.config.ts` (suite E2E local de U4)

## Prerrequisitos

| Requisito | Valor / comprobación | Notas |
|---|---|---|
| Sistema operativo | Windows local (máquina de desarrollo) | El visor es una herramienta local; CI usa `ubuntu-latest` con Node 22 |
| Node.js | Node 22 (local `v22.19.0`, CI Node 22); el runtime de la app soporta `>=18` | `@playwright/test@1.66.1` (solo devDependency local) declara `engines.node >=20`: se requiere Node 20+ para ejecutar la suite E2E local |
| npm | `npm 11.16.0` (local) | Instalación reproducible desde `package-lock.json` |
| Navegador (solo E2E local) | Chrome o Edge instalado en el sistema; `channel` `chrome` por defecto, `msedge` con `E2E_BROWSER_CHANNEL=msedge` | No se descargan navegadores; no ejecutar `npx playwright install`. Karma usa `ChromeHeadless` (instalado en el entorno) |
| Puerto local | `127.0.0.1:5600` para `npm start` (configurable con `PORT`); `127.0.0.1:5617` para el servidor propio de la suite E2E (`E2E_PORT` opcional) | La suite E2E no reutiliza el servidor real ni el árbol `aidlc/` real |
| Registro npm | Registro público `https://registry.npmjs.org/` para la instalación verificada | `C:\Users\fullstack\.npmrc` (configuración de usuario) apunta a un CodeArtifact privado que devolvió `E401`; no existe `.npmrc` de proyecto. `npm ci --registry=https://registry.npmjs.org/` terminó con código 0 (ver brecha en `test-results.md`) |

## Instalación de dependencias

Desde la raíz del workspace (`C:\Users\fullstack\Documents\personal\aidlc-viewer`), tal cual (sin `cd`):

```
npm ci --registry=https://registry.npmjs.org/
```

- Verificado en Build and Test: `added 861 packages, and audited 868 packages in 33s`, código 0, con el `package-lock.json` actual (incluye `@playwright/test@1.66.1` en `devDependencies`, `@xterm/addon-search` y `@xterm/addon-serialize` en `dependencies`, y el resto de dependencias existentes).
- `npm ci` no ejecuta `playwright install` ni descarga navegadores; los scripts de instalación de paquetes nativos (`node-pty`, `esbuild`, etc.) están cubiertos por la política `allow-scripts` de npm y no afectan a la instalación del visor.
- Si el registro privado de usuario está configurado y devuelve `E401`, usar `--registry=https://registry.npmjs.org/` (como se verificó) o autenticar el registro; no se añadió ningún `.npmrc` al proyecto.
- En CI (Node 22, sin `.npmrc` de proyecto) `npm ci` usa el registro público por defecto e instala `@playwright/test` como devDependency sin descargar navegadores ni ejecutar Playwright.

## Configuración de entorno

- **Aplicación**: sin variables obligatorias. Opcionales existentes: `PORT` (por defecto `5600`), `PROJECT_ROOT`, `AIDLC_ROOT`, `AIDLC_DATA_DIR`, `AIDLC_NO_WATCH` (usadas por el servidor y por la suite E2E al arrancar su servidor aislado; ver `server/infra/config.ts` y `server/infra/db.ts`).
- **Pruebas BDD / unitarias Angular / unitarias de servidor**: no requieren variables de entorno ni servicios externos; usan Karma/ChromeHeadless, `node:test` y Cucumber con `tsx/cjs` ya configurados (`karma.conf.cjs`, `cucumber.js`, `package.json`).
- **Suite E2E local (U4)**: variables opcionales `E2E_PORT` (entero 1024–65535, por defecto `5617`) y `E2E_BROWSER_CHANNEL` (`chrome` por defecto o `msedge`). La propia suite (`e2e/scripts/global-setup.ts` y `global-teardown.ts`) prepara `dist/e2e-data/<run>`, construye la app y el servidor en `dist/`, arranca `node dist/server.js` con `PROJECT_ROOT`/`AIDLC_ROOT` del fixture sintético, `AIDLC_DATA_DIR=dist/e2e-data/<run>`, `AIDLC_NO_WATCH=1` y `PORT=<E2E_PORT>`, y limpia proceso/datos al terminar. No se define `E2E_BASE_URL` ni se reutiliza un servidor externo.
- **No existe `.npmrc` de proyecto**; cualquier autenticación de registro es configuración de usuario/máquina y no se versiona.

## Comandos de build

Todos se ejecutan tal cual desde la raíz del workspace:

| Comando | Qué hace | Salida / verificación |
|---|---|---|
| `npm run build:server` | Compila `server/` a CommonJS con `tsc -p tsconfig.server.json` | `dist/server/**` (ignorado por Git); código 0 |
| `npm run build:app` | Compila la app Angular 20 con `ng build` (incluye `strictTemplates`) | `dist/app/browser/**` (ignorado por Git); código 0; avisos no bloqueantes: `NG8102` preexistente en `src/app/document/document-content/document-content.component.ts:48` y `@xterm/addon-search` como módulo CommonJS/UMD |
| `npm run build:css` | Compila Tailwind 4 desde `web/tailwind.css` a `public/tailwind.css` (archivo versionado) | `public/tailwind.css` actualizado; código 0 |
| `npm run build` | `build:css` + `build:app` | Equivalente a los dos anteriores |
| `npm start` | `prestart` ejecuta `build:css` + `build:app`, y luego `build:server` + `node dist/server.js` | Arranca el visor en `http://127.0.0.1:5600`; **no usar para construir la suite E2E** porque reescribe `public/tailwind.css` versionado |

Notas de build:

- El orden recomendado para verificar sin arrancar servidor es `npm run build:server`, `npm run build:app`, `npm run build:css`.
- Los archivos de la suite E2E (`e2e/**`, `playwright.config.ts`) quedan fuera del bundle Angular y del build de servidor (`e2e/tsconfig.json` es independiente y no modifica `tsconfig.json`/`tsconfig.server.json`).
- `build:app` no incluye `e2e/` ni `@playwright/test`; no hay cambios en `angular.json`, `karma.conf.cjs`, `cucumber.js`, `eslint.config.js` ni `.prettierrc.json`.

## Pasos de verificación del build

1. Instalar dependencias con `npm ci --registry=https://registry.npmjs.org/`.
2. Ejecutar el comando de verificación registrado (compilación, lint, formato, BDD, unitarias/cobertura Angular y servidor, builds):

```
npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css
```

   - En Windows PowerShell 5 no se encadena `&&`; ejecutar con `cmd /c "<comando>"` o cada paso por separado (resultados registrados en `test-results.md`).
   - Resultado verificado en Build and Test: **código 0** (segunda ejecución completa; ver `test-results.md` para el fallo intermitente observado en la primera ejecución y el diagnóstico).
3. Verificación local adicional de la propia suite E2E (fuera de CI):

```
npx tsc --noEmit -p e2e/tsconfig.json
npx prettier --check "e2e/**/*.ts" "e2e/**/*.js" "e2e/**/*.md" "e2e/**/*.json" playwright.config.ts
npx playwright test e2e/tests/terminal-critical-flow.spec.ts --list
npm run test:e2e -- e2e/tests/terminal-critical-flow.spec.ts
```

4. Comprobaciones de alcance: `git diff -- .github/workflows/ci.yml` vacío (sin pasos de Playwright), `package.json` solo con `@playwright/test` en `devDependencies` y script local `test:e2e`, sin cambios en `src/`/`server/` atribuibles a U4, `.gitignore` sin cambios.

## Solución de problemas comunes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `npm ci` falla con `E401` o error de autorización | El registro privado de `C:\Users\fullstack\.npmrc` (CodeArtifact) no está autenticado en la sesión | Ejecutar `npm ci --registry=https://registry.npmjs.org/` (verificado) o autenticar el registro privado; documentar la brecha si persiste |
| `npx playwright test` falla con `missing-browser: ...` | No hay Chrome/Edge en el sistema o el canal configurado no lanza | Instalar Chrome/Edge o ejecutar con `E2E_BROWSER_CHANNEL=msedge`; no ejecutar `playwright install` |
| `npx playwright test` falla con `missing-server: ...` | Puerto `E2E_PORT` (5617 por defecto) ocupado, build de la suite fallido o servidor que no responde en `serverStartTimeoutMs` | Liberar el puerto o usar `E2E_PORT=<otro puerto>`; revisar la salida del build que muestra el mensaje; verificar que no queda un servidor de una ejecución previa |
| `npx playwright test` no reconoce tipos o no encuentra `@playwright/test` | Node < 20 o dependencias no instaladas | Usar Node 22 (local/CI) y ejecutar `npm ci --registry=https://registry.npmjs.org/` |
| `npm run format:check:all` falla en archivos preexistentes con CRLF | Checkout Windows con finales de línea CRLF frente a `endOfLine: lf` de Prettier, en archivos no tocados por el intent | No reformatear archivos ajenos; verificar los archivos de la unidad/etapa con `npx prettier --check`; el comando registrado se ejecutó en verde en la segunda pasada completa |
| `npx ng test` falla intermitentemente en `terminal-view.component.spec.ts:696` (`elementFromPoint`) | Aserción geométrica sobre el menú desplegable que depende del layout/viewport del navegador Karma; vista una vez en la primera pasada completa y no reproducida en dos pasadas completas posteriores ni en la spec aislada (55/55) | Reejecutar la spec/full suite; se documenta como riesgo conocido en `test-results.md` y en el resumen para el gate humano; no se cambió ningún umbral ni se desactivó ninguna prueba |
| Avisos `NG8102` y `@xterm/addon-search` CommonJS/UMD en `build:app` | Avisos no bloqueantes preexistentes (archivo `document-content.component.ts` no tocado; addon aprobado en Q1 = A de U3) | No son errores; el build termina con código 0 |

## Evidencia del build en esta ejecución

| Comando | Resultado | Evidencia |
|---|---|---|
| `npm ci --registry=https://registry.npmjs.org/` | Código 0; 861 paquetes añadidos, 868 auditados | `test-results.md` § Instalación |
| `npm run build:server` | Código 0 | `test-results.md` § Pruebas de servidor (U1) y verificación registrada |
| `npm run build:app` | Código 0; `dist/app/browser` generado; solo avisos no bloqueantes `NG8102` y CommonJS de `@xterm/addon-search` | `test-results.md` § Verificación registrada |
| `npm run build:css` | Código 0; `public/tailwind.css` regenerado | `test-results.md` § Verificación registrada |
| Comando de verificación registrado completo | Código 0 en la segunda ejecución completa | `test-results.md` § Verificación registrada |
