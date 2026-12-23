# Test Results — recordatorios-pre-construction

> Ejecutado en la máquina de desarrollo (Windows, PowerShell 5.1) sobre el árbol ensamblado del proyecto, con las unidades de construcción del intent (`u1-pre-construction-backend`, `u1-pre-construction-skeleton`, `u2-pre-construction-banner`, `u3-pre-construction-design-view`) integradas. Fecha de ejecución: 2026-12-22 (UTC).

## Estado del build

| Comando | Exit code | Salida / resultado |
|---|---|---|
| `npm run build:css` | 0 | Tailwind v4.3.5 → `public/tailwind.css` actualizado |
| `npm run build:app` | 0 | `Application bundle generation complete`; salida en `dist/app` (incluye chunk perezoso `design-view-component`); única advertencia: `NG8102` preexistente en `src/app/document/document-content/document-content.component.ts:48` |
| `npm run build:server` | 0 | `tsc -p tsconfig.server.json` sin errores |
| `npm run lint` | 0 | Sin salida (sin errores de ESLint sobre `server`, `src`, `cucumber.js`, `server.ts`) |

## Resultados de pruebas

| Suite | Comando | Total | Pasadas | Fallidas | Omitidas | Exit code |
|---|---|---|---|---|---|---|
| Angular completa (Karma + Jasmine, ChromeHeadless/Chromium 159) | `npx ng test --watch=false --code-coverage` | 633 | 633 | 0 | 0 | 0 |
| Angular Pre-Construction (modelos, servicio, banner, renderer, vista) | `npx ng test --watch=false --include="src/app/pre-construction/**/*.spec.ts"` | 67 | 67 | 0 | 0 | 0 |
| Angular shell (pestaña Diseño y banner) | `npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"` | 11 | 11 | 0 | 0 | 0 |
| Servidor completa (`node:test`, Node 22) | `npm run test:server:coverage` | 176 | 176 | 0 | 0 | 0 |
| Servidor U1 (dominio, artefactos, rutas/SSE) | `node --test server/tests/pre-construction-reminders.test.js server/tests/pre-construction-design.test.js server/tests/pre-construction-routes.test.js` | 51 | 51 | 0 | 0 | 0 |
| BDD completa (Cucumber + Gherkin) | `npx cucumber-js --format summary` | 204 escenarios / 3113 pasos | 204 / 3113 | 0 | 0 | 0 |
| BDD Pre-Construction | `npx cucumber-js features/pre-construction.feature` | 23 escenarios / 430 pasos | 23 / 430 | 0 | 0 | 0 |
| BDD Vista de Diseño | `npx cucumber-js features/design-view.feature` | 13 escenarios / 237 pasos | 13 / 237 | 0 | 0 | 0 |

- La suite BDD completa incluye `features/pre-construction.feature` (23 escenarios, 430 pasos) y `features/design-view.feature` (13 escenarios, 237 pasos), además del resto de features del proyecto.
- Las pruebas de integración de rutas HTTP C1 y SSE C2 están en `server/tests/pre-construction-routes.test.js` y forman parte de los 176 tests de servidor.
- Las pruebas de integración de la vista de Diseño con el servicio C3 están en `src/app/pre-construction/design-view/design-view.component.spec.ts` y `features/design-view.feature`.
- Los hooks BDD de Pre-Construction están aislados por etiqueta (`@pre-construction`, `@design-view`): la suite completa y las features ajenas (`windows-terminal`, `history-diff`) pasan sin contaminación de dobles globales.

## Detalles de fallos

- Ninguno: no hubo pasos fallidos ni comandos con exit code distinto de 0.

## Cobertura

| Ámbito | Comando | Resultado | Piso | Veredicto |
|---|---|---|---|---|
| App Angular | `npx ng test --watch=false --code-coverage` + `npm run verify:coverage` | 89.11 % de líneas (3754/4213) en `coverage/aidlc-viewer-app/lcov.info`; 85.27 % sentencias, 72.13 % ramas, 85.85 % funciones | 80 % | Cumple |
| Servidor | `npm run test:server:coverage` (`--test-coverage-lines=80`) | 91.39 % de líneas (all files); 77.22 % ramas, 78.17 % funciones; unit-área: `pre-construction-reminders.ts` 96.62 %, `pre-construction-design.ts` 93.21 %, `pre-construction-routes.ts` 96.80 % | 80 % | Cumple |

- No se relajó, bajó ni desactivó ningún umbral de cobertura ni de configuración de pruebas.
- No se añadieron pragmas de exclusión de cobertura.

