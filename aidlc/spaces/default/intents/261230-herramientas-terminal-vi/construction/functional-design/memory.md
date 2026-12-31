<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T03:55:04Z — U1 functional-design revisado en 2 iteraciones adversariales: iteración 1 NOT-READY (3 Major: carpeta de artefacto de Gate en Construction, máquina de estados de la ventana sin inicio/fallo desde idle, taxonomía de errores/reintento vs C4; 8 Minor); corregidos los 11 hallazgos; iteración 2 READY con 1 Major y 3 Minor nuevos abiertos en el registro de la revisión para que la persona los valore en el gate/checkpoint (clasificación de errores de GET /api/agent vs state-load, precedencia del estado de TerminalXtermArea, selección de unidad en BR3.3, y AC3.3.x en OK vs traspaso a U2).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T03:29:37Z — U1 functional-design: 5 preguntas abiertas creadas en `construction/u1-terminal-skeleton/functional-design/functional-design-questions.md` (espacios en allowlist, CPU en el primer ciclo, marcas de Gate pendiente, artefacto por Gate, cuándo `Gate no detectado`); pendientes de respuesta del operador en modo "editar el archivo".
