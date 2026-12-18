<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-17T21:17:08Z — Se fijó la carpeta canónica `<record>/inception/pre-construction/` para database-schema.md y ui-mockups.md (Q5 = A), y la máquina de estados con reversión solo de drafted a pending (Q6 = A).
- 2026-12-18T04:07:31Z — Se reejecuta Domain Design tras la revisión de Requirements Analysis; se conservan los límites de componentes y ADRs anteriores porque el nuevo requisito de validar el plan antes del código es de proceso, no añade un componente de runtime.
- 2026-12-18T04:07:31Z — Se conserva la decisión de ADR-007 sobre estado persistido de proyecto y transiciones observadas en el intent seleccionado; el riesgo aceptado sobre varios intents queda explícito para la revisión humana.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
