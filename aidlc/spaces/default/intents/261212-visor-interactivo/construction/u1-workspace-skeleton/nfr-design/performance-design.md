# Performance Design — u1-workspace-skeleton

> Fuentes: `performance-requirements.md`, `functional-spec.md`, `tech-stack-decisions.md`. Unit de UI.

## Presupuesto (de PR1–PR5)

| NFR | Diseño |
|-----|--------|
| NFR1.1 (≥3 s salto) | Índice construido una vez; salto por `id` (scroll nativo). |
| NFR1.2 (carga+render) | Render en una pasada del árbol de tokens; Previa lazy (solo al activarse). |
| NFR1.3 (índice O(n)) | Encabezados extraídos del mismo árbol de tokens (sin segundo parseo). |
| NFR1.4 (tamaño) | Respetar `maxFile`; error claro si el servidor devuelve 400. |
| NFR5.1 (compat) | Desktop-first ≥1024 px; sin trabajo en background pesado. |

## Optimizaciones

- **Caché del árbol de tokens**: `MarkdownRenderService` cachea por **clave = SHA-256 del contenido + longitud** (no solo longitud); invalidación al cambiar `path` o contenido; una sola entrada por artefacto abierto (evicción al abrir otro). Conmutar Previa/Raw no re-parsea.
- **Índice derivado**: `ArtifactAnalyzerService` camina el mismo árbol; `Section[]` memoizado por contenido.
- **Previa lazy**: el HTML sanitizado se calcula al entrar en `preview` (o al cargar si es el modo por defecto), no en `raw`.
- **Sanitización una vez**: `DOMPurify` corre sobre el HTML de `marked` una sola vez por contenido; resultado cacheado.

## Presupuesto de recursos

- Sin intervalos ni polling; refresco solo por evento SSE (`change`).
- Cancelación: al recargar el mismo `path`, la petición previa se descarta (evita carreras).

## Medición

- **PR1**: prueba unitaria que verifica que el renderer asigna el `id` de encabezado y que `jumpTo` resuelve ese `id`; demo cronometrada con `memory.md` ~500 líneas.
- **PR2**: instrumentación con `performance.now()` alrededor de `getDocument` + `render`; la línea base de Fase 1 (Q4=B) se registra desde esa instrumentación.
- **PR3**: prueba unitaria del analizador con documento sintético largo (una pasada).
