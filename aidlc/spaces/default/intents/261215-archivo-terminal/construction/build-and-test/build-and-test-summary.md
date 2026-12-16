# Compilación y pruebas de archivo-terminal

Node 22, Chrome Headless, Cucumber, node:test y Karma. Alcance: [plan](../code-generation/code-generation-plan.md), [pruebas](../code-generation/unit-test-instructions.md), [implementación](../code-generation/code-summary.md). Estrategia estándar: pruebas unitarias, regresión e integración. Sin unidades separadas.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BUILD | Plan 8 | Compilar | Servidor, CSS y Angular correctos | npm run build:server y npm run build | build-and-test | Met |
| REG | Testing Contract | Regresión y suites verdes | 140 escenarios, 469 Angular y 101 servidor aprobados | test-results.md | build-and-test | Met |
| WEB | NFR3 | ≥80 % líneas | 90,59 % Chrome Headless (2185/2412) | coverage/aidlc-viewer-app/lcov.info | build-and-test | Met |
| SERVER | NFR3 | ≥80 % líneas | 88,71 % | npm run test:server:coverage | build-and-test | Met |
| STYLE | NFR3 | Lint y formato | ESLint y Prettier global correctos después de formatear 21 archivos | npm run lint; npm run format:check:all | build-and-test | Met |
| LIVE | FR1, plan 11 | Lista visible <1 s | Chromium actualizó la lista en 17 ms con respuestas controladas; el servidor local anuncia 3000 ms entre reintentos SSE | test-results.md, rev. tras corrección | build-and-test | Not Met |
| CI | Testing Contract | Ejecución remota | the plan runs no CI Pipeline | Plan local | ci-pipeline | N/A |

Compilable y apto para pruebas locales. La lista se recupera al abrir la conexión en el caso controlado, pero la espera del servidor impide acreditar la meta durante una reconexión normal. Los riesgos de guardado simultáneo y cambio de proyecto permanecen documentados en [la revisión](../code-generation/reviews/review-03.md).
