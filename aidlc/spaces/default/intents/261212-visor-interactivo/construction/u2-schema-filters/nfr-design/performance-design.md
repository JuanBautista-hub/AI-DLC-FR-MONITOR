# Performance Design — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: `performance-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `security-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `rules.md`, `contract-summary.md`.

## Estrategia

- Mantener el límite heredado `NFR1.1`: saltar desde el índice a cualquier encabezado en menos de 3 s; U2 conserva la clave de encabezado y el salto implementados por U1.
- Para `NFR1.2`, el escaneo del contenido abierto normaliza una vez los saltos CRLF y deriva encabezados/tareas/invariantes en un recorrido lineal. Se procesan líneas fuente ya disponibles; no se consulta la red ni se relee el archivo.
- Compartir el mismo `ArtifactAnalysis` por `contentRevision` entre el panel y el contenido. Un cambio de path o texto crea nueva revisión y reemplaza análisis/resultados de filtro; no se mantiene una caché adicional ni resultados obsoletos.
- `MarkdownRenderService` conserva la caché existente de HTML por contenido. El mapa de rangos de línea acompaña al render generado por el mismo recorrido; no se intenta reconstruir líneas escaneando el DOM final.
- No se fija un umbral temporal de análisis/resaltado que Requirements Analysis dejó abierto. Medir al cierre de Fase 1 con `memory.md` de ~500 líneas y decidir un objetivo posterior con ese baseline.

Los patrones de escalado y resiliencia de servicios son **N/A** para esta UI local, según `scalability-requirements.md` y `reliability-requirements.md`; el comportamiento frente a contenido malformado y cambio de revisión se implementa en `ArtifactAnalyzerService` sin un servicio remoto que requiera retries o circuit breaker.

## Verificación

- Medir por separado el salto de sección ya existente y el tiempo de análisis + actualización de filtros al abrir/cambiar un documento.
- Confirmar que activar/desactivar filtros no vuelve a parsear un contenido con la misma revisión.
- Incluir un documento con miles de líneas en prueba exploratoria para asegurar que el análisis termina y mantiene el orden de línea; no implica un nuevo SLA numérico.
