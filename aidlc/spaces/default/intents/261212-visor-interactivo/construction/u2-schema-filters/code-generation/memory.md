<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-12T19:03:33Z — el primer runner Angular dirigido a U2 falló durante compilación TypeScript porque aún no existen `analyze`, `filterLines`, `renderBlocks` ni las salidas de toggle. La falla es el Red esperado antes de implementar; el runner Karma sí está disponible.
- 2026-12-12T19:12:30Z — el primer escenario BDD falló por el API de análisis aún ausente; después las pruebas Angular también mostraron fallos de compilación esperados por modelos/métodos U2 sin implementar. Tras completar la implementación, BDD y las 47 pruebas del workspace pasaron.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-12T19:12:30Z — el renderer de U1 conserva `render(markdown): string` al concatenar fragmentos emitidos por el mismo escáner de líneas; los rangos para Previa se calculan antes de insertar HTML y Raw permanece fuente literal.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-12T19:25:47Z — NFR1.1 ahora tiene una prueba integrada reproducible con fixture Markdown de 500 líneas que mide índice y salto con el presupuesto de 3 s; el reviewer confirmó la referencia en traza y resumen.