## Matriz de verificación de objetivos (finalizada)

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-01 | NFR6 / `project.md` / Testing Contract | Cobertura de líneas Angular ≥ 80 % | 89.11 % (3754/4213) | `npm run verify:coverage` (exit 0) tras `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T-02 | NFR6 / `project.md` / Testing Contract | Cobertura de líneas servidor ≥ 80 % | 91.39 % (all files) | `npm run test:server:coverage` (exit 0; `--test-coverage-lines=80`) | build-and-test | Met |
| T-03 | `unit-test-instructions.md` U1–U3 | Suite Angular completa en verde | 633/633 SUCCESS | `npx ng test --watch=false --code-coverage` (exit 0) | build-and-test | Met |
| T-04 | `unit-test-instructions.md` U1 + suite servidor | Suite de servidor completa en verde | 176/176 pass, 0 fail, 0 skipped | `npm run test:server:coverage` (exit 0) | build-and-test | Met |
| T-05 | `unit-test-instructions.md` U1–U3 | Escenarios BDD en verde | 204 escenarios y 3113 pasos pasados | `npx cucumber-js --format summary` (exit 0) | build-and-test | Met |
| T-06 | Testing Contract / NFR6 | Build Angular correcto | Exit 0; `dist/app` generado (advertencia NG8102 preexistente) | `npm run build:app` | build-and-test | Met |
| T-07 | Testing Contract / NFR6 | Build servidor correcto | Exit 0 | `npm run build:server` | build-and-test | Met |
| T-08 | `build-instructions.md` | Build CSS correcto | Exit 0 | `npm run build:css` | build-and-test | Met |
| T-09 | `team.md` Code Style / NFR6 | ESLint sin errores | Exit 0 sin salida | `npm run lint` | build-and-test | Met |
| T-10 | `team.md` Code Style (Prettier) | Archivos del trabajo con formato Prettier | `All matched files use Prettier code style!` (exit 0) sobre los archivos del trabajo y `npm run format:check` | `npx prettier --check` sobre archivos modificados/creados (se formatearon 4 archivos de Pre-Construction antes de la verificación final) | build-and-test | Met |
| T-11 | Testing Contract / `team.md` CI | Pruebas en CI antes de fusionar | N/A — el plan no ejecuta CI Pipeline (`ci-pipeline` en `Stages to Skip` de `aidlc-state.md`) | `aidlc-state.md` | — | N/A |
| T-12 | FR4.1–FR4.5, NFR1, NFR2 | Comportamiento UI en motor de navegador real | Specs Angular en ChromeHeadless (Chromium 159) 633/633, incluidas 67 de Pre-Construction y 11 de shell; escenarios BDD que instancian servicio/banner/vista ejecutados en Node con dobles (integración) | `npx ng test --watch=false --code-coverage` (ChromeHeadless); `npx cucumber-js` (Node) | build-and-test | Met |
| T-13 | NFR4 | Errores RFC 9457 400/403/404/409/500 | Cubierto en `server/tests/pre-construction-routes.test.js` y specs de servicio Angular; suites en verde | `npm run test:server:coverage`; `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T-14 | NFR5 | Angular 20 compila; UI legada de `public/` sin cambios funcionales | Build Angular exit 0; sin cambios en `public/index.html` ni `public/viewer.html` | `npm run build:app`; `git status` | build-and-test | Met |
| T-15 | FR1–FR4, NFR1–NFR6 | Todos los IDs cubiertos | pass = true; 25/25 IDs; `uncovered: []`; sin `handed_off` | `aidlc engine sensor-traceability --stage build-and-test`; `cross-unit-traceability.md` | build-and-test | Met |

No queda ningún veredicto `Pending`: todos los objetivos aplicables son `Met` y el único `N/A` (T-11) está justificado porque el plan no ejecuta CI Pipeline.

## Notas de evidencia en navegador

- Las pruebas de comportamiento de UI (banner, vista de Diseño, renderer Mermaid, servicio Angular) se ejecutan con Karma/Jasmine en **ChromeHeadless (Chromium 159.0.0.0)**, un motor de navegador real.
- Los pasos BDD de `features/design-view.feature` y `features/pre-construction.feature` se ejecutan en **Node** con dobles de HTTP/EventSource/portapapeles/confirmación/mermaid; se usan como evidencia de integración, no como evidencia de navegador.

## Limitaciones registradas

- La advertencia `NG8102` de `npm run build:app` corresponde a `src/app/document/document-content/document-content.component.ts:48`, ajena a este trabajo.
- `npm run format:check` pasa; la comprobación Prettier sobre los archivos del trabajo detectó 4 archivos de Pre-Construction (`server/infra/config.ts` y 3 tests de servidor) con formato pendiente. Se formatearon con Prettier (cambios de saltos de línea y ajuste de líneas en `pre-construction-routes.test.js`, sin cambio lógico) y se re-ejecutaron lint, build de servidor y cobertura de servidor.
- Karma informó dos warnings 404 de fuentes Font Awesome (`fa-solid-900.woff2`, `fa-regular-400.woff2`) en la spec del shell; son preexistentes y no afectan al resultado.
- Revisiones advisory de arquitectura con hallazgos abiertos: U1 (5), U2 (2) y U3 (revisión vigente `review-04.md`: 2 Major y 2 Minor); quedan registrados para criterio de la persona y no bloquean este gate.
