<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T16:56:39Z — El plan aprobado se ejecutó completo por el developer (15 pasos): modelos puros `terminal-header.models.ts` con helpers adicionales (`metricsChipState`, `contextLines`, `gateGroupState`, `noticeVisible`, `artifactQueryParams`, `quickCommandAriaLabel`), 5 componentes presentacionales nuevos, extensiones de header/ventana/feedback/`TerminalErrorType`, allowlist `returnTo=/terminal` en `WorkspaceViewComponent.returnToList()` y BDD `features/terminal-header-context.feature`.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T16:56:39Z — El «estado ocupado breve» del botón de respuesta se implementó sin temporizador (para respetar «0 temporizadores nuevos»); los componentes extendidos de U1 conservan su estrategia de detección original y los nuevos usan `OnPush`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T16:56:39Z — Se añadieron helpers puros a `terminal-header.models.ts` para compartir lógica entre componentes y BDD sin Angular (coherente con «modelos puros sin navegador»).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T16:56:39Z — La revisión adversarial de Code Generation dio READY en iteración 1 con 2 Major abiertos para el gate (registro/historial y toast de éxito de `Request Changes: …` antes de conocer el resultado del `POST /api/agent/input`, con `lastSubmittedLine` obsoleto tras envío correcto; falta el «estado ocupado breve» real de los botones de respuesta inmediata) y 3 Minor (`handleXtermRetry` no reconduce `state-load` a `retryStateLoad`; slots de extensión de U3 con `aria-hidden="true"`; falta prueba NFR2.5 con `intent`/`phase`/`stage` hostiles en contexto/aria-label). El comando de verificación registrado pasó con salida 0 (Angular 833/833, 89,77 % líneas; servidor 242 pass, 91,49 %).
