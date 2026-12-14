# Reliability Requirements — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: NFR6 en `requirements.md`, `functional-spec.md`, `rules.md` (BR3.3).

## Requisitos detallados

| ID | Requisito | Medición / aceptación |
|----|-----------|-----------------------|
| NFR6.1 | Una marca vacía, multilínea, repetida o sin cierre produce una entrada inválida localizada, sin abortar el análisis de las demás marcas o tareas. | Casos válidos + mínimo dos bordes: marca sin cierre hasta EOF y aperturas repetidas en una línea; el análisis devuelve línea, tramo y motivo de cada inválida. |
| NFR6.2 | El cambio de documento o contenido reemplaza el análisis completo y el estado de filtros obsoleto no se aplica a otra revisión. | Prueba de cambio de path/revisión: no quedan IDs, conteos ni líneas resaltadas de la revisión anterior. |

No hay estado persistente que requiera respaldo o recuperación; si falla la carga del documento, U1 conserva su estado de error y U2 no procesa contenido inexistente.
