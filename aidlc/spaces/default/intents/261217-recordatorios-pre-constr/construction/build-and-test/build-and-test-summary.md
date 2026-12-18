# Build and Test Summary — recordatorios-pre-construction

> Fuentes: `u1-pre-construction-skeleton/code-generation/code-summary.md`, `u2-pre-construction-banner/code-generation/code-summary.md`, `u3-pre-construction-design-view/code-generation/code-summary.md`, `u1-pre-construction-skeleton/code-generation/code-generation-plan.md`, `u2-pre-construction-banner/code-generation/code-generation-plan.md`, `u3-pre-construction-design-view/code-generation/code-generation-plan.md`, `u1-pre-construction-skeleton/code-generation/unit-test-instructions.md`, `u2-pre-construction-banner/code-generation/unit-test-instructions.md`, `u3-pre-construction-design-view/code-generation/unit-test-instructions.md`, `requirements.md` y `aidlc-state.md`.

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
| BDD (Cucumber + Gherkin en español) | `features/pre-construction.feature` (22 escenarios), `features/design-view.feature` (13 escenarios) y el resto de `features/*.feature` | `npx cucumber-js` |
| Integración de instrucciones (Standard) | `integration-test-instructions.md` | — |
| Performance / Security test instructions | No generadas: requieren estrategia Comprehensive y no existe una etapa/NFR de rendimiento o seguridad propia en este plan (NFR3 de `requirements.md` se valida con las pruebas de rutas/vista). | — |

## Expectativas de cobertura

