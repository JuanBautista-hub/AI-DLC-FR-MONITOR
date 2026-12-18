<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T05:07:01Z — C2 usa `fetch` streaming con `x-viewer-token` y validación de mismo origen, según la respuesta Q7; `EventSource` queda únicamente para el stream existente del visor. El cliente reenvía `Last-Event-ID` y recibe snapshots vigentes, sin replay histórico.
- 2026-12-18T05:07:01Z — U2 expone C3 a U3 y es responsable de cargar los artefactos por C1 para que la vista no tenga que acceder directamente al backend.
- 2026-12-18T01:19:26Z — unidad `ui` sin `entities.md`/`rules.md`: `functional-spec.md` es autocontenida y los targets de trazabilidad apuntan a `functional-spec.md`.
- 2026-12-18T01:19:26Z — no se añadió archivo de preguntas: los requisitos, C3 y la ficha de componentes ya responden el diseño de U2 y las preguntas en Construction son excepcionales.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T01:19:26Z — Step 2/3 (archivo de preguntas) no se ejecutó al no detectar huecos genuinos en los insumos.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T01:19:26Z — la descripción de los componentes y los flujos se apoyó en el contrato C3 ya aprobado para conservar compatibilidad con U3.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T01:19:26Z — en `requirements.md` el texto «en este intent» de «No volver a recordar» aplica sobre la configuración de proyecto (`enabled: false`), tal como recogen los supuestos.
