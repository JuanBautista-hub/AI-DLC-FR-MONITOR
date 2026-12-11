<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-10T16:40:58Z — reentrada del Loop-back 5: el plan de U2 se reparó con los pasos 8–11 (las tres aserciones de reloj de los presupuestos que declara U2: render inicial del timeline, reflejo de un evento SSE y apertura de documento, umbral 1000 ms). Los pasos 1–7 se conservan construidos; la decisión de reutilización de artefactos es `Modify`, tomada de forma determinista por el modo autónomo, y auditada.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-10T16:40:58Z — el plan se reparó después de que la persona aprobara el plan previo a la reparación: el motor siguió con el aviso de cambio (Guard Policy `off`) en vez de volver a preguntar. El aviso se dijo a la persona con su oferta de volver al plan aprobado.
- 2026-12-10T16:40:58Z — los pasos 8–10 no dejaron una salida Red real: las tres aserciones pasaron a la primera porque los componentes ya cumplen el presupuesto y el plan no pide cambios de producción. No se fabricó un fallo.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-10T16:40:58Z — los tiempos se miden con dobles síncronos en Chrome Headless: cubren el trabajo de navegador (creación, efectos, render) y no la latencia de red ni el presupuesto de API (< 200 ms), que sigue siendo otro. El rango entre ejecuciones (3,40–13,90 ms en T-RENDER) es ruido de arranque del runner, siempre muy por debajo del umbral.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-10T16:40:58Z — Build and Test lee los tiempos medidos de la salida del runner (`LOG: '[NFR4.2 · …] … ms'`); conviene que esa etapa los recoja como evidencia de T-RENDER, T-SSE y T-DOC en vez de volver a marcarlos `Unverified`.
