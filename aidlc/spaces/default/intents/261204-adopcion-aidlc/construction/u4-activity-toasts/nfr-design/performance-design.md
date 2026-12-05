# Performance Design — U4 (u4-activity-toasts)

Diseño de rendimiento de actividad y toasts (NFR4.2).

Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

- Actualización incremental del feed por SSE, sin recarga.
- Toasts con cola limitada/ventana; agrupado de ráfagas.
- Sin caché persistente; estado en memoria (servicios de U1).
- Refresco SSE < 1 s; toast < 1 s.