- **Proyecto**: piso de 80 % de líneas en la app Angular y en el servidor (Testing Contract de los tres planes de code-generation, `project.md` Mandated y `requirements.md` NFR6), verificado por Build and Test sobre la suite completa.
- **Unidades**: los comandos unitarios de cada unidad no fijan umbral (el piso es del proyecto); las specs de U1, U2 y U3 se ejecutan dentro de la suite Angular/servidor completa.
- **Resultado**: Angular 90.03 % de líneas (3088/3430, `verify:coverage` exit 0); servidor 90.55 % de líneas (`test:server:coverage` con `--test-coverage-lines=80`, exit 0).

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-01 | `requirements.md` NFR6, `project.md` Mandated, Testing Contract (planes U1–U3) | Cobertura de líneas Angular ≥ 80 % en la suite completa | 90.03 % (3088/3430 líneas) | `npx ng test --watch=false --code-coverage` + `npm run verify:coverage` (exit 0); `test-results.md` | build-and-test | Met |
| T-02 | `requirements.md` NFR6, `project.md` Mandated, Testing Contract (planes U1–U3) | Cobertura de líneas servidor ≥ 80 % en la suite completa | 90.55 % (all files) | `npm run test:server:coverage` (`--test-coverage-lines=80`, exit 0); `test-results.md` | build-and-test | Met |
| T-03 | `unit-test-instructions.md` (U1, U2, U3) | Suite completa de pruebas Angular en verde, sin regresiones | 589/589 SUCCESS (0 fallos) | `npx ng test --watch=false --code-coverage` (exit 0); `test-results.md` | build-and-test | Met |
| T-04 | `unit-test-instructions.md` (U1) y suite de servidor | Suite completa de pruebas de servidor en verde, sin regresiones | 165/165 pass, 0 fail, 0 skipped | `npm run test:server:coverage` (exit 0); `test-results.md` | build-and-test | Met |
| T-05 | `unit-test-instructions.md` (U1, U2, U3) | Escenarios BDD en verde (incluye `pre-construction.feature` y `design-view.feature`) | 203 escenarios (203 passed), 3837 pasos (3837 passed) | `npx cucumber-js` (exit 0); `test-results.md` | build-and-test | Met |
| T-06 | Testing Contract y NFR6 (calidad y build) | Build Angular correcto | Exit 0; `dist/app/browser` generado (solo advertencia NG8102 preexistente en `document-content.component.ts`) | `npm run build:app`; `test-results.md` | build-and-test | Met |
| T-07 | Testing Contract y NFR6 | Build de servidor correcto | Exit 0 | `npm run build:server`; `test-results.md` | build-and-test | Met |
| T-08 | `build-instructions.md` | Build de CSS correcto | Exit 0; `public/tailwind.css` actualizado | `npm run build:css`; `test-results.md` | build-and-test | Met |
| T-09 | `team.md` Code Style, NFR6 | ESLint sin errores | Exit 0 sin salida | `npm run lint`; `test-results.md` | build-and-test | Met |
| T-10 | `team.md` Code Style (formato Prettier antes de integrar) | Archivos creados/modificados por este trabajo con formato Prettier | `All matched files use Prettier code style!` (exit 0) | `npx prettier --check` sobre los archivos del trabajo; `test-results.md` | build-and-test | Met |
| T-11 | Testing Contract («Run the selected tests in CI before merge» / `team.md` CI) | Ejecutar las pruebas en CI antes de fusionar | N/A — el plan no ejecuta CI Pipeline (`aidlc-state.md`: `ci-pipeline` en `Stages to Skip`) | `aidlc-state.md`; `build-and-test-summary.md` | — | N/A |
| T-12 | `requirements.md` FR4.1–FR4.5, NFR1, NFR2 (comportamiento UI en navegador) | Comportamiento del banner y la vista de Diseño verificado en motor de navegador real | Specs Angular ejecutadas en ChromeHeadless (Chromium): 589/589; los pasos BDD que instancian servicio/banner/vista corren en Node con dobles (evidencia de integración) | `npx ng test --watch=false --code-coverage` (ChromeHeadless); `npx cucumber-js` (Node); `test-results.md` | build-and-test | Met |
| T-13 | `requirements.md` NFR4 (errores RFC 9457) | Errores de la API como `application/problem+json` con 400/403/404/409/500 | Cubierto por `server/tests/pre-construction-routes.test.js` y pruebas del servicio Angular (`Problem`) — 165/165 servidor, 589/589 Angular | `npm run test:server:coverage`; `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T-14 | `requirements.md` NFR5 (Angular 20 + `npm start` + UI legada intacta) | App Angular 20 compila y la UI legada de `public/` no recibe cambios funcionales | Build Angular exit 0; sin cambios funcionales en `public/index.html` ni `public/viewer.html` | `npm run build:app`; `git status`; `test-results.md` | build-and-test | Met |
| T-15 | `requirements.md` FR1–FR4, NFR1–NFR6 | Todos los IDs del alcance construidos o `N/A` justificado; sin IDs sin cubrir | pass = true; 25/25 IDs cubiertos; `uncovered: []` | `aidlc engine sensor-traceability --stage build-and-test`; `cross-unit-traceability.md` | build-and-test | Met |

## Evaluación de disponibilidad

- **Build-ready**: sí — los tres builds (`build:css`, `build:app`, `build:server`) terminan con exit 0 y ESLint pasa sin errores.
- **Test-ready**: sí — suites Angular (589/589, ChromeHeadless/Chromium), servidor (165/165) y BDD (203/203 escenarios) en verde; pisos de cobertura de 80 % cumplidos en Angular (90.03 %) y servidor (90.55 %); trazabilidad cruzada completa (25/25 IDs).
- **Deployment-ready**: el proyecto es de ejecución local (`npm start` en `127.0.0.1:5600`); no hay pipeline de despliegue, contenedores ni entornos de staging/producción en este plan (`team.md` Deployment; etapas de Operation en `SKIP`).

## Limitaciones conocidas y elementos pendientes

- **Advertencia preexistente `NG8102`** en `src/app/document/document-content/document-content.component.ts:48` (ajena a este trabajo); no bloquea el build.
- **Formato Prettier a nivel de repositorio**: `npm run format:check:all` informa problemas de formato en 29 archivos preexistentes ajenos a este trabajo; los archivos creados o modificados por este trabajo pasan `prettier --check` (T-10). No se reformatearon archivos de la persona ajenos al cambio.
- **CI**: el plan no ejecuta CI Pipeline (`ci-pipeline` está en `SKIP`); la obligación de ejecución en CI queda `N/A` (T-11). `team.md` Testing Posture ya registra que el workflow `.github/workflows/ci.yml` debe ampliarse con cobertura del servidor y lint/formato (fuera del alcance de esta iteración).
- **Revisiones de arquitectura (advisory) con hallazgos abiertos**: quedaron hallazgos en los informes de revisión de U1 (5: R-01 Critical — `getState`/`approveReminder` escriben estado global en lecturas/`approve`; R-02 — `?intent=` no documentado en C1 para `PUT`/`disable`; R-03 — 404 vs 409 de `continue`; R-04 — backoff SSE; R-05 — alcance de los BDD), U2 (2 Major — `forkJoin` de `reminders`+`artifacts`; estado anterior retenido al cambiar de intent) y U3 (1 Major — `DesignView` usa `intent()`/`retry` fuera de C3); se registraron como hallazgos advisory para tu criterio y no bloquean este gate.
- **Pruebas de navegador**: los pasos BDD de `design-view.feature`/`pre-construction.feature` se ejecutan en Node con dobles (integración); el comportamiento de UI se verifica en ChromeHeadless (Chromium) mediante las specs Angular de Karma.
