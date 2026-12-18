<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T01:02:22Z — `PUT /reminders` y `disable` aceptan `?intent=` opcional y caen al intent activo porque C1 no envía `intent` en esas rutas.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T01:02:22Z — detección de artefactos para SSE por sondeo en el servicio (no se modificó `watcher.ts`, fuera de los archivos del plan).
- 2026-12-18T01:02:22Z — Step 13 (`code-summary.md`, `source-manifest.json`, `traceability.json`) lo escribió el orquestador; el desarrollador hizo Steps 1–12 y marcó sus casillas.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T01:02:22Z — `continue` devuelve 404 si el intent no existe y no implementa 409 de estado, siguiendo BR2.3 y el plan frente al contrato C1.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T01:02:22Z — la revisión de arquitectura (advisory) devolvió NOT-READY con 5 hallazgos abiertos (lecturas que reescriben estado global, `?intent=` no documentado, 409/404 de `continue`, backoff del SSE, alcance de los BDD); quedan para el juicio humano.
