<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T15:50:43Z — U2 es kind `ui`: `produces_kinds` solo genera `performance-design.md`, `security-design.md`, `logical-components.md` y `traceability.json` (sin scalability/reliability/observability design); Q1 = A fija una señal única `widthClass` con `ResizeObserver` sobre la ventana (alimenta estilos y decisiones de plantilla/foco) y Q2 = A confirma que no se añaden dependencias de verificación de accesibilidad; el sensor de trazabilidad de nfr-design deriva solo los NFRx.y de rendimiento (NFR5.1–5.4) y seguridad (NFR2.1–2.7) de U2.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T15:50:43Z — Se eligió una única señal `widthClass` en TypeScript (no CSS container queries) para que `tabindex`/`aria-describedby` del chip y el foco tras `state-load` dependan del mismo umbral que los estilos; se descartó un observador adicional de viewport.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T15:50:43Z — La revisión adversarial de NFR Design dio READY en iteración 1 con 4 Minor no bloqueantes para el gate: dos filas de tabla con barra vertical sin escapar (`security-design.md` NFR2.5 y `logical-components.md` fila `TerminalApiClient`), verificación de NFR2.4 que cita `/intents` como valor no permitido pese a ser destino permitido/fallback de NFR2.6, y `widthClass` como entrada añadida en componentes C4 (`AgentTerminalHeader`, `SystemStatusChip`) sin registrar esa extensión aditiva ni su valor por defecto.
