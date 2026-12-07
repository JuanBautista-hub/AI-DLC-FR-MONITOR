# Monitoring Design — U3 (u3-approvals)

Monitorización local de la vista de aprobaciones (Q2 = A). Sin stack cloud.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Render inicial de la vista | cliente (performance marks) | < 1 s | Percepción de la vista de aprobaciones |
| Latencia de `GET /api/approvals` | registro de fetch local | < 200 ms | Pendientes al día |
| Latencia de `GET /api/approvals/history` | registro de fetch local | < 200 ms | Historial al día |
| Latencia de cada página del historial | registro de fetch local | < 200 ms | El «ver más» no se siente lento |
| Errores de carga | log de consola | 0 en operación normal | Detectar fallos de la API |
| Actualización SSE | eventos recibidos | < 1 s | Frescura del estado real |
| Tramo de historial cargado | cliente (páginas pedidas) | 100 % del total en vista estable | Detecta que la vista se queda a medias |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Error de carga de pendientes | fallo repetido de `GET /api/approvals` | local (consola) | desarrollador |
| Historial parcial por fallo | `GET /api/approvals/history` falla con un tramo ya cargado | local (consola) | desarrollador |
| Página del historial no cargada | la petición de la página siguiente falla o agota el tiempo | local (consola) | desarrollador |
| SSE caído | sin eventos tras reconexión | local (consola) | desarrollador |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Render inicial | < 1 s | por carga |
| Latencia de API | < 200 ms | por petición |
| Actualización por SSE | < 1 s | por evento |
| Tramo de historial visible | 100 % del total, o aviso explícito de «parcial» | por carga |
| Exactitud del estado real | 100 % (audit gana) | por consulta |

## Logs & Tracing

- **Logs**: consola local estructurada; sin datos personales ni rutas absolutas de documento.
- **Tracing**: no distribuido (una sola app local); se apoya en el audit del backend.
- **Dashboards**: ninguno externo; la propia UI muestra los estados (carga, error, parcial).
