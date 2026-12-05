# Performance Design — U2 (u2-pipeline-document)

Diseño de rendimiento de pipeline y documento (NFR4.2).

Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

## Estrategias

- **Carga bajo demanda** del documento al seleccionar un artefacto.
- **Render incremental** del Markdown; sin re-render del timeline.
- **Sin caché persistente**: estado en memoria (reutiliza servicios de U1).
- **Refresco por SSE** del timeline/artefactos.

## Presupuestos

- API < 200 ms; timeline < 1 s; documento < 1 s; SSE < 1 s.
