# Build and Test Summary — intents-activity-gap

## Estado del build

Éxito. `npm run build:app` compila la aplicación Angular sin errores.

## Inventario de tipos de prueba

- Pruebas unitarias Angular (Jasmine/Karma, Chrome Headless) — generadas en Code Generation.
- Escenarios BDD (Cucumber.js) — generados en Code Generation.
- Pruebas de servidor (`node:test`) — generadas en Code Generation.
- Estrategia Minimal: no se generan instrucciones adicionales de integración, rendimiento ni seguridad.

## Cobertura esperada y obtenida

Piso del proyecto: 80 % de líneas. Obtenido: **93.57 %** sobre el conjunto completo.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract + `team.md` | ≥ 80 % de líneas | 93.57 % | `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T2 | Alcance bugfix | Suite existente verde | 262 + 64 + 7 aprobadas | `test-results.md` | build-and-test | Met |
| T3 | Testing Contract | BDD antes de implementar, unitarias antes del código | Orden respetado | `construction/code-generation/code-summary.md` | build-and-test | Met |
| T4 | `team.md` / `project.md` | ESLint + Prettier sin hallazgos | No ejecutable | `npx --no-install eslint/prettier` fallan | build-and-test | Unverified |
| T5 | Testing Contract / `team.md` | Pruebas en CI antes de integrar | No aplica | El plan no ejecuta CI Pipeline | — | N/A |
| T6 | Comportamiento de la interfaz | Verificado en navegador real | 262 pruebas en Chrome Headless | `test-results.md` | build-and-test | Met |

## Preparación

- **Build-ready**: sí.
- **Test-ready**: sí; todas las pruebas pasan.
- **Deployment-ready**: pendiente del objetivo T4 (lint/formato) y de las etapas de operación del plan.

## Limitaciones conocidas

- El objetivo de lint y formato no puede verificarse: el repositorio no declara ESLint ni Prettier y el plan no ejecuta CI Pipeline.
- El build emite avisos no bloqueantes por hojas de estilo declaradas en `src/index.html` que Angular no copia.
