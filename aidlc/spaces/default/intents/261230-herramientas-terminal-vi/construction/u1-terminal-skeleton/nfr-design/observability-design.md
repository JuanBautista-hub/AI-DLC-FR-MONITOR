# Diseño de observabilidad — NFR Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/observability-requirements.md` (NFR4.5–NFR4.7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/security-requirements.md` (NFR2.3), `performance-requirements.md`, `reliability-requirements.md`, `tech-stack-decisions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (F4, F7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR1.7, BR2.2, BR2.9, BR3.4, BR3.5, BR4.2, BR4.3, BR6.1, BR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (Q4 = A)

## Enfoque

Observabilidad **mínima local** (Q4 = A de `nfr-requirements` y Q4 = A de `nfr-design`): sin telemetría de cliente, sin exportación a servicios externos, sin trazas distribuidas, sin dashboards ni alertas, y sin identificador de correlación nuevo. El diagnóstico se apoya en la consola del servidor local y en el estado de salud que expone `GET /api/agent`.

## Decisiones de diseño

| Decisión | Diseño elegido | Alternativas descartadas |
|---|---|---|
| Registro de errores del servidor | Se mantiene el patrón existente: `sendFailure` registra la causa interna en consola (`console`) y responde `PROBLEMS.internal` (500 genérico); el resto de errores responden `Problem` RFC 9457 en español. Nunca se registran tokens, secretos, cabeceras de autorización ni cuerpos de petición; el cuerpo de error al cliente nunca incluye el mensaje interno en 5xx. | Logs estructurados JSON con nivel configurable, id de correlación por petición (Q4 = A), ficheros de log propios, rotación. |
| Señal de salud | `GET /api/agent` como única fuente de estado: `info.available`, `info.running`, `info.ptyError`, `info.exitCode`, `metrics.cpuPct`/`ramPct`/`available`/`collectedAt`, `context` (`intent`/`phase`/`stage`/`status`/`contextState`), `gates`, `gateState`; `GET /api/agent/files` para los archivos detectados. Sin endpoint de health separado. | Endpoint `/health` aparte o métricas de proceso. |
| Traducción a la UI | La UI clasifica y traduce cada estado degradado a mensajes claros en español (copy exacto de `interaction-spec.md`) sin mostrar JSON crudo ni tokens; errores inline con `role="alert"`, carga con `role="status"`, confirmaciones/avisos con `aria-live="polite"`. | Mostrar el cuerpo del error o detalles técnicos en la ventana. |
| Métricas de la aplicación | No se recopilan ni exportan métricas de la aplicación; `SystemMetricSample` es una lectura del host (CPU/RAM pedida por requisito) y se entrega en el ciclo de estado, sin eventos SSE ni polling propios. | Contadores de peticiones/errores, histogramas de latencia, exportadores Prometheus/OpenTelemetry. |
| Trazas | No aplica: monolito local sin llamadas distribuidas; la única frontera es HTTP local → PTY del sistema. | Trazas distribuidas (fuera de alcance). |
| Alertas y escalado | Ninguna alerta automática; el operador ve el estado en la propia ventana y decide (`Reintentar`/`Elegir lanzador`). Sin escalado ni notificaciones externas. | Alertas por correo/webhook, panel de operaciones. |
| SLI/SLO | Solo indicadores cualitativos: la ventana refleja el estado real; la carga se anuncia; los errores se muestran con acción. Sin SLO numérico (NFR5 no fija SLA). | SLO formales y presupuesto de errores (no aplican a herramienta local). |

## Consola del servidor — qué se registra y qué no

| Situación | Se registra | No se registra |
|---|---|---|
| Error interno en `/api/agent*` (5xx) | Causa interna en consola vía `sendFailure` | Tokens, cabeceras, cuerpo de la petición, secretos |
| Rechazo de allowlist (400) | Nada (respuesta RFC 9457 al cliente) | El comando rechazado como secreto (es texto del operador; no es necesario en log) |
| Error de red/HTTP en la UI | Nada en servidor; `TerminalApiClient` clasifica el error y `TerminalFeedback` lo muestra | Datos del usuario |
| Fin de proceso PTY | No se registra en log propio; el estado `exitCode` queda en `info` y la línea `[proceso finalizado (código N)]` en el buffer | — |

## Trazabilidad de requisitos

| Requisito | Solución de diseño |
|---|---|
| NFR4.5 | Patrón existente `send()`/`sendFailure`: causa interna solo en consola, 5xx genérico al cliente, RFC 9457 en español, sin secretos ni cuerpos crudos. |
| NFR4.6 | `GET /api/agent` expone los campos de salud y degradación; la UI los traduce a copy exacto con acción de reintento por tipo. |
| NFR4.7 | Sin telemetría de cliente, exportación, trazas, dashboards ni alertas; diagnóstico por consola + `GET /api/agent` (+ `/api/agent/files`) en el mismo ciclo. |
