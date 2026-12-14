<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-12T06:25:58Z — "Comparar Cambios" se interpretó como diff contra versiones previas vía git (Q2=A) más diff entre etapas distintas leyendo archivos; ambos son factibles sin tocar el motor `aidlc`.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

- 2026-12-12T06:25:58Z — Se recomienda librería Markdown y de diff (Q3=A, Q4=B) en lugar de extender el renderer propio; se acepta la dependencia a cambio de AST, anclas y diff fiables, con sanitización obligatoria.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

- 2026-12-12T06:25:58Z — confirmar en Diseño el rendimiento del diff en artefactos muy largos y la cobertura de git por archivo bajo `aidlc/`.
