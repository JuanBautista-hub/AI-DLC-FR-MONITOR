<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-30T18:56:51Z — el equipo confirmó las seis respuestas A: UI en componentes standalone hijos bajo `TerminalWindow`, allowlist en `TerminalLauncherPolicy` en ruta y servicio, contrato de estado único extendido en `GET /api/agent`/SSE con CPU/RAM y contexto AI-DLC, propiedad de estado en cuatro bloques, contenedor con outputs y `TerminalPreferencesStore` para `localStorage`.
- 2026-12-30T18:56:51Z — se añadió `TerminalE2ETestBase` como componente aislado para trazar US8.1/FR8 sin mezclar la suite Playwright local con el runtime ni con el CI actual.

## Deviations
- 2026-12-30T18:56:51Z — se agruparon `InlineAlert` y `FeedbackRegion` en `TerminalFeedback` y el historial dentro de `LauncherMenu` para no fragmentar en exceso el catálogo; la especificación de interacción conserva las secciones detalladas por componente.

## Tradeoffs
- 2026-12-30T18:56:51Z — `TerminalContextProvider` y `SystemMetricsProvider` se mantienen separados para aislar la lectura del árbol AI-DLC de la lectura del módulo `os`, aunque ambos alimentan el mismo contrato de estado.

## Open questions
- 2026-12-30T18:56:51Z — confirmar en Contract Design la forma exacta del payload ampliado de `GET /api/agent`/SSE y la clave namespaced definitiva de `localStorage` por proyecto/space.
