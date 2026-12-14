## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-13T01:48:47Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/functional-design/frontend-components.md > Entradas, estado y eventos, primer punto | La ruta y un rango que sigue dentro de los límites no identifican la revisión seleccionada. Si se recarga la misma ruta y cambian las líneas sin cambiar su cantidad, la selección puede seguir activa con texto antiguo mientras la verificación analiza el texto nuevo. Además, el `Section` compartido solo aporta la línea inicial (`contract-summary.md`, C5, l. 323), por lo que el panel derecho y la Previa pueden calcular rangos distintos para la misma sección (AC3.1.1, AC4.4.1). | Definir un criterio común para obtener el rango y el texto fuente desde Previa y desde el panel, incluidos los límites con subencabezados. Vincular el contexto a la revisión cargada e invalidarlo, junto con sus resultados, cuando cambie esa revisión o deje de estar activa su vista. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/functional-design/functional-spec.md > Flujos, 2. Editar | Buscar por encabezado y ocurrencia puede enfocar la sección equivocada: si el borrador añade otro encabezado del mismo nombre antes del seleccionado, la ocurrencia anterior sigue existiendo pero ya identifica otra sección. La identidad es además opcional en `frontend-components.md`, así que no hay un destino definido para un bloque sin encabezado. Esto incumple el salto previsto por AC3.1.1 y puede llevar a insertar una plantilla en otro lugar. | Especificar qué destino recibe el editor para un bloque sin encabezado y cómo reconoce la misma sección en un borrador desplazado. Si no puede confirmar la correspondencia, conservar el borrador y abrir el editor sin saltar, con un aviso claro. | Unresolved |
| R-03 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/functional-design/functional-spec.md > Flujos, 3. Preguntar IA / Resumir | El flujo nombra a U6 como consumidor, pero no define quién conecta el evento al asistente ni cómo sabe el menú que fue recibido. `components.md` (ll. 104–107) muestra una dependencia directa hacia `AiActionsService`, mientras que U6 depende de U5 (`unit-of-work.md`, ll. 47–56). C5 define `AiAction` como estado de U6 y no incluye la ruta (l. 331). Un consumidor de prueba puede recibir el evento aunque la integración real requiera invertir la dependencia o redefinir el modelo. | Precisar qué anfitrión conecta Previa y panel con U6, qué datos recibe en `ask` y `summarize`, quién los adapta a `AiAction` y qué muestra el menú si no hay receptor. Mantener la apertura del asistente y el envío HTTP en U6, sin que U5 tenga que importarlo. | Unresolved |
| R-04 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/functional-design/frontend-components.md > Jerarquía y responsabilidades, ArtifactAnalyzerService | U5 promete mostrar el motivo de una marca inválida, pero el modelo `Invariant` de C5 solo expone `id`, `text`, `line` y `valid` (`contract-summary.md`, l. 324). El catálogo sí asigna el diagnóstico al analizador (`components.md`, ll. 23–27). Sin una salida acordada de U2 para ese dato, U5 no puede satisfacer AC3.3.2 sin adivinar el motivo o repetir la validación. | Identificar la salida de U2 que entrega línea y motivo, o acordar con U2 una salida diagnóstica aditiva. Definir cómo filtra U5 los diagnósticos del documento completo cuando una marca multilínea cruza el límite de la selección, sin incorporar un segundo analizador. | Resolved (reviewer) |
| R-05 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/functional-design/frontend-components.md > Interacción y verificación | Los botones son accesibles una vez visible el menú, pero el flujo no dice cómo seleccionar con teclado un bloque renderizado antes de que el menú exista. El diseño de interacción prevé mostrar las acciones también al enfocar el bloque (`interaction-spec.md`, sección BlockActions, líneas 65 y 78); los botones nativos no resuelven ese paso previo para un párrafo o una tabla sin controles. | Definir cómo llegar al bloque y seleccionarlo con teclado, cómo pasar del bloque a sus acciones sin perder la selección y dónde queda el foco al cerrar el menú. Verificar el recorrido completo en Previa con un bloque sin elementos interactivos propios. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/functional-design/functional-spec.md > Flujos, 4. Verificar Invariantes | Se especifican el detalle por marca y el estado vacío, pero no el recuento separado de válidas e inválidas que el diseño de interacción muestra para la selección (`interaction-spec.md`, sección Verificar Invariantes — regla y resultado, línea 75). | Mostrar ambos recuentos a partir de la lista filtrada por el rango, sin usar el total del documento. | New |

> R-01 Reviewer note: Previa y panel usan el mismo cálculo de rango, incluidos los subencabezados. La selección queda ligada a ruta y revisión, se limpia al cerrar la vista y se revalida antes de actuar.

> R-02 Reviewer note: Se definió el bloque sin encabezado y el aviso sin salto, pero la unicidad de la cadena no prueba identidad: si el borrador renombra la sección original y crea otra con el título anterior bajo el mismo padre, la regla salta a esa otra sección (AC3.1.1). Exigir evidencia de continuidad con la selección original o abrir sin salto, conservando el borrador.

> R-03 Reviewer note: Ya se definen la instantánea con ruta, el aviso sin receptor y la ausencia de importaciones de U6. Falta identificar quién monta la conexión en Previa y en el panel, y quién adapta la intención a `AiAction` sin perder el contexto. El catálogo (`components.md`, líneas 104–107) aún indica la dependencia directa que el flujo descarta. Acordar el responsable de la conexión y el adaptador con U6 y U7, y reflejarlo en el catálogo.

> R-04 Reviewer note: El flujo toma el diagnóstico del análisis del documento entero de U2, cuyo WF5 entrega línea de apertura y motivo. El filtro inclusivo por línea de apertura decide de forma determinista qué ocurre cuando una marca cruza un límite, sin volver a analizar el fragmento.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `sensor-traceability` | Aprobado: `pass: true`, `findings_count: 0`. | Los siete criterios tienen filas y destinos válidos; esto no verifica que la conducta descrita satisfaga cada criterio. |
| `sensor-required-sections` | Aprobado para ambos Markdown: `findings_count: 0`. | No se detectaron encabezados obligatorios ausentes. |
| `sensor-upstream-coverage` | Aprobado: `unreferenced: []`. | Los documentos citan las tres fuentes obligatorias: `unit-of-work`, `requirements` y `components`. |
| `linter`, `type-check` | No aplican. | La entrega no contiene archivos ni ejemplos de código JS/TS que validar. |

### Summary

La revisión cierra los problemas de selección obsoleta y procedencia de los diagnósticos. Siguen abiertos tres hallazgos mayores: el enfoque puede saltar a otra sección del borrador, la conexión real con el asistente no tiene un responsable explícito y la selección del bloque no tiene un recorrido definido por teclado.
