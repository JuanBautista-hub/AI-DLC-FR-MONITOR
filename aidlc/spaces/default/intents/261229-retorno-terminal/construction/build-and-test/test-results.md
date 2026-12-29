# Resultados de compilación y pruebas

## Entradas y ejecución

Fecha: 2026-12-29. Windows, ChromeHeadless 159, Karma 6.4.4; comandos ejecutados desde raíz, separados y sin instalar dependencias ni cambiar umbrales. Entradas: `../code-generation/code-generation-plan.md`, `../code-generation/unit-test-instructions.md` y `../code-generation/code-summary.md`.

## Resultados por comando

| Comando | Salida | Resultado |
|---|---|---|
| `npm run build:app` | 0 | Build Angular correcto, advertencia preexistente NG8102 |
| `npm run build:server` | 0 | TypeScript servidor correcto |
| `npm run build:css` | 0 | Tailwind correcto |
| `npm test` | 0 | 679 correctas, 0 fallidas |
| `npm run test:bdd` | 0 | 207 escenarios y 3365 pasos correctos |
| `npm run test:server` | 0 | 204 correctas, 0 fallidas/canceladas/omitidas |
| `npm run lint` | 0 | ESLint correcto |
| `npm run format:check` | 1 | Tres problemas preexistentes de formato, abajo |
| `npx ng test --watch=false --code-coverage` | 0 | 679 correctas; líneas 88.51 % (4364/4930) |
| `npm run verify:coverage` | 0 | Mismos 4364/4930; verificador redondea a 88.52 % |
| `npm run test:server:coverage` | 0 | 204 correctas; líneas 91.34 %, umbral efectivo 80 % |
| Filtro de preparación: ViewerDataService y navegación | 0 | 21 correctas |
| Filtro de cuatro specs del cambio | 0 | 80 correctas |
| Filtro PTY/actividad/aprobaciones | 0 | 19 correctas |
| Filtro `terminal-view.component.spec.ts` | 0 | 54 correctas |
| `npx cucumber-js features/retorno-terminal.feature` | 0 | 3 escenarios, 48 pasos correctos |
| Prettier explícito, ocho TypeScript modificados | 0 | Formato correcto en archivos de este cambio |

Los cinco filtros distintos de `unit-test-instructions.md` se ejecutaron una vez cada uno en esta etapa. Sus casos se solapan con la suite completa: **no sumar ejecuciones como pruebas únicas**. Los 207 escenarios incluyen los tres nuevos, los 679 casos incluyen los filtros.

## Comandos focalizados exactos

```text
npx ng test --watch=false --include=src/app/intents/services/viewer-data.service.spec.ts --include=src/app/terminal/terminal-view/terminal-navigation.spec.ts
npx ng test --watch=false --include=src/app/intents/services/viewer-data.service.spec.ts --include=src/app/intents/services/shared-event-stream.spec.ts --include=src/app/terminal/terminal-view/terminal-navigation.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
npx ng test --watch=false --include=src/app/terminal/terminal-view/agent-terminal.component.spec.ts --include=src/app/activity/services/activity-data.service.spec.ts --include=src/app/approvals/services/approvals-data.service.spec.ts
npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
npx cucumber-js features/retorno-terminal.feature
npx prettier --check src/app/intents/services/shared-event-stream.ts src/app/intents/services/shared-event-stream.spec.ts src/app/intents/services/viewer-data.service.ts src/app/intents/services/viewer-data.service.spec.ts src/app/terminal/terminal-view/terminal-view.component.ts src/app/terminal/terminal-view/terminal-view.component.spec.ts src/app/terminal/terminal-view/terminal-navigation.spec.ts features/steps/retorno-terminal.steps.ts
```

## Cobertura y objetivos

El reporte Angular recién generado está en `coverage/aidlc-viewer-app/lcov.info`. La cobertura servidor procede del reporte de stdout de Node en la ejecución completa con `--test-coverage-include="server/**/*.ts"` y `--test-coverage-lines=80`. No se añadieron pragmas/exclusiones. La pequeña variación servidor frente al 91.40 % de Code Generation es el resultado de esta ejecución, no un cambio de objetivo.

Matriz final de objetivos: `build-and-test-summary.md`, sin valores pendientes. La obligación CI del contrato se marca N/A aquí porque el plan no ejecuta CI Pipeline; sigue siendo obligatorio cumplir la política del proyecto antes de integrar. La brecha de formato mantiene NFR1 sin cubrir.

## Observación en navegador real

