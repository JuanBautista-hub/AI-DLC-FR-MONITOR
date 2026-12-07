<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-06T03:07:09Z — «Con carga bajo demanda» (Q1 = A) se implementa con `limit`/`offset` en `GET /api/approvals/history` y un control «ver más»; el estado parcial del historial distingue el tramo cargado del total pendiente.
- 2026-12-06T03:07:09Z — El diseño de seguridad se despliega en cuatro capas (cliente, servidor, datos, alcance) con Q3 = A: `resolveSafe` como mecanismo de confinamiento de rutas, `sameOrigin` como frontera de origen, sin autenticación ni uso del token de escritura, y recarga del panel al cambiar de raíz.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-06T03:07:09Z — No se editan `functional-spec.md` ni `frontend-components.md` de U3 para añadir el estado parcial y el control «ver más»: su revisión ya tiene veredicto terminal y escribirlos lo invalidaría. La brecha queda anotada como dependencia en `performance-design.md` y se resuelve en la puerta de aprobación de Functional Design.
- 2026-12-06T03:07:09Z — No se edita `security-requirements.md` pese a los hallazgos R-02 a R-06 de su revisión: el mismo veredicto terminal impide escribirlo, así que el diseño de seguridad recoge esos controles en `security-design.md`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-06T03:07:09Z — Paginación en el contrato C1 frente a tope del servidor: la primera cumple la decisión de «accesible bajo demanda» y coincide con los mockups, pero exige dueño para el backend, que hoy no tiene.
- 2026-12-06T03:07:09Z — Aislamiento por lista (Q2 = A) frente a un estado compartido: dos ciclos de carga/error independientes a cambio de no poder compartir el indicador de carga en una sola señal.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-06T03:07:09Z — Sigue sin dueño la modificación del backend para `limit`/`offset` en C1: las cuatro unidades del plan son de tipo `ui` y `external-dependency-map.md` no registra ninguna dependencia externa.
- 2026-12-06T03:07:09Z — C1 y C4 deben declarar por escrito el confinamiento de rutas, la comprobación de origen y la garantía de render saneado; hasta entonces U3 las da por supuestas.
- 2026-12-06T03:07:09Z — El hallazgo R-07 (cadena de build de Angular sin nombrar) queda resuelto por herencia del scaffold y el build de U1, pero la regla afirmada del equipo sobre «el único build es la compilación de Tailwind» y la UI sin bundler sigue sin actualizarse.
