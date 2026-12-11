# Preguntas y respuestas — Incident Response

## Preguntas

1. ¿Qué incidentes requieren respuesta?
2. ¿Cuál es la severidad y el tiempo de respuesta?
3. ¿Cuál es la ruta de escalación?
4. ¿Qué evidencia debe conservarse?

## Respuestas confirmadas

- Se atienden fallos de arranque, indisponibilidad local, errores funcionales y regresiones del flujo principal.
- La severidad depende del impacto: bloqueo total, degradación funcional o incidente menor.
- La escalación se realiza al desarrollador responsable mediante issue o pull request.
- Se conserva timestamp, commit, logs, pasos de reproducción, comandos ejecutados y resultado del rollback.

## Sources

- `aidlc/spaces/default/memory/phases/operation.md`
- `aidlc/spaces/default/intents/261204-adopcion-aidlc/operation/observability-setup/log-queries.md`

## Consolidated Summary Confirmation

La respuesta a incidentes se limita al entorno local. Incluye diagnóstico, registro de evidencia, rollback Git y seguimiento mediante issue o pull request; no incluye on-call ni servicios remotos.

Does this all look correct?

[Answer]: Looks correct
