# Performance Requirements — u1-workspace-skeleton

> Fuentes: `requirements.md` (NFR1, NFR5), `functional-spec.md`, `technology-stack.md`. Unit de UI de solo lectura.

| ID | NFR | Requisito | Umbral medible | Cómo se verifica |
|----|-----|-----------|----------------|------------------|
| PR1 | NFR1.1 | Salto a sección desde el índice | < 3 s desde el clic hasta el encabezado visible | Medición con `memory.md` de ~500 líneas; prueba de `ArtifactAnalyzerService` + salto por `id`. |
| PR2 | NFR1.2 | Carga + render de un `.md` de ~500 líneas | Línea base medida en Fase 1 (Q4=B) | Instrumentar `getDocument` + `render`; registrar en la demo de U1. |
| PR3 | NFR1.3 | Render del índice | Extracción de H1–H6 en una pasada del árbol de tokens; O(n) | Prueba unitaria con documento largo. |
| PR4 | NFR1.4 | Tamaño de documento | Respetar `config.maxFile`; no cargar por encima | `GET /api/file` rechaza con `400`; la UI muestra `error`. |
| PR5 | NFR5.1 | Compatibilidad | Local `127.0.0.1:5600`; desktop-first; viewport ≥ 1024 px | Revisión en el viewport objetivo (no automatizable en CI). |

## Presupuesto de render

- El árbol de tokens se calcula una vez por contenido (caché por contenido en `MarkdownRenderService`).
- Cambiar Previa/Raw no re-parsea si el contenido no cambió.
- El índice se deriva del mismo árbol de tokens (sin segundo parseo).

## Fuera de alcance de U1

- Diff entre versiones (U4), carga de historial (U4), acciones por bloque (U5).
