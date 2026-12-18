<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-17T22:26:35Z — Se documentaron tres contratos internos: C1 OpenAPI (U1→U2/U3), C2 AsyncAPI del SSE nuevo (U1→U2/U3) y C3 shared-schema del servicio Angular (U2→U3); sin consumidores externos (Q1 = A).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T04:23:10Z — Q6 solicita token de sesión en SSE, pero `EventSource` nativo no admite cabeceras personalizadas. Se añadió Q7 para decidir entre streaming `fetch` con cabecera, token en URL o mismo origen solamente antes de fijar el contrato.
- 2026-12-18T04:23:10Z — La respuesta a Q7 elige streaming `fetch` con `x-viewer-token` y comprobación de mismo origen; el cliente será responsable de reconectar y enviar `Last-Event-ID`.
