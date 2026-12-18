<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T04:33:54Z — El estado `status` y `enabled` es de proyecto; la aplicabilidad se deriva para el intent consultado. Las transiciones automáticas solo se ejecutan cuando cambian artefactos del intent seleccionado.
- 2026-12-18T04:33:54Z — El hallazgo R-01 del contrato quedó aceptado como riesgo en su gate. El diseño conserva la forma aprobada y propone que el cliente refresque `GET /reminders?intent=...` después de mutaciones de configuración para recuperar una proyección determinista.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T04:33:54Z — Se separa la configuración durable del proyecto de las observaciones de artefactos por intent, evitando persistir aplicabilidad derivada o editar el árbol AI-DLC.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
