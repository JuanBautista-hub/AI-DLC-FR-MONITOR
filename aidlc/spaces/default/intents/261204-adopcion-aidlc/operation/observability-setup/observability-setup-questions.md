# Preguntas y respuestas — Observability Setup

## Preguntas

1. ¿Qué dashboards y métricas se necesitan?
2. ¿Qué alarmas y umbrales se configurarán?
3. ¿Qué SLO y SLI aplican?
4. ¿Se requiere logging, tracing o detección de anomalías remota?

## Respuestas confirmadas

- No se configuran dashboards CloudWatch, alarmas AWS ni X-Ray.
- La observabilidad actual se limita a logs de consola y health check local.
- No se define SLO formal hasta disponer de un entorno compartido.
- Para un futuro alojamiento se deberán medir disponibilidad, errores y latencia.

## Sources

- `aidlc/spaces/default/memory/team.md`
- `aidlc/spaces/default/intents/261204-adopcion-aidlc/operation/deployment-execution/health-check-report.md`

## Consolidated Summary Confirmation

La observabilidad actual es local y mínima: consola del proceso, health check en `127.0.0.1:5600` y registro manual de errores. No se habilitan servicios remotos hasta que exista un entorno compartido.

Does this all look correct?

[Answer]: Looks correct
