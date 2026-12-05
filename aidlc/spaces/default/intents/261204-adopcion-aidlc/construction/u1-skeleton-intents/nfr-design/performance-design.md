# Performance Design — U1 (u1-skeleton-intents)

Diseño de rendimiento para la vista de Intents, derivado de `performance-requirements.md` (NFR4.2).

Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

## Estrategias

- **Lazy loading**: las etapas del intent se cargan al seleccionarlo, no al cargar la lista.
- **Actualización push**: la vista se refresca por SSE (`sync`/`change`) sin recargar ni sondear.
- **Render incremental**: la lista se actualiza por elementos; sin re-render completo.
- **Sin caché persistente**: el estado vive en memoria (`ViewerStateService`); la fuente es la API local.

## Presupuestos

- Respuesta de API < 200 ms (local).
- Render inicial < 1 s.
- Refresco por SSE visible < 1 s.

## Medición

- Verificación local en el checkpoint; sin entorno de carga.
