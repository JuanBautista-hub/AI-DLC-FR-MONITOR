## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-14T02:29:16Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-design/security-design.md > NFR6.1 | El diseño abre sin salto para todo borrador distinto. El flujo 2 de `functional-spec.md` sí exige el salto cuando la cadena completa de encabezados identifica una sección única tanto en la fuente como en el borrador. Un borrador con un párrafo añadido antes de esa sección tiene dos comportamientos especificados. | Unificar la regla: calcular el destino en el borrador cuando coincida el texto o cuando la cadena de encabezados sea inequívoca; si no hay coincidencia única, abrir sin salto y avisar. Verificar ambos resultados sin mutar el borrador ni su `baseMtime` y sin invocar C1 hasta el guardado explícito. | New |
| R-02 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-design/security-design.md > NFR2.1 | Se valida la revisión del contexto ya construido, pero no se define cómo se liga a esa revisión el mapa que originó la selección. En una recarga de la misma ruta, una línea del mapa anterior puede seguir siendo válida en el texto nuevo y superar la comprobación si el anfitrión etiqueta la selección con la revisión nueva. Una acción terminaría usando otro bloque. | Hacer que Previa y el panel entreguen la identidad de la fuente de la que salió su selección. Resolver rango, texto e invariantes con el mapa y análisis de esa misma revisión; descartar activaciones de una vista desactualizada antes de construir el contexto. Verificar una recarga de la misma ruta que desplaza un encabezado sin sacar el rango anterior de los límites. | New |
| R-03 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-design/security-design.md > NFR3.1 | Escape restaura el foco si el activador sigue disponible, pero NFR2.1 y el flujo 1 de `functional-spec.md` también eliminan el contexto por cambio de vista, ruta o revisión. Si una recarga elimina el bloque mientras se enfoca una acción, no hay destino de foco definido y el recorrido por teclado se interrumpe. | Definir el destino al cerrar o invalidar la región con el foco dentro: devolverlo al activador si sigue disponible o a un control estable de la vista activa si desapareció, sin desplazarlo cuando esté fuera. Verificar Escape, recarga que elimina el bloque y cambio de pestaña con teclado. | New |
| R-04 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-design/logical-components.md > Anfitrión del workspace / Adaptador de U6 | La frontera describe una «salida tipada» sin fijar su forma ni el uso de la ruta. El flujo 3 de `functional-spec.md` entrega ruta e instantánea; `contract-summary.md` (C4) admite `prompt` y `paths`. Si el adaptador usa la ruta para cargar el archivo, puede sustituir la instantánea por el documento completo y el consumidor simulado de U5 no comprobaría esa diferencia. | Fijar la forma y la propiedad de la intención local (`ask` o `summarize`, ruta e instantánea) sin depender del modelo de U6. Dejar explícito que la ruta identifica el origen y no amplía el contenido de la acción de bloque; al integrar U6, comprobar que recibe solo la selección autorizada incluso si cambia la vista, sin cambiar C4 ni disparar una llamada desde U5. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-design/traceability.json > upstream_ids y coverage | La comprobación automática pasa para las cuatro entradas presentes, pero no figuran NFR4.1 y NFR5.1, documentados en `tech-stack-decisions.md` y concretados en `logical-components.md`. La matriz no muestra cómo se verifican los controles de integración ni la compatibilidad del visor a 1024 px. | Añadir ambas filas y enlazarlas con NFR4.1 y NFR5.1 de `logical-components.md`. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `sensor-traceability` | `pass: true`, `findings_count: 0` | La comprobación automática no reportó brechas. La comparación manual con `tech-stack-decisions.md` detectó dos IDs de U5 ausentes de la matriz. |

### Summary

Mantener C1 en el editor U3 y C4 en el adaptador U6 es coherente con el reparto de responsabilidades. El diseño aún debe fijar cómo se conserva la identidad de la selección al recargar, dónde queda el foco al invalidarla, cuándo se salta en un borrador divergente y qué texto puede entregar la acción de bloque a U6.
