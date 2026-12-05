# Monitoring Design — U4 (u4-activity-toasts)

Monitorización local (sin stack cloud).

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Actualización del feed | cliente | < 1 s | Frescura |
| Toast visible | cliente | < 1 s | Aviso oportuno |
| Errores | consola | 0 | Detectar fallos |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| SSE caído | sin eventos tras reconexión | local | desarrollador |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Actualización del feed | < 1 s | por evento |
| Toast visible | < 1 s | por evento notable |

## Logs & Tracing

- Logs en consola local; sin PII. Sin tracing distribuido (app local).
