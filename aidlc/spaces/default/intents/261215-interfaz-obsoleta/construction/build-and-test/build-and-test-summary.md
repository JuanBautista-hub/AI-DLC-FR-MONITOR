# Resumen de Build and Test — acceso al workspace interactivo

## Estado general

- **Build:** correcto (`build:css`, `build:app` y `build:server`, código 0).
- **Pruebas:** todas en verde. Suite Angular completa en Chrome Headless sin fallos, specs dirigidos de los 14 componentes migrados sin fallos, servidor 89/89, BDD 119/119 escenarios.
- **Calidad:** ESLint correcto; Prettier sin avisos (medido con `--end-of-line auto`).
- **Resultado de la etapa:** correcto; todos los objetivos aplicables `Met` y el de CI `N/A` porque el plan no ejecuta CI Pipeline.

Prerrequisitos: Node 22, `npm ci`, Chrome instalado para Karma. Detalle en `build-instructions.md`.

## Tipos de prueba

Estrategia Minimal: no se generan instrucciones adicionales de integración, rendimiento ni seguridad. Las unitarias y los dos escenarios BDD (`workspace-navigation.feature` y `tailwind-component-styles.feature`) vienen de Code Generation; aquí se ejecutaron además las suites completas para verificar la suite existente y los pisos de cobertura.

## Cobertura esperada

Trabajo sin Units. Piso del proyecto: 80 % de líneas en la app Angular y en el servidor, medido sobre la suite completa. Resultado: 90.58 % (Angular) y 88.59 % (servidor).

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-REGRESSION | `code-generation-plan.md` › Testing Contract › scope_floor | Regresión dirigida del defecto | Specs dirigidos de 14 componentes (Chrome Headless) + 2 escenarios BDD | `test-results.md` › Pruebas | build-and-test | Met |
| TC-SUITE-GREEN | `code-generation-plan.md` › Testing Contract › scope_floor | Suite existente en verde | Angular completa exit 0, servidor 89/89, BDD 119/119 | `test-results.md` › Pruebas | build-and-test | Met |
| TC-STRATEGY-MINIMAL | `code-generation-plan.md` › Testing Contract › strategy_volume | Una prueba verificable por requisito y happy path por componente | Todos los IDs trazados | `cross-unit-traceability.md` | build-and-test | Met |
| MEM-COVERAGE-APP | `project.md` › Mandated; `team.md` › Testing Posture | ≥ 80 % líneas, app Angular | 90.58 % | `npm run verify:coverage` exit 0 | build-and-test | Met |
| MEM-COVERAGE-SERVER | `project.md` › Mandated; `team.md` › Testing Posture | ≥ 80 % líneas, servidor | 88.59 % | `npm run test:server:coverage` exit 0 | build-and-test | Met |
| MEM-LINT | `project.md` › Mandated | ESLint sin errores | 0 errores | `npm run lint` exit 0 | build-and-test | Met |
| MEM-FORMAT | `project.md` › Mandated | Prettier sin avisos | Sin avisos | `npx prettier --check --end-of-line auto …` exit 0 | build-and-test | Met |
| MEM-CI | `project.md` › Mandated; `team.md` › Testing Posture › CI | Verificado en CI antes de integrar | — | `aidlc-state.md`: `ci-pipeline — SKIP` | ci-pipeline | N/A — the plan runs no CI Pipeline |

## Preparación

- **Build-ready:** sí.
- **Test-ready:** sí; todas las suites en verde.
- **Deployment-ready:** sí para el despliegue local (`npm start`), con las observaciones de abajo.

## Limitaciones y pendientes

- La equivalencia visual de la migración a Tailwind no está automatizada: las pruebas corren en Chrome Headless pero comprueban clases y comportamiento, no el aspecto. Conviene una revisión visual con `npm start` y recarga sin caché.
- `.github/workflows/ci.yml` ejecuta `build:app` antes que `build:css` (hallazgo R-09 de Code Generation): el build de CI puede usar un `public/tailwind.css` desactualizado. Hay que incluir el `public/tailwind.css` regenerado en el commit.
- Abiertos desde Code Generation y aceptados en su aprobación: R-17 (índice y herramientas inactivos con el editor abierto), R-14 (contraste de botones primarios en tema oscuro), R-15/R-21 (colores fijos en el workspace) y R-02 (el retorno no conserva intent/etapa).
- `npm run format:check:all` sin `--end-of-line auto` sigue señalando CRLF del árbol de trabajo en Windows.
