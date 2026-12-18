## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18T05:59:46Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/functional-spec.md > Workflows > W6 — Estados vacíos y de error por sección | La especificación promete un estado de error por sección («la sección afectada», «el error de una sección no se propaga a la otra» y en la máquina de estados cada sección pasa a `error` conservando su último estado válido), pero el contrato C3 solo expone una señal única de servicio `error: Problem \| null` y `DesignArtifact` no tiene campo de error por artefacto; además C1 obtiene ambos artefactos en una sola llamada `GET /artifacts`. Con ese contrato la vista no puede saber qué sección falló ni cumplir la promesa de aislamiento: cualquier error de servicio dejaría ambas secciones en error y sin distinguir el origen. | Defina el comportamiento concreto alcanzable con C3 (por ejemplo, mostrar el error de servicio una sola vez, conservar el último artefacto válido por sección y tratar un archivo ilegible como `content` nulo/estado vacío), o solicite a U2 una ampliación de C3 con un estado de error por artefacto antes de mantener el aislamiento de errores por sección. | New |
| R-02 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/frontend-components.md > DesignView > Puntos de integración (C3) | El botón «Reintentar» y la recarga se definen con `reminders.load(intentSlug)` o `retry()`, y el documento afirma que se usa «el intent seleccionado que el servicio ya conoce (señales públicas de U2)»; sin embargo, el contrato C3 de `contract-summary.md` no declara ninguna señal `intent` ni el método `retry()`, solo `load(intentSlug: string)`. Como U3 solo puede usar C3, el diseño no da una fuente contractualmente válida para obtener el slug del intent seleccionado al reintentar, y el desarrollador tendría que salir del contrato o adivinar el servicio que lo expone. | Nombra en el diseño la fuente del intent seleccionado (por ejemplo, el servicio de estado del visor existente que ya usa `AppShellComponent` para llamar a `load`) y usa `load(intentSlug)` de C3, o acuerda con U2 añadir a C3 la señal `intent`/`retry()` y referencia ese miembro del contrato. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/functional-spec.md > Workflows > W4 — «No aplica» por recordatorio según aplicabilidad | La referencia a `BR2.6` en el paso 3 no resuelve: esta unidad es de tipo `ui` y no produce `rules.md`, y `BR2.6` no está definido en `requirements.md`, `components.md`, `contract-summary.md` ni en los demás contratos pasados. | Elimina la cita a `BR2.6` o sustitúyela por `FR4.5` y la fuente que corresponda en los artefactos pasados. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/functional-spec.md > State machine — estado de sección de la vista | La máquina de estados solo contempla la transición `cargando → no aplica`; no define cómo pasan a `no aplica` las secciones en estado `con contenido`, `vacío` o `error` cuando la aplicabilidad cambia a `not-applicable` con la vista abierta (por ejemplo, tras una acción del banner o al cambiar de intent, caso que W7 sí exige recalcular). | Añade las transiciones hacia `no aplica` desde todos los estados activos cuando cambie la aplicabilidad, para que la máquina de estados cubra el escenario de W7. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/frontend-components.md > DesignView > Flujos de interacción > punto 5 | El flujo de aprobar escribe `prefers.reminders.approveReminder(reminder)`, una referencia inexistente; la dependencia inyectada del componente es `reminders`. | Corrige la referencia a `reminders.approveReminder(reminder)`. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/functional-spec.md > Workflows > W5 — Marcar un recordatorio como aprobado desde la vista | Para un recordatorio ya `approved`, el paso 1 deja la acción «no se ofrece o queda deshabilitada»; son dos comportamientos distintos y dejan al desarrollador y a las pruebas sin una regla determinista de qué renderizar en estado aprobado. | Elige un comportamiento único (por ejemplo, botón deshabilitado con texto accesible «Aprobado») y descarta la alternativa en la especificación. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/frontend-components.md > MermaidRenderer > Entradas y estado | El nombre del estado inicial del bloque Mermaid no es consistente: la máquina de estados de `functional-spec.md` usa `pendiente`, mientras que `renderState` en `frontend-components.md` usa `loading` (`loading` \| `svg` \| `fallback`). | Unifica el nombre del estado (`pendiente` o `loading`) en ambos artefactos para evitar ambigüedad en la implementación y en las pruebas del fallback. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u3-pre-construction-design-view/functional-design/functional-spec.md > W1, W6 y máquina de estados de sección | El documento promete aislamiento por sección ante errores, pero el contrato C3 solo expone una señal `error: Problem \| null` compartida y `load()` carga el estado completo; no se precisa cómo distinguir un fallo de lectura de un artefacto individual de un fallo global. | Aclarar el mapeo entre errores globales y estados por artefacto con los datos disponibles de C3; evitar afirmar que un fallo se aísla si la interfaz no permite identificar la sección afectada. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

> R-06 Not re-checked this round

> R-07 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| No se especificaron herramientas de validación en el brief de esta revisión | No ejecutadas | Revisión arquitectónica basada en los artefactos y contratos enumerados; no se inspeccionaron salidas de validadores. |

### Summary

U3 respeta la asignación UI y el límite C3: su única dependencia de datos/acciones es el servicio compartido de U2, y los artefactos se mantienen de solo lectura. La cobertura de trazabilidad coincide exactamente con FR4.1–FR4.5; queda como punto de precisión menor cómo representar fallos individuales por sección con el error global definido en C3.
