# Resultados de compilación y pruebas

| Comprobación | Resultado |
|---|---|
| `npm run build:server`, `npm run build:app`, `npm run build:css` | Correctas; Angular emitió NG8102 en `document-content.component.ts`. |
| `npm run lint`, `npm run format:check:all` | Correctas. |
| `npm run test:server:coverage` | 113 aprobadas, 0 fallidas, 0 omitidas; salida 0; líneas 89,05 %. |
| `npx ng test --watch=false --code-coverage --progress=false` | 479 aprobadas, 0 fallidas, 0 omitidas en Chrome Headless; salida 0. El intento previo con `--coverage-reporters` fue rechazado por Angular CLI y fue sustituido por este comando válido. |
| `npm run verify:coverage` | 2461/2762 líneas (89,10 %); salida 0. |
| `npx cucumber-js` | 154 escenarios aprobados y 1 fallido (2276 pasos aprobados, 1 fallido); salida 1. Los 6 escenarios nuevos de contexto pasaron. |

## Diagnóstico

El escenario «Ningún componente declara CSS propio» (`features/tailwind-component-styles.feature:7`) falla en la aserción de `features/steps/tailwind-component-styles.steps.ts:34`. La lista esperada es vacía, pero `approvals-panel.component.ts` y `terminal-view.component.ts` declaran `styles`. Los dos componentes contienen cambios previos que no forman parte de la integración de contexto. La línea base focalizada no ejecutó este escenario global.

Corrección candidata: migrar las dos declaraciones a clases Tailwind o estilos globales apropiados sin cambiar selectores ni valores efectivos, y reejecutar el escenario, las pruebas de ambos componentes y la compilación. Estimación: 30–60 minutos, sin coste externo, riesgo bajo a medio por la cascada y los estilos internos de xterm. No se han iniciado reintentos de implementación.
