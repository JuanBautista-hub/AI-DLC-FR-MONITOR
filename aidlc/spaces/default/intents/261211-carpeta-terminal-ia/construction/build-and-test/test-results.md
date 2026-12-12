# Resultados de compilación y pruebas

## Ejecución actual

| Verificación | Resultado | Evidencia |
|---|---|---|
| `npm run build` | Aprobado | Código de salida 0; Tailwind y Angular compilados. Avisos CommonJS de xterm y aviso npm sobre `always-auth`. |
| `npx ng test --watch=false --code-coverage` | Aprobado | 274 pruebas; cobertura de líneas Angular 88.41 % (1145/1295). |
| `npm run test:bdd` | Aprobado | 70 escenarios y 742 pasos. |
| `node --experimental-test-coverage --test server/aidlc.test.js server/files-save.test.js server/routes-intents.test.js server/store-sync.test.js server/ai.test.js server/project.test.js server/routes.test.js server/approvals.test.js server/activity.test.js server/approval-history.test.js` | Aprobado con objetivo incumplido | 27 pruebas; cobertura de líneas Node 56.65 % en 26 archivos. |
| `npm run lint` | Aprobado | ESLint ejecutó las rutas incluidas por el script del proyecto sin errores. |

## Línea base y comparación

La línea base disponible en `construction/code-generation/code-summary.md` registró 56.65 % de cobertura de líneas Node. La ejecución actual obtiene el mismo 56.65 %; no se observa regresión en esa medición. Angular mantiene 88.41 % de cobertura, superior al piso del 80 %.

## Matriz de verificación de objetivos

| Target ID | Fuente | Esperado | Actual | Evidencia | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR2-ANGULAR-COVERAGE | `construction/code-generation/code-summary.md`, pruebas Angular | ≥80 % líneas | 88.41 % (1145/1295) | `npx ng test --watch=false --code-coverage`; 274 aprobadas | build-and-test | Met |
| NFR2-NODE-COVERAGE | `construction/code-generation/code-summary.md`, pruebas Node | ≥80 % líneas | 56.65 % | Ejecución de cobertura Node; 27 pruebas aprobadas, 26 archivos medidos | build-and-test | Not Met |
| NFR2-CI-BEFORE-MERGE | Testing Contract y regla de equipo | Comprobar cobertura en CI antes de integrar a `main` | No aplica a este plan, que no ejecuta CI Pipeline | `aidlc-state.md` marca `ci-pipeline` como SKIP; el plan no configura CI | N/A | N/A — el plan runs no CI Pipeline |

No se rebajaron umbrales. La cobertura total no se combina entre Angular y Node: la medición Node queda por debajo del piso del 80 % y es un hallazgo pendiente.

## Estado final

- Compilación: correcta.
- Pruebas Angular: 274 aprobadas; 0 fallidas; cobertura de líneas 88.41 %.
- Pruebas Node: 27 aprobadas; 0 fallidas; cobertura de líneas 56.65 %.
- BDD: 70 escenarios y 742 pasos aprobados.
- Lint: correcto para los archivos incluidos por el script existente.
- Ningún comando reportó pruebas omitidas.
- Limitaciones: no se realizó inspección visual manual ni sesión PTY/proveedor IA real; las pruebas usan el aislamiento descrito en las instrucciones existentes.

## Loop-Back Log

No se añade una entrada nueva en esta ejecución. El código ya tuvo una reentrada previa registrada en `code-summary.md`; la cobertura Node sigue en 56.65 % y requiere atender el objetivo incumplido.
