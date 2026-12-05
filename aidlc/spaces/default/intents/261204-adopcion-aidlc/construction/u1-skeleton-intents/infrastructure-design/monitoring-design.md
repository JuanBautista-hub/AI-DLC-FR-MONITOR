# Monitoring Design — U1 (u1-skeleton-intents)

Monitorización local de la unidad de Intents (Q2 = A). Sin stack cloud.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Tiempo de render inicial | cliente (performance marks) | < 1 s | Percepción de la vista |
| Latencia de API | registro de fetch local | < 200 ms | Estado real a tiempo |
| Errores de carga | log de consola | 0 en operación normal | Detectar fallos de la API |
| Actualización SSE | eventos recibidos | < 1 s | Frescura del estado real |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Error de carga de intents | fallo repetido de `getIntents` | local (consola) | desarrollador |
| SSE caído | sin eventos tras reconexión | local (consola) | desarrollador |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Render inicial | < 1 s | por carga |
| Actualización por SSE | < 1 s | por evento |
| Exactitud del estado real | 100% (audit gana) | por consulta |

## Logs & Tracing

- **Logs**: consola local estructurada; sin datos personales.
- **Tracing**: no distribuido (una sola app local); se apoya en el audit del backend.
- **Dashboards**: ninguno externo; la propia UI muestra estados.
