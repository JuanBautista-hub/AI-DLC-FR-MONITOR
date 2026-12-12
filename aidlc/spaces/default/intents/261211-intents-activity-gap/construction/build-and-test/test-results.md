# Resultados de compilación y pruebas — intents-activity-gap

## Estado

- Compilación: aprobada. `npm run build` compiló Tailwind y Angular.
- Pruebas: aprobadas; no hubo fallos ni pruebas omitidas en los comandos ejecutados.
- Cobertura Angular de líneas: 93.35 % (1039/1113), superior al piso de 80 %.
- Criterios funcionales trazados: 16 de 16 cubiertos; ninguno pendiente o sin cubrir.

## Evidencia de ejecución

| Comando | Resultado | Evidencia |
|---|---|---|
| `npm run test:bdd` | Aprobado: 64 escenarios, 630 pasos | Salida de Cucumber; código de salida 0 |
| `npm test` | Aprobado: 266 pruebas Angular | ChromeHeadless 159; 266 aprobadas, 0 fallidas |
| `node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js` | Aprobado: 7 pruebas | 7 aprobadas, 0 fallidas |
| `npx ng test --watch=false --code-coverage` | Aprobado: 266 pruebas; líneas 93.35 % (1039/1113) | Informe de cobertura Angular |
| `npm run lint` | Aprobado: sin hallazgos | ESLint sobre `server`, `cucumber.js` y `server.js` |
| `npm run format:check` | Aprobado | Todos los archivos incluidos en la lista de cambio usan formato Prettier |
| `npm run build` | Aprobado | Tailwind completó; Angular generó `dist/app/` |

El build notificó que Angular no pudo localizar `C:\vendor\fontawesome\css\all.min.css` ni `C:\tailwind.css`. La compilación finalizó correctamente; se documentan como advertencias y no como fallos de pruebas.

## Inventario de objetivos medibles

| ID | Fuente | Objetivo | Comprobación | Actual | Responsable | Veredicto |
|---|---|---|---|---|---|---|
| QG-COV-01 | `aidlc/spaces/default/memory/project.md`, `## Mandated`; `unit-test-instructions.md`, `## Cobertura esperada` | Cobertura de líneas >=80 % en el conjunto completo | `npx ng test --watch=false --code-coverage` | 93.35 % (1039/1113) | Build and Test | Met |
| QG-REG-01 | `code-generation-plan.md`, paso 9; `unit-test-instructions.md`, `## Cobertura esperada` | Regresiones dirigidas aprobadas y suite existente verde | BDD, Angular y Node completos | 64 escenarios/630 pasos, 266 pruebas Angular y 7 Node aprobados | Build and Test | Met |
| QG-T4-01 | `code-generation-plan.md`, paso 11; `aidlc/spaces/default/memory/project.md`, `## Mandated` | ESLint y Prettier sobre el alcance de archivos acordado | `npm run lint` y `npm run format:check` | Ambos comandos aprobados | Build and Test | Met |
| QG-BUILD-01 | `code-generation-plan.md`, paso 9; `build-instructions.md` | Compilación de producción finaliza correctamente | `npm run build` | Código de salida 0; advertencias de dos hojas de estilo no localizadas | Build and Test | Met |
| QG-CI-01 | Requisito de CI del posture de pruebas | Ejecutar cobertura en CI antes de integrar | El estado indica `ci-pipeline` como `SKIP` | No aplica porque el plan no incluye CI Pipeline | CI Pipeline | N/A — the plan runs no CI Pipeline |

## Límites y notas

- No hay artefactos de NFR Requirements ni NFR Design en este alcance; no se inventaron objetivos de rendimiento, disponibilidad o seguridad.
- El Testing Contract del plan y las reglas del proyecto cubren la cobertura de línea. No se rebajó ningún umbral.
- La validación de lint y formato se limita a los archivos del cambio, según la decisión registrada en el plan; no se amplió a archivos previos del repositorio.
- Los avisos de auditoría de dependencias comunicados durante Code Generation no son el resultado de un escaneo ejecutado en esta etapa; no se ejecutó `npm audit` aquí.
