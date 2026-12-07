<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-06T02:55:49Z — «Documento no disponible» = la aprobación no tiene documento (Q3 = A): se detecta con `documentPath` vacío, sin pedir nada al backend, y el aviso por documento ilegible queda en manos de `DocumentViewerComponent` (U2); ni C1, ni C3, ni C4 necesitan cambio.
- 2026-12-06T02:55:49Z — «Accesible bajo demanda» (Q2 = B) se materializa como paginación de `GET /api/approvals/history`; C1 no la declara hoy, así que la dependencia queda anotada en `performance-requirements.md` en lugar de darse por resuelta.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-06T02:55:49Z — No se repiten las preguntas de rendimiento, seguridad y stack ya respondidas para U1, U2 y U4: el protocolo no vuelve a preguntar lo ya contestado, así que los objetivos de esta unidad derivan de esas respuestas.
- 2026-12-06T02:55:49Z — No se producen `scalability-requirements.md`, `reliability-requirements.md` ni `observability-requirements.md`: `produces_kinds` los reserva a unidades de tipo `service` y U3 es de tipo `ui`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-06T02:55:49Z — Tope de 100 decisiones en el historial en lugar de paginación completa: mantiene la vista simple en local, a cambio de tener que pedir una extensión del contrato C1 al backend.
- 2026-12-06T02:55:49Z — Listas de todo el espacio de trabajo (Q1 = A) en lugar de filtrar por intent: evita tocar el modelo compartido `ApprovalView` (C3, dueño U1), a cambio de no poder filtrar por intent.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-06T02:55:49Z — C1 (backend) no declara paginación en `GET /api/approvals/history`: hace falta acordar `limit`/`offset` para que las decisiones anteriores a las 100 más recientes sean accesibles bajo demanda (Q2 = B).
- 2026-12-06T02:55:49Z — AC3.1.4 habla de «documento que no se puede leer» y Q3 = A define «no disponible» como aprobación sin documento: la Functional Design de U3 debe cubrir ambas situaciones en la redacción del criterio.
- 2026-12-06T02:55:49Z — Sigue abierto en C2 qué evento SSE dispara el refresco de la lista de pendientes (backend y U1); la vista depende de ese contrato para cumplir AC3.1.2.
