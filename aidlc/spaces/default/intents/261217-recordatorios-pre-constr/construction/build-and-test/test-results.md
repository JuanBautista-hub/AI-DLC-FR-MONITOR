# Test Results — recordatorios-pre-construction

> Ejecutado en la máquina de desarrollo (Windows, PowerShell 5.1) sobre el árbol ensamblado del proyecto, con los tres units (u1-pre-construction-skeleton, u2-pre-construction-banner, u3-pre-construction-design-view) integrados. Fecha de ejecución: 2026-12-18 (UTC).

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
| Angular (Karma + Jasmine, ChromeHeadless/Chromium) | `npx ng test --watch=false --code-coverage` | 589 | 589 | 0 | 0 | 0 |
| Servidor (`node:test`, Node 22) | `npm run test:server:coverage` | 165 | 165 | 0 | 0 | 0 |
| BDD (Cucumber + Gherkin) | `npx cucumber-js` | 203 escenarios / 3837 pasos | 203 / 3837 | 0 | 0 | 0 |

- La suite BDD completa incluye `features/pre-construction.feature` (22 escenarios, 456 pasos) y `features/design-view.feature` (13 escenarios, 263 pasos), además del resto de features del proyecto.
- Las pruebas de integración de rutas HTTP C1 y SSE C2 están en `server/tests/pre-construction-routes.test.js` y forman parte de los 165 tests de servidor.
- Las pruebas de integración de la vista de Diseño con el servicio C3 están en `src/app/pre-construction/design-view/design-view.component.spec.ts` y `features/design-view.feature`.

## Detalles de fallos

- Ninguno: no hubo pasos fallidos ni comandos con exit code distinto de 0.

## Cobertura

| Ámbito | Comando | Resultado | Piso | Veredicto |
|---|---|---|---|---|
| App Angular | `npx ng test --watch=false --code-coverage` + `npm run verify:coverage` | 90.03 % de líneas (3088/3430) en `coverage/aidlc-viewer-app/lcov.info` | 80 % | Cumple |
| Servidor | `npm run test:server:coverage` (`--test-coverage-lines=80`) | 90.55 % de líneas (all files); unit-área: `pre-construction-reminders.ts` 97.00 %, `pre-construction-design.ts` 89.51 %, `pre-construction-routes.ts` 95.25 % | 80 % | Cumple |

- No se relajó, bajó ni desactivó ningún umbral de cobertura ni de configuración de pruebas.
- No se añadieron pragmas de exclusión de cobertura.

## Matriz de verificación de objetivos (finalizada)

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-01 | NFR6 / `project.md` / Testing Contract | Cobertura de líneas Angular ≥ 80 % | 90.03 % (3088/3430) | `npm run verify:coverage` (exit 0) tras `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T-02 | NFR6 / `project.md` / Testing Contract | Cobertura de líneas servidor ≥ 80 % | 90.55 % (all files) | `npm run test:server:coverage` (exit 0; `--test-coverage-lines=80`) | build-and-test | Met |
| T-03 | `unit-test-instructions.md` U1–U3 | Suite Angular completa en verde | 589/589 SUCCESS | `npx ng test --watch=false --code-coverage` (exit 0) | build-and-test | Met |
| T-04 | `unit-test-instructions.md` U1 + suite servidor | Suite de servidor completa en verde | 165/165 pass, 0 fail, 0 skipped | `npm run test:server:coverage` (exit 0) | build-and-test | Met |
| T-05 | `unit-test-instructions.md` U1–U3 | Escenarios BDD en verde | 203 escenarios y 3837 pasos pasados | `npx cucumber-js` (exit 0) | build-and-test | Met |
| T-06 | Testing Contract / NFR6 | Build Angular correcto | Exit 0; `dist/app` generado (advertencia NG8102 preexistente) | `npm run build:app` | build-and-test | Met |
| T-07 | Testing Contract / NFR6 | Build servidor correcto | Exit 0 | `npm run build:server` | build-and-test | Met |
| T-08 | `build-instructions.md` | Build CSS correcto | Exit 0 | `npm run build:css` | build-and-test | Met |
| T-09 | `team.md` Code Style / NFR6 | ESLint sin errores | Exit 0 sin salida | `npm run lint` | build-and-test | Met |
| T-10 | `team.md` Code Style (Prettier) | Archivos del trabajo con formato Prettier | `All matched files use Prettier code style!` (exit 0) sobre los 26 archivos del trabajo | `npx prettier --check` sobre archivos modificados/creados | build-and-test | Met |
| T-11 | Testing Contract / `team.md` CI | Pruebas en CI antes de fusionar | N/A — el plan no ejecuta CI Pipeline (`ci-pipeline` en `Stages to Skip` de `aidlc-state.md`) | `aidlc-state.md` | — | N/A |
| T-12 | FR4.1–FR4.5, NFR1, NFR2 | Comportamiento UI en motor de navegador real | Specs Angular en ChromeHeadless (Chromium) 589/589; escenarios BDD que instancian servicio/banner/vista ejecutados en Node con dobles (integración) | `npx ng test --watch=false --code-coverage` (ChromeHeadless); `npx cucumber-js` (Node) | build-and-test | Met |
| T-13 | NFR4 | Errores RFC 9457 400/403/404/409/500 | Cubierto en `server/tests/pre-construction-routes.test.js` y specs de servicio Angular; suites en verde | `npm run test:server:coverage`; `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T-14 | NFR5 | Angular 20 compila; UI legada de `public/` sin cambios funcionales | Build Angular exit 0; sin cambios funcionales en `public/index.html`/`public/viewer.html` | `npm run build:app`; `git status` | build-and-test | Met |
| T-15 | FR1–FR4, NFR1–NFR6 | Todos los IDs cubiertos | pass = true; 25/25 IDs; `uncovered: []` | `aidlc engine sensor-traceability --stage build-and-test`; `cross-unit-traceability.md` | build-and-test | Met |

No queda ningún veredicto `Pending`: todos los objetivos aplicables son `Met` y el único `N/A` (T-11) está justificado porque el plan no ejecuta CI Pipeline.

## Notas de evidencia en navegador

- Las pruebas de comportamiento de UI (banner, vista de Diseño, renderer Mermaid, servicio Angular) se ejecutan con Karma/Jasmine en **ChromeHeadless (Chromium)**, un motor de navegador real.
- Los pasos BDD de `features/design-view.feature` y `features/pre-construction.feature` se ejecutan en **Node** con dobles de HTTP/EventSource/portapapeles/confirmación/mermaid; se usan como evidencia de integración, no como evidencia de navegador.

## Limitaciones registradas

- `npm run format:check:all` informa de problemas de formato en 29 archivos preexistentes ajenos a este trabajo (p. ej. `src/app/approvals/approvals-panel/approvals-panel.component.spec.ts`, `server/services/watcher.ts`, `features/steps/rediseno-terminal.steps.ts`); no se tocaron porque no forman parte de este trabajo. Los archivos del trabajo sí pasan `prettier --check` (T-10).
- La advertencia `NG8102` de `npm run build:app` corresponde a `src/app/document/document-content/document-content.component.ts:48`, ajena a este trabajo.
