# Build and Test Summary — recordatorios-pre-construction

> Fuentes: `u1-pre-construction-backend/code-generation/code-summary.md`, `u1-pre-construction-skeleton/code-generation/code-summary.md`, `u2-pre-construction-banner/code-generation/code-summary.md`, `u3-pre-construction-design-view/code-generation/code-summary.md`, los `code-generation-plan.md` y `unit-test-instructions.md` de esas unidades, `requirements.md` y `aidlc-state.md`.

## Estado general del build y prerequisitos

- **Build**: correcto. `npm run build:css`, `npm run build:app` y `npm run build:server` terminan con exit 0 (ver `build-instructions.md` y `test-results.md`).
- **Prerrequisitos**: Node.js 22 + npm (`npm ci`), ChromeHeadless para Karma, sin variables de entorno obligatorias, sin servicios externos ni contenedores (ejecución local en `127.0.0.1:5600`).
- **Plan**: scope `refactor` (13 etapas: 12 completadas + `build-and-test`); `ci-pipeline` está en `SKIP` (el plan no ejecuta CI Pipeline); `nfr-requirements`, `nfr-design` e `infrastructure-design` en `SKIP`.
- **Estrategia de pruebas**: Standard (5-8 pruebas por componente, unitarias + integración en fronteras clave); **Profundidad**: Standard.
- **Autonomía de Construction**: `autonomous`; checkpoints habilitados; iteración `unit-major` serial.

## Inventario de tipos de prueba generados

| Tipo | Archivos / origen | Comando |
|---|---|---|
| Unitarias de servidor (`node:test`) | `server/tests/pre-construction-reminders.test.js`, `server/tests/pre-construction-design.test.js` (+ suite de servidor existente) | `npm run test:server:coverage` |
| Integración de servidor (rutas HTTP C1 y SSE C2) | `server/tests/pre-construction-routes.test.js` | `npm run test:server:coverage` |
| Unitarias Angular (Karma + Jasmine, ChromeHeadless) | `src/app/pre-construction/**/*.spec.ts` (modelos, servicio, banner, renderer Mermaid, vista de Diseño) y `src/app/app-shell/app-shell.component.spec.ts` | `npx ng test --watch=false --code-coverage` |
| BDD (Cucumber + Gherkin en español) | `features/pre-construction.feature` (23 escenarios), `features/design-view.feature` (13 escenarios) y el resto de `features/*.feature` (204 escenarios en total) | `npx cucumber-js` |
| Integración de instrucciones (Standard) | `integration-test-instructions.md` | — |
| Performance / Security test instructions | No generadas: requieren estrategia Comprehensive y no existe una etapa/NFR de rendimiento o seguridad propia en este plan (NFR3 de `requirements.md` se valida con las pruebas de rutas/vista). | — |

## Expectativas de cobertura

