<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T05:56:32Z — U3 conserva `PreConstructionRemindersService` de C3 como fuente única para artefactos, aplicabilidad y acciones; no se conecta directamente a C1 ni a C2. La implementación de C2 con fetch autenticado queda encapsulada en U2.
- 2026-12-18T01:55:20Z — unidad `ui` sin `entities.md`/`rules.md`: `functional-spec.md` es autocontenida y los targets de trazabilidad apuntan a `functional-spec.md`.
- 2026-12-18T01:55:20Z — la vista consume solo `PreConstructionRemindersService` (C3); no hay llamadas directas a C1/C2 desde U3.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T01:55:20Z — Step 2/3 (archivo de preguntas) no se ejecutó al no detectar huecos genuinos: FR4.1–FR4.5, C3 y la ficha de componentes ya responden el diseño de U3.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T01:55:20Z — el render Mermaid se diseña con estado por bloque (`pending`/`svg`/`fallback`) para aislar fallos por bloque y no romper la vista.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T01:55:20Z — confirmar en Build and Test que `/vendor/mermaid.js` está disponible como asset servido para la carga perezosa de `/design`.
