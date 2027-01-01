<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T15:21:02Z — U2 es kind `ui`: `produces_kinds` excluye `entities` y `rules`, así que la etapa produce `functional-spec.md`, `frontend-components.md` y `traceability.json`, con la especificación funcional autosuficiente. Q1 = A fija que `[Revisar artefacto]` abre el artefacto con `SelectedDocumentService` + Router a `/workspace?path=...&returnTo=/terminal`; el nombre accesible del chip de Gate es su texto visible `Gate: {stage}` (contrato C6) y `Gate pendiente: {stage}` pasa a `title`; C4 rige las entradas de `WaitingNoticeBar` y `manualMode = (gateState === 'manual')`.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T15:21:02Z — Para que «Volver» del visor regrese a `/app/terminal` se incluye un cambio aditivo mínimo en `WorkspaceViewComponent.returnToList()` (aceptar `returnTo=/terminal`) en lugar de aceptar que caiga a `/intents`; para el botón `Reintentar` de `state-load`/`metrics-load` se amplía de forma aditiva `TerminalErrorType` y `TerminalFeedbackComponent.actionLabel()` en archivos de U1 en lugar de reutilizar `connection` (que desviaría el reintento al inicio de sesión).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T15:21:02Z — La revisión adversarial iteración 2 dio READY con Minors abiertos para valorar en el gate: R-07 (filas `N/A` extra en `traceability.json` atribuidas al sensor) y tres nuevos (etiqueta fija «Volver a artefactos» del visor, props opcionales `commands`/`requestChangesPrefix` no listados en la tabla de `QuickCommandBar`, y `stateError` sin efecto DOM concretado).