Playwright/Chromium sobre `http://127.0.0.1:5600`, frontend recompilado en esta etapa. Se abrió `/app/intents` y se hicieron cuatro visitas a `/app/terminal`, con tres regresos por enlaces SPA sin recargar entre vistas. Cada visita alcanzó el botón `[data-testid="refresh-files"]` habilitado y desapareció el texto de carga de actividad, dentro del timeout de 10 segundos.

La inspección posterior mostró `6 con actividad histórica`, el intent Retorno terminal, árbol de archivos y el documento `build-and-test-summary.md` renderizado. El contador `[role="treeitem"]` devolvió cero porque no es el selector del árbol de esta UI: no se usa como evidencia de árbol vacío ni como fallo funcional. Un intento inicial buscó un botón por nombre `Refrescar` y agotó timeout; se corrigió el localizador a `refresh-files` y el recorrido completo pasó.

No se inició/detuvo PTY, editó artefactos ni cambió configuración mediante UI. No se midió de nuevo el número de conexiones en esta observación; el recuento de una conexión del informe previo no se presenta como medición nueva.

La suite Angular corre en ChromeHeadless real, pero con HTTP/SSE controlados: prueba recuperación solapada tras 503 y éxito previo al corte, agrupación de reaperturas, cambio de space/destrucción y datos vacíos; no reproduce el pool HTTP real. BDD corre en Node usando el transporte puro. No hay captura del fallo original bajo saturación HTTP/1.1, ni pruebas de cortes de red reales; la hipótesis original sigue sin confirmar.

## Fallo preexistente y diagnóstico

Prettier identifica exactamente los mismos tres archivos de la baseline:

- `server/routes/routes.ts`
- `src/app/app-shell/app-shell.component.ts`
- `src/app/app-shell/app-shell.component.spec.ts`

Salida: `Code style issues found in 3 files. Run Prettier with --write to fix.` No falla ninguna prueba ni lint; no se señala ningún archivo modificado de la corrección. No se arreglan automáticamente porque la persona pidió continuar sin tocar archivos ajenos.

Causa: formato preexistente, no defecto del código generado ni configuración rota del runner. Candidato: aplicar únicamente Prettier a esos tres archivos y repetir formato/lint y comprobaciones relevantes. Estimación: 1–3 minutos, sin coste de servicios externos, riesgo bajo por diff solo de formato; requiere autorización para ampliar el alcance. No se requiere cambiar librerías, algoritmos ni infraestructura. No se realizaron intentos de reparación no autorizados.

## Resultado inicial

**Fallido por Q-FORMAT / NFR1**, aunque la corrección funcional y las pruebas pasan. Sin integración a main, despliegue ni CI ejecutados. La persona debe decidir si autoriza corregir ese formato, acepta este resultado con la brecha abierta o detiene el trabajo. No se ejecutó loop-back y no existe un fallo nuevo en aplicación que lo justifique.

## Reparación autorizada y resultado final

La persona eligió `Retry with fix`: autorizó solo el formateo de los tres archivos señalados y repetición de verificaciones. Se ejecutó:

```text
npx prettier --write server/routes/routes.ts src/app/app-shell/app-shell.component.ts src/app/app-shell/app-shell.component.spec.ts
git diff --ignore-all-space --exit-code -- server/routes/routes.ts src/app/app-shell/app-shell.component.ts src/app/app-shell/app-shell.component.spec.ts
```

Ambos comandos terminaron con salida 0; el segundo no mostró diferencias funcionales. No se tocó configuración, umbrales ni otros archivos para arreglar formato. Corrección dentro de esta etapa, sin volver a generar la funcionalidad ni loop-back.

Resultados repetidos después del formateo:

| Comando | Salida | Resultado final |
|---|---|---|
| `npm run format:check` | 0 | Todos los archivos del script conformes |
| `npm run lint` | 0 | Correcto |
| `npx ng test --watch=false --code-coverage` | 0 | 679 correctas, líneas 88.51 % (4364/4930) |
| `npm run verify:coverage` | 0 | 88.52 % por redondeo; mismo reporte recién generado |
| `npm run test:server:coverage` | 0 | 204 correctas, líneas 91.34 % |
| `npm run test:bdd` | 0 | 207 escenarios, 3365 pasos correctos |
| `npm run build:app` | 0 | Correcto, misma advertencia NG8102 |
| `npm run build:server` | 0 | Correcto |

**Resultado local final correcto.** La matriz actualizada tiene todos los objetivos aplicables Met, CI N/A en esta etapa porque no existe CI Pipeline en el plan. La política de integración exige CI antes de main; no se declara integración autorizada ni CI ejecutado. La trazabilidad automática sigue leyendo el GAP NFR1 del registro anterior aprobado y se expone como limitación documental, con evidencia de su componente local ya satisfecho.
