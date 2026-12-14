<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-12T06:04:42Z — Q8 eligió solo A: la primera versión excluye colaboración multiusuario/tiempo real y persistencia de ediciones en servidor más allá de escribir el archivo. Se interpreta que las cuatro piezas del visor (esquema/filtros, vistas/diff, acciones contextuales, panel AI-DLC) siguen en el alcance porque B y C no se marcaron y D (ninguna exclusión) tampoco.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

- 2026-12-12T06:04:42Z — Q1 y Q3 se respondieron solo con A (navegación/entendimiento como problema y la navegación rápida como métrica). Se trata la navegación como métrica primaria y los demás beneficios (diff, acciones IA, panel) se registran como [assumption] en los artefactos en lugar de descartarlos, ya que el alcance `feature` los incluye.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

- 2026-12-12T06:04:42Z — confirmar en etapas posteriores si la primera versión entrega las cuatro piezas o prioriza navegación/filtros; Q8 no excluyó la IA autónoma (B) ni cambios al motor `aidlc` (C), así que quedan abiertos.
