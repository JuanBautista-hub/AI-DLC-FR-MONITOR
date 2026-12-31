# Requisitos de observabilidad — NFR Requirements (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (flujo F4 y F7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR1.7, BR2.2, BR2.9, BR3.4, BR3.5, BR4.2, BR4.3, BR6.1, BR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR2, NFR4, NFR5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/nfr-requirements-questions.md` (Q4 = A)

## Contexto

Los requisitos no fijan observabilidad externa (sin métricas, alertas ni trazas en el alcance) y Q4 = A confirma el mínimo local: errores del servidor al console (patrón actual `send()`/`sendFailure`) sin filtrar secretos, y estado de salud visible por `GET /api/agent`. No hay telemetría de cliente ni infraestructura nueva.

## Requisitos

| ID | Requisito | Criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR4.5 | Registro de errores del servidor en consola con el patrón existente: `sendFailure` registra la causa interna en consola y responde un problema genérico 500; el resto de errores responde RFC 9457 en español; nunca se escriben en consola ni en respuestas tokens, secretos, cuerpos crudos ni stack traces hacia el cliente. | Revisión de los caminos de error de `TerminalHttpApi`/`lib/http.ts`; ninguna respuesta al cliente contiene detalles internos en 5xx. | NFR4, NFR2 | BR1.7, BR6.1 |
| NFR4.6 | Estado de salud observable por `GET /api/agent`: `info.available`, `info.running`, `info.ptyError`, `info.exitCode`, `metrics.available`, `metrics.collectedAt`, `gateState` (`ok`/`manual`/`unreadable`), `contextState` (`ok`/`no-intent`/`unreadable`) y la lista `gates`; la UI traduce cada estado degradado a mensajes claros en español (sin JSON crudo ni tokens) y ofrece la acción de reintento que corresponda. | Revisión del contrato C1 y pruebas de que cada campo se expone; la UI muestra copy exacto por estado degradado. | NFR4, FR3.1, FR3.3, FR4.3 | BR2.2, BR3.4, BR3.5, BR4.2, BR6.3 |
| NFR4.7 | Observabilidad mínima sin infraestructura nueva: sin telemetría de cliente, sin exportación a servicios externos, sin trazas distribuidas, sin dashboards ni alertas; el diagnóstico se apoya en la consola del servidor y en el estado de `GET /api/agent` (y `GET /api/agent/files` para los archivos detectados). | Revisión: no se añaden dependencias ni endpoints de telemetría; el estado se obtiene de `/api/agent` en el mismo ciclo, sin polling ni SSE de métricas. | NFR4, NFR5 | BR1.7, BR2.2, BR2.9, BR4.3 |

## SLI/SLO y alertas

- **SLI/SLO formales**: no se definen (NFR5 sin SLA numérico; herramienta local de un usuario). Los indicadores cualitativos son: la ventana responde y refleja el estado real; `GET /api/agent` expone los campos de salud arriba; la UI anuncia cargas, errores y degradaciones con `role="status"`/`role="alert"`/`aria-live`.
- **Alertas**: ninguna; el operador ve el estado en la propia ventana (chip de estado/avisos en U2, errores inline en U1).
- **Logs**: solo consola del servidor local; sin ficheros de log propios de la terminal ni retención adicional.
- **Trazas**: no aplica (monolito local sin llamadas distribuidas).
