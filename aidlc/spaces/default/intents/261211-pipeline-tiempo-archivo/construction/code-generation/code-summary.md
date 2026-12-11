# Resumen de generación de código

## Archivos modificados

- `server/aidlc.js`: proyecta los eventos de inicio/cierre de workflow y etapa y los eventos con `File` del audit completo, además del feed reciente limitado a 400 filas.
- `server/aidlc.test.js`: prueba que los inicios antiguos sigan disponibles para las métricas y que el contexto de archivo se conserve de una misma fila.
- `src/app/intents/models/intent-view.models.ts`: adapta la nueva señal de auditoría al contrato de vista y el estado del workflow.
- `src/app/pipeline/models/pipeline-timing.models.ts`: correlaciona marcas válidas, calcula duración transcurrida exacta o abierta y selecciona el último archivo con contexto de la fila.
- `src/app/pipeline/models/pipeline-timing.models.spec.ts`: prueba correlación exacta, reloj abierto, intentos ambiguos, fechas inválidas/empatadas y archivo observado.
- `src/app/pipeline/pipeline-view/pipeline-view.component.ts`: mantiene un reloj local de un segundo y recalcula en cada actualización recibida por SSE, sin solicitudes HTTP periódicas.
- `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts`: muestra el tiempo transcurrido total y por etapa, el último archivo registrado con fecha/contexto y la limitación de tiempo activo.
- `src/index.html`: monta `<app-shell>`, el selector real del componente Angular arrancado desde `src/main.ts`; antes se montaba `<app-root>`, dejando en blanco la ruta `/app/pipeline`.
- `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts`, `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.spec.ts`: verifican actualización local, presentación y distinción entre archivo observado/en curso.
- `features/pipeline.feature`, `features/steps/pipeline.steps.ts`: añaden escenarios BDD para duraciones, datos ambiguos y metadatos de archivo.

## Decisiones

- El total se calcula desde `WORKFLOW_STARTED` hasta `WORKFLOW_COMPLETED` o ahora; no suma etapas y por tanto no duplica solapamientos.
- Cada etapa requiere un único `STAGE_STARTED` y, si terminó, su `STAGE_COMPLETED`. Marcas ausentes, inválidas, empatadas o repetidas producen «No disponible», no cero.
- La duración mostrada es transcurrida e incluye esperas. El tiempo activo se muestra como no disponible con los eventos existentes.
- El archivo se presenta como «Último archivo registrado», con la hora y el contexto de su propio evento. No hay señal explícita de operación en curso, por lo que no se afirma que siga abierto.
- Solo se consulta el audit completo para construir eventos de métricas; el feed de actividad conserva su límite de 400 filas. El reloj local no realiza polling y SSE vuelve a anclar las métricas cuando llegan datos nuevos.
- Las rutas se presentan como texto Angular escapado; esta función no añade navegación ni acceso a archivos.

## Pruebas y verificación

| Comando | Resultado |
|---|---|
| `npm run test:bdd:pipeline` | 12 escenarios, 113 pasos aprobados, incluida la regresión del selector raíz de `/app/pipeline`. |
| `npm run test:pipeline-document` | 59 pruebas Angular aprobadas. |
| `node --test server/aidlc.test.js` | 1 prueba de servidor aprobada. |
| `npm test -- --code-coverage` | 239 pruebas aprobadas; cobertura de líneas Angular 93.54 %, ramas 75.90 %. |
| `npm run build` | CSS y aplicación Angular compilados correctamente después de corregir el selector raíz. |
| Verificación HTTP de `/app/pipeline` y `main-4PVD2CUQ.js` | El HTML servido contiene `<app-shell>` y el bundle JavaScript responde HTTP 200. |

La compilación conserva dos advertencias de configuración de estilos: `C:\vendor\fontawesome\css\all.min.css` y `C:\tailwind.css` no se encuentran. No se modificó configuración de build para ocultarlas. No se ejecutó ESLint/Prettier: el `package.json` inspeccionado no declara scripts ni configuración para esas herramientas.

## Trazabilidad

`traceability.json` asigna las pruebas y los archivos implementados a los requisitos FR/NFR. FR3.2 y FR4.2 están `N/A` porque no existe instrumentación que confirme trabajo activo o una operación de archivo abierta; FR4.4 está `N/A` porque la ruta se muestra como texto, sin navegación.
