# Resultados de build y pruebas — acceso al workspace interactivo

Ejecución final: 2026-12-15, tras el loop-back 1 y las revisiones de Code Generation (pasos 7–11: formato, migración a Tailwind de 14 componentes, controles del workspace, editor en la columna del contenido e índice). Todas las ejecuciones desde la raíz del workspace, en Windows.

## Build

| Comando | Código de salida | Resultado |
|---|---|---|
| `npm run build:css` | 0 | `public/tailwind.css` regenerado. |
| `npm run build:app` | 0 | `dist/app` generado. Solo avisos CommonJS de `@xterm` preexistentes. |
| `npm run build:server` | 0 | Correcto. |

## Pruebas

| Comando | Dónde corre | Código | Resultado |
|---|---|---|---|
| Comando Angular de los 14 componentes migrados (`unit-test-instructions.md`) | Chrome Headless (navegador real) | 0 | Todas correctas (184/184 según el último informe de Code Generation; esta ejecución terminó con código 0 sin fallos). |
| `npx ng test --watch=false --code-coverage` (suite Angular completa) | Chrome Headless | 0 | Sin fallos (444 pruebas según Code Generation). |
| `npx ng test --watch=false` (suite Angular completa, sin cobertura) | Chrome Headless | 0 | Sin fallos. |
| `npx cucumber-js features/workspace-navigation.feature features/tailwind-component-styles.feature` | Node | 0 | 2 escenarios / 24 pasos correctos. |
| `npx cucumber-js` (todos los escenarios BDD) | Node | 0 | 119 escenarios / 1617 pasos correctos. |
| `npm run test:server:coverage` (umbral `--test-coverage-lines=80`) | Node | 0 | 89/89 correctas. |

## Cobertura

| Ámbito | Comando | Líneas | Sentencias | Ramas | Funciones |
|---|---|---|---|---|---|
| App Angular | `npx ng test --watch=false --code-coverage` + `npm run verify:coverage` (exit 0: «Cobertura Angular: 90.58% (2078/2294 líneas)») | 90.58 % | 87.53 % | 78.48 % | 85.31 % |
| Servidor | `npm run test:server:coverage` (exit 0) | 88.59 % | — | 75.20 % | 74.06 % |

## Lint y formato

| Comando | Código | Resultado |
|---|---|---|
| `npm run lint` | 0 | Sin errores. |
| `npx prettier --check --end-of-line auto "src/app/**/*.ts" "server/**/*.{js,ts}" "features/steps/**/*.ts" eslint.config.js karma.conf.cjs "scripts/**/*.mjs" package.json angular.json .github/workflows/ci.yml` | 0 | «All matched files use Prettier code style!». |

`npm run format:check:all` sin `--end-of-line auto` sigue señalando en este checkout los finales de línea CRLF del árbol de trabajo (`core.autocrlf=true`); el índice de git guarda LF, así que el contenido que se integra cumple Prettier. El formato real se mide con `--end-of-line auto`.

## Fallos

Ninguno en la ejecución final.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-REGRESSION | `code-generation-plan.md` › Testing Contract › scope_floor | Regresión dirigida del defecto | Specs dirigidos de los 14 componentes (Chrome Headless) + 2 escenarios BDD | Comandos dirigidos arriba | build-and-test | Met |
| TC-SUITE-GREEN | `code-generation-plan.md` › Testing Contract › scope_floor | Suite existente en verde | Angular completa exit 0, servidor 89/89, BDD 119/119 | Suites completas arriba | build-and-test | Met |
| TC-STRATEGY-MINIMAL | `code-generation-plan.md` › Testing Contract › strategy_volume | Una prueba verificable por requisito y happy path por componente | FR1–FR4, AC1.1–AC4.2, NFR1–NFR3 trazados | `cross-unit-traceability.md` | build-and-test | Met |
| MEM-COVERAGE-APP | `project.md` › Mandated; `team.md` › Testing Posture › Cobertura | ≥ 80 % líneas, app Angular | 90.58 % | `npm run verify:coverage` exit 0 | build-and-test | Met |
| MEM-COVERAGE-SERVER | `project.md` › Mandated; `team.md` › Testing Posture › Cobertura | ≥ 80 % líneas, servidor | 88.59 % | `npm run test:server:coverage` exit 0 | build-and-test | Met |
| MEM-LINT | `project.md` › Mandated (ESLint + Prettier) | ESLint sin errores | 0 errores | `npm run lint` exit 0 | build-and-test | Met |
| MEM-FORMAT | `project.md` › Mandated (ESLint + Prettier) | Prettier sin avisos | Sin avisos (contenido con LF) | `npx prettier --check --end-of-line auto …` exit 0 | build-and-test | Met |
| MEM-CI | `project.md` › Mandated; `team.md` › Testing Posture › CI | Verificado en CI antes de integrar | — | `aidlc-state.md`: `ci-pipeline — SKIP` | ci-pipeline | N/A — the plan runs no CI Pipeline |

## Loop-Back Log

### Loop-back 1 — 2026-12-15T15:10:00Z

- **Diagnosis:** `npm run format:check:all` sale con código 1. Con `--end-of-line auto` quedan 2 archivos con formato Prettier real pendiente (también en HEAD): `src/app/workspace/content-view/content-view.component.ts` y `src/app/workspace/outline-panel/outline-panel.component.ts`. Los otros 129 avisos son CRLF del árbol de trabajo (`core.autocrlf=true`; el índice guarda LF).
- **Root-cause stage:** code-generation (código fuente del workspace sin formatear; fuera del alcance del plan aprobado).
- **Planned fix:** añadir al plan un paso que ejecute `npx prettier --write src/app/workspace/content-view/content-view.component.ts src/app/workspace/outline-panel/outline-panel.component.ts`, sin cambios de lógica ni de configuración de Prettier, y volver a ejecutar las pruebas dirigidas, `npm run lint` y Prettier con `--end-of-line auto`.
- **Estimated impact:** esfuerzo de minutos; sin coste económico; riesgo bajo (solo espacios y saltos de línea). La persona eligió «Retry with fix».
