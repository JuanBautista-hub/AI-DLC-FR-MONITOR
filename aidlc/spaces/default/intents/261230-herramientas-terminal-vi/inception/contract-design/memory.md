<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-30T21:27:00Z — El contrato HTTP/SSE se modeló con OpenAPI/AsyncAPI inline y los contratos Angular/E2E con bloques shared-schema; `/api/file` se dejó como contrato existente no redefinido.

## Deviations
- 2026-12-30T21:27:00Z — El revisor emitió NOT-READY con 5 Major y 5 Minor; se presentaron los hallazgos en el gate sin corregirlos en esta pasada.

## Tradeoffs
- 2026-12-30T21:27:00Z — Se separaron C3 (estado base U1), C4 (extensión U2) y C5 (extensión U3), pero la frontera de campos compartidos de `TerminalUiState` quedó solapada y requiere ajuste si la persona pide revisión.

## Open questions
- 2026-12-30T21:27:00Z — Confirmar si el usuario pide corregir R-01–R-10: modelo de modo manual, propiedad de campos/Feedback, evento `agent:edited`, selectores E2E completos, nulabilidad OAS, `Problem`, timeouts/reintentos, semántica de `start` y duplicación C4/C5.
