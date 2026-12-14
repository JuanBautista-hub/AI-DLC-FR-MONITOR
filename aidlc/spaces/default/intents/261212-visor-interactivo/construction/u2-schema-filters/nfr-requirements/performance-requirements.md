# Performance Requirements — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: NFR1 en `requirements.md`, `functional-spec.md`, reglas `BR1.2`–`BR1.5`.

## Requisitos detallados

| ID | Requisito | Medición / aceptación |
|----|-----------|-----------------------|
| NFR1.1 | La navegación desde el índice lateral hasta cualquier encabezado conserva el límite aprobado de menos de 3 segundos. U2 no cambia la navegación existente de U1. | Verificar en el recorrido de aceptación en el navegador; medir desde activar la sección hasta que el destino quede visible. |
| NFR1.2 | El análisis local de secciones, tareas e invariantes y el cálculo de líneas resaltadas operan sobre el contenido ya cargado, sin viajes de red. | El algoritmo recorre el contenido y sus resultados en una sola actualización; no se fija un nuevo umbral temporal porque Q4 de Requirements Analysis dejó carga/análisis sin objetivo numérico. Medir baseline al cierre de Fase 1 sobre `memory.md` de ~500 líneas. |

Los requisitos heredados de rendimiento de carga y Diff no cambian con esta Unit. No se añade caché de resultados fuera de la revisión de contenido activa.
