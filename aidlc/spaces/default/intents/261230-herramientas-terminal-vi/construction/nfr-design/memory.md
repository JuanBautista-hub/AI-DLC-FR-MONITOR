<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T04:41:38Z — NFR design U1 completado (6 artefactos + traceability con 20 NFRx.y OK); revisión adversarial iteración 1 READY con hallazgos abiertos en el registro (2 Major: transiciones faltantes en la máquina de estados de la ventana y `command` ausente en la política de allowlist; 4 Minor: forma del JSON de preferencias, ocultos en artefacto de Gate, `instance` en 5xx vía sendFailure, NFR4.5–4.7 fuera de upstream_ids) para que la persona los valore en el checkpoint.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T04:28:25Z — NFR design U1: 5 preguntas abiertas en `construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (reconexión SSE, rate limit en /api/agent/start, ventana de agrupación de re-consultas, id de correlación en logs, aislamiento de métricas/contexto en GET /api/agent); pendientes de respuesta del operador en modo "editar el archivo".
