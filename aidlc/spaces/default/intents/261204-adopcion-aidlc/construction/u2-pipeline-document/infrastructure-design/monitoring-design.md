# Monitoring Design — U2 (u2-pipeline-document)

Monitorización local (sin stack cloud).

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Render del timeline | cliente | < 1 s | Vista usable |
| Apertura de documento | cliente | < 1 s | Lectura fluida |
| Errores de carga | consola | 0 en operación | Detectar fallos |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Documento no disponible | fallo de carga repetido | local | desarrollador |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Render de timeline | < 1 s | por carga |
| Apertura de documento | < 1 s | por apertura |

## Logs & Tracing

- Logs en consola local; sin PII. Sin tracing distribuido (app local).