- **Proyecto**: piso de 80 % de líneas en la app Angular y en el servidor (Testing Contract de los planes de code-generation, `project.md` Mandated y `requirements.md` NFR6), verificado por Build and Test sobre la suite completa.
- **Unidades**: los comandos unitarios de cada unidad no fijan umbral (el piso es del proyecto); las specs de U1, U2 y U3 se ejecutan dentro de la suite Angular/servidor completa.
- **Resultado**: Angular 89.11 % de líneas (3754/4213, `verify:coverage` exit 0); servidor 91.39 % de líneas (`test:server:coverage` con `--test-coverage-lines=80`, exit 0).

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-01 | `requirements.md` NFR6, `project.md` Mandated, Testing Contract (planes U1–U3) | Cobertura de líneas Angular ≥ 80 % en la suite completa | 89.11 % (3754/4213 líneas) | `npx ng test --watch=false --code-coverage` + `npm run verify:coverage` (exit 0); `test-results.md` | build-and-test | Met |
| T-02 | `requirements.md` NFR6, `project.md` Mandated, Testing Contract (planes U1–U3) | Cobertura de líneas servidor ≥ 80 % en la suite completa | 91.39 % (all files) | `npm run test:server:coverage` (`--test-coverage-lines=80`, exit 0); `test-results.md` | build-and-test | Met |
| T-03 | `unit-test-instructions.md` (U1, U2, U3) | Suite completa de pruebas Angular en verde, sin regresiones | 633/633 SUCCESS (0 fallos) | `npx ng test --watch=false --code-coverage` (exit 0); `test-results.md` | build-and-test | Met |
| T-04 | `unit-test-instructions.md` (U1) y suite de servidor | Suite completa de pruebas de servidor en verde, sin regresiones | 176/176 pass, 0 fail, 0 skipped | `npm run test:server:coverage` (exit 0); `test-results.md` | build-and-test | Met |
| T-05 | `unit-test-instructions.md` (U1, U2, U3) | Escenarios BDD en verde (incluye `pre-construction.feature` y `design-view.feature`) | 204 escenarios (204 passed), 3113 pasos (3113 passed) | `npx cucumber-js --format summary` (exit 0); `test-results.md` | build-and-test | Met |
| T-06 | Testing Contract y NFR6 (calidad y build) | Build Angular correcto | Exit 0; `dist/app` generado (solo advertencia NG8102 preexistente en `document-content.component.ts`) | `npm run build:app`; `test-results.md` | build-and-test | Met |
| T-07 | Testing Contract y NFR6 | Build de servidor correcto | Exit 0 | `npm run build:server`; `test-results.md` | build-and-test | Met |
| T-08 | `build-instructions.md` | Build de CSS correcto | Exit 0; `public/tailwind.css` actualizado | `npm run build:css`; `test-results.md` | build-and-test | Met |
| T-09 | `team.md` Code Style, NFR6 | ESLint sin errores | Exit 0 sin salida | `npm run lint`; `test-results.md` | build-and-test | Met |
| T-10 | `team.md` Code Style (formato Prettier antes de integrar) | Archivos creados/modificados por este trabajo con formato Prettier | `All matched files use Prettier code style!` (exit 0) | `npx prettier --check` sobre los archivos del trabajo + `npm run format:check`; `test-results.md` | build-and-test | Met |
| T-11 | Testing Contract («Run the selected tests in CI before merge» / `team.md` CI) | Ejecutar las pruebas en CI antes de fusionar | N/A — el plan no ejecuta CI Pipeline (`aidlc-state.md`: `ci-pipeline` en `Stages to Skip`) | `aidlc-state.md`; `build-and-test-summary.md` | — | N/A |
| T-12 | `requirements.md` FR4.1–FR4.5, NFR1, NFR2 (comportamiento UI en navegador) | Comportamiento del banner y la vista de Diseño verificado en motor de navegador real | Specs Angular ejecutadas en ChromeHeadless (Chromium 159): 633/633 (67 Pre-Construction, 11 shell); los pasos BDD que instancian servicio/banner/vista corren en Node con dobles (evidencia de integración) | `npx ng test --watch=false --code-coverage` (ChromeHeadless); `npx cucumber-js` (Node); `test-results.md` | build-and-test | Met |
| T-13 | `requirements.md` NFR4 (errores RFC 9457) | Errores de la API como `application/problem+json` con 400/403/404/409/500 | Cubierto por `server/tests/pre-construction-routes.test.js` y pruebas del servicio Angular (`Problem`) — 176/176 servidor, 633/633 Angular | `npm run test:server:coverage`; `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T-14 | `requirements.md` NFR5 (Angular 20 + `npm start` + UI legada intacta) | App Angular 20 compila y la UI legada de `public/` no recibe cambios funcionales | Build Angular exit 0; sin cambios funcionales en `public/index.html` ni `public/viewer.html` | `npm run build:app`; `git status`; `test-results.md` | build-and-test | Met |
| T-15 | `requirements.md` FR1–FR4, NFR1–NFR6 | Todos los IDs del alcance construidos o `N/A` justificado; sin IDs sin cubrir | pass = true; 25/25 IDs cubiertos; `uncovered: []`; sin `handed_off` | `aidlc engine sensor-traceability --stage build-and-test`; `cross-unit-traceability.md` | build-and-test | Met |

## Evaluación de disponibilidad

- **Build-ready**: sí — los tres builds (`build:css`, `build:app`, `build:server`) terminan con exit 0 y ESLint pasa sin errores.
- **Test-ready**: sí — suites Angular (633/633, ChromeHeadless/Chromium 159), servidor (176/176) y BDD (204/204 escenarios) en verde; pisos de cobertura de 80 % cumplidos en Angular (89.11 %) y servidor (91.39 %); trazabilidad cruzada completa (25/25 IDs).
- **Deployment-ready**: el proyecto es de ejecución local (`npm start` en `127.0.0.1:5600`); no hay pipeline de despliegue, contenedores ni entornos de staging/producción en este plan (`team.md` Deployment; etapas de Operation en `SKIP`).

## Limitaciones conocidas y elementos pendientes

- **Advertencia preexistente `NG8102`** en `src/app/document/document-content/document-content.component.ts:48` (ajena a este trabajo); no bloquea el build.
- **Formato Prettier**: `npm run format:check` pasa y los archivos del trabajo pasan `npx prettier --check`. En esta re-ejecución se formatearon 4 archivos de Pre-Construction (`server/infra/config.ts` y 3 tests de servidor) con Prettier, sin cambio lógico, y se re-ejecutaron lint, build de servidor y cobertura de servidor.
- **CI**: el plan no ejecuta CI Pipeline (`ci-pipeline` está en `SKIP`); la obligación de ejecución en CI queda `N/A` (T-11). `team.md` Testing Posture ya registra que el workflow `.github/workflows/ci.yml` debe ampliarse con cobertura del servidor y lint/formato (fuera del alcance de esta iteración).
- **Revisiones de arquitectura (advisory) con hallazgos abiertos**: quedaron hallazgos en los informes de revisión de U1 (5: R-01 Critical — `getState`/`approveReminder` escriben estado global en lecturas/`approve`; R-02 — `?intent=` no documentado en C1 para `PUT`/`disable`; R-03 — 404 vs 409 de `continue`; R-04 — backoff SSE; R-05 — alcance de los BDD), U2 (2 Major — `forkJoin` de `reminders`+`artifacts`; estado anterior retenido al cambiar de intent) y U3 (revisión vigente `review-04.md`: 2 Major — `retry()`/`load('')` fuera de C3 y pan sin controles accesibles, y 2 Minor); se registraron como hallazgos advisory para criterio de la persona y no bloquean este gate.
- **Pruebas de navegador**: los pasos BDD de `design-view.feature`/`pre-construction.feature` se ejecutan en Node con dobles (integración); el comportamiento de UI se verifica en ChromeHeadless (Chromium 159.0.0.0) mediante las specs Angular de Karma.
