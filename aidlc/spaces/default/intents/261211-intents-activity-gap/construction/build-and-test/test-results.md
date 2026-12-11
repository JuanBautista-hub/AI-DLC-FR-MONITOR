# Test Results — intents-activity-gap

## Build

| Comando | Resultado | Salida |
|---|---|---|
| `npm run build:app` | Éxito | `Application bundle generation complete`, código 0; avisos no bloqueantes de hojas de estilo en `src/index.html` |

## Pruebas ejecutadas

| Comando | Total | Aprobadas | Fallidas | Omitidas |
|---|---|---|---|---|
| `npx ng test --watch=false --code-coverage` | 262 | 262 | 0 | 0 |
| `npm run test:bdd` | 64 escenarios / 630 pasos | 64 / 630 | 0 | 0 |
| `npx cucumber-js features/intents.feature features/intents-entry.feature` | 9 escenarios / 86 pasos | 9 / 86 | 0 | 0 |
| `npm run test:bdd:approvals` | 32 escenarios / 321 pasos | 32 / 321 | 0 | 0 |
| `node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js` | 7 | 7 | 0 | 0 |

Ninguna prueba falló ni quedó omitida.

## Cobertura

`npx ng test --watch=false --code-coverage` sobre el conjunto completo de la aplicación:

- Sentencias: 90.70 % (1171/1291)
- Ramas: 76.59 % (468/611)
- Funciones: 91.94 % (308/335)
- Líneas: **93.57 % (1034/1105)**

## Dónde se ejecutó cada comprobación

- Pruebas Angular: **motor de navegador real** (Chrome Headless dirigido por Karma).
- Pruebas de servidor: Node (`node:test`), sin navegador.
- Escenarios BDD: Node con Cucumber.js sobre los adaptadores puros; no ejecutan navegador.

## Target Verification Matrix (final)

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract del plan + `team.md` (piso 80 % de líneas) | ≥ 80 % de líneas | 93.57 % (1034/1105) | `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| T2 | Alcance bugfix: la suite existente sigue verde | 0 fallos | 262 Angular, 64 BDD, 7 Node, todas aprobadas | esta tabla | build-and-test | Met |
| T3 | Testing Contract: escenarios BDD antes de implementar y pruebas unitarias antes del código | Orden respected | Escrito y ejecutado primero en Code Generation | `construction/code-generation/code-summary.md` y revisión registrada | build-and-test | Met |
| T4 | `team.md` / `project.md`: ESLint + Prettier antes de integrar | Sin hallazgos de lint/formato | No ejecutable: el repositorio no declara ESLint ni Prettier | `npx --no-install eslint --version` y `npx --no-install prettier --version` fallan por paquetes ausentes | build-and-test | Unverified |
| T5 | Testing Contract / `team.md`: ejecutar las pruebas en CI antes de integrar | Pruebas en CI | No aplica | El plan no ejecuta CI Pipeline (`ci-pipeline` en SKIP) | — | N/A |
| T6 | Comportamiento de la interfaz (tarjetas, panel de aprobaciones, visor, zoom, pantalla completa) | Verificado en navegador real | 262 pruebas en Chrome Headless | `npx ng test --watch=false --code-coverage` | build-and-test | Met |

## Loop-Back Log

### Loop-back 1 — 2026-12-11T14:55:00Z

- **Diagnosis**: el objetivo T4 (ESLint + Prettier antes de integrar) no puede verificarse porque el repositorio no declara esas dependencias ni configuración de lint.
- **Root-cause stage**: code-generation (configuración del proyecto: herramientas de lint ausentes).
- **Planned fix**: añadir `eslint` y `prettier` como dependencias de desarrollo, con configuración mínima y un script `npm run lint`, y ejecutar el lint sobre el árbol entregado.
- **Estimated impact**: esfuerzo bajo (una hora); coste financiero ninguno; riesgo bajo (cambia `package.json` y añade archivos de configuración).

## Diagnóstico del objetivo no verificado (T4)

- **Diagnóstico**: el repositorio no tiene ESLint ni Prettier instalados ni configurados, y este plan no ejecuta CI Pipeline.
- **Etapa de la causa raíz**: configuración del proyecto (herramientas pendientes), no el código generado.
- **Intento en esta etapa**: no hay arreglo dentro de esta etapa; instalar dependencias no está previsto por el plan.
- **Corrección candidata**: añadir `eslint` y `prettier` como dependencias de desarrollo con un script de lint y ejecutarlo. Impacto estimado — esfuerzo: bajo (una hora); coste financiero: ninguno; riesgo: bajo (cambia `package.json` y añade configuración).
