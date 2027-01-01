<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T16:02:12Z — U2 no añade infraestructura: reutiliza el proceso Node/Express local, la SPA `/app/`, el SSE `/api/events`, `node-pty`, `TerminalPreferencesStore` y el visor `/workspace`; no se hizo preguntas de stage porque `requirements.md`, `team.md ## Deployment` y el diseño NFR ya fijan local-only, CI sin cambios y monitorización mínima local (además de las respuestas equivalentes de U1).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T16:02:12Z — La revisión adversarial de Infrastructure Design dio READY en iteración 1 con 5 Minor no bloqueantes para el gate: descripción «solo lectura» del artefacto del Gate en el visor (que admite edición), omisión de `lastLauncher` al describir la clave de `localStorage`, atribución de `sendFailure` a U1 cuando es helper backend preexistente, inconsistencia `OK`/`N/A` en `traceability.json`, y sensores del engine no ejecutados por CLI por el límite de escritura del revisor.
