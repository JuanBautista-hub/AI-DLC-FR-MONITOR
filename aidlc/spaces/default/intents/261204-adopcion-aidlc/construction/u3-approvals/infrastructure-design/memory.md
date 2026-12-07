<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-06T03:17:23Z — «Local-only» (Q1 = A) se interpreta como que la ampliación de `GET /api/approvals/history` con `limit`/`offset` se entrega en el proceso Node ya en ejecución, sin servicio, contenedor ni entorno nuevo.
- 2026-12-06T03:17:23Z — El aviso de consola por historial parcial (Q2 = A) se modela como alerta local, no como incidente: la herramienta es de escritorio y no hay quién reciba una notificación.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-06T03:17:23Z — No se diseñan escalabilidad, fiabilidad ni observabilidad como infraestructura cloud: en NFR Design esos artefactos no se producen para una unidad `ui` y el proyecto no tiene infraestructura cloud que dimensionar.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-06T03:17:23Z — Metricas de cliente en lugar de instrumentación del servidor para los presupuestos de latencia: evita tocar el backend, a cambio de medir solo lo que ve la vista.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-06T03:17:23Z — La ampliación de C1 con `limit`/`offset` sigue sin dueño asignado: la infraestructura la da por entregada en el mismo proceso, pero el plan no tiene ninguna unidad que la construya.
- 2026-12-06T03:17:23Z — El backend difunde `decision` al resolver una aprobación y C2 no lo declara; el refresco por SSE de la lista de pendientes depende de cerrar ese contrato.
