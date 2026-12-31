# Diseño de monitorización — Infrastructure Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/observability-design.md` (NFR4.5–NFR4.7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/reliability-design.md`, `security-design.md`, `performance-design.md`, `logical-components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/observability-requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/infrastructure-design/infrastructure-design-questions.md` (Q3 = A)

## Enfoque

Monitorización **mínima local** (Q3 = A, coherente con Q4 = A de `nfr-requirements` y `observability-design.md`): no hay APM, Sentry, CloudWatch, Prometheus, dashboards ni alertas externas. Los indicadores se obtienen del estado de salud de `GET /api/agent` y de la consola del servidor local; el operador ve el estado en la propia ventana (mensajes accesibles de la UI).

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Disponibilidad de la sesión PTY | `GET /api/agent` → `info.available`, `info.running` | Cualitativo: `available=false` → mensaje `La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.`; `running=false` → estado vacío | Saber si se puede abrir/usar la terminal y distinguir «sin sesión» de «PTY no disponible» |
| Error de PTY / fin de proceso | `info.ptyError`, `info.exitCode`, línea `[proceso finalizado (código N)]` en el buffer | Cualitativo: `ptyError` no vacío → mensaje de PTY no disponible; `exitCode` visible en `info` | Diagnosticar por qué no arranca o cómo terminó la sesión |
| Muestra CPU/RAM del host | `metrics.cpuPct`, `metrics.ramPct`, `metrics.available`, `metrics.collectedAt` | Cualitativo: `available=false` → `CPU/RAM: No disponible`; campo `null` → `n/d`; primer ciclo `cpuPct=null` | Visibilidad del estado de la máquina (FR3.1/FR3.2) y de la salud del muestreo `os` |
| Contexto y Gates AI-DLC | `context.contextState`, `gateState`, `gates` | Cualitativo: `manual`/`unreadable` → `Gate no detectado`/`Gate: error`; `no-intent`/`unreadable` → `Sin intent activo`/`Contexto no disponible` | Distinguir 0 Gates de fallo de lectura o ausencia de intent |
| Estado de error en la ventana | Estado de `TerminalFeedback` / `TerminalWindow` | Cualitativo: error → franja inline `role="alert"` con acción (`Elegir lanzador`/`Reintentar`) | El operador ve y resuelve el fallo sin herramientas externas |
| Espera de carga | Temporizador de 5 s de `TerminalApiClient`/`TerminalWindow` | 5 s sin respuesta → `La conexión está tardando más de lo esperado.` con `Reintentar` manual | Detectar cuelgues de carga/refresco |
| Degradación de preferencias | Estado de `TerminalPreferencesStore` | Cualitativo: historial vacío (`Sin comandos recientes`), último lanzador conservado si era válido | Saber que `localStorage` falló o está corrupto sin bloquear el uso |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Error interno del servidor | Excepción en `/api/agent*` → `sendFailure` registra la causa en consola y responde 500 genérico | Informativa (sin severidad formal) | Consola del proceso local (desarrollador); sin enrutado externo |
| Alerta inline de la UI | Rechazo de allowlist, fallo de conexión, `session-start` (PTY no disponible/5xx), carga de estado | Informativa (sin severidad formal) | Operador, en la ventana (`TerminalFeedback`, `role="alert"`) |
| Aviso de espera | Carga/inicio/refresco > 5 s | Informativa | Operador (`role="status"` + `Reintentar` manual) |
| Sin alertas automáticas | — | — | No hay monitorización externa ni notificaciones (Q3 = A); el operador actúa desde la ventana |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| La UI refleja el estado real de la sesión | Sin SLO numérico (NFR5 no fija SLA); indicador cualitativo: el estado mostrado coincide con `AgentState` | Por sesión / por refresco |
| `GET /api/agent` responde 200 con valores degradados ante fallo de proveedor | Invariante de diseño (NFR4.2, NFR5.2): un fallo de `os` o de `aidlc-state.md` no deja de responder 200 | Cada petición |
| Aviso de espera a los 5 s | Diseño: aviso si la respuesta tarda > 5 s; sin reintentos automáticos | Cada carga/inicio/refresco |

## Logs & Tracing

| Tema | Diseño | Notas |
|---|---|---|
| Logging del servidor | Solo consola del proceso local; `sendFailure` registra la causa interna (sin tokens, secretos, cabeceras ni cuerpos) y responde `PROBLEMS.internal` (500 genérico) | Sin ficheros de log, sin JSON estructurado, sin id de correlación (Q4 = A de nfr-design) |
| Logging del cliente | Sin telemetría ni envío de logs; los errores se muestran en la UI con copy exacto | `TerminalApiClient` clasifica y `TerminalFeedback` muestra |
| Trazas distribuidas | No aplican: monolito local de un proceso sin llamadas distribuidas | No se añade OpenTelemetry ni similar |
| Retención de logs | La consola es efímera; no hay retención propia de logs de terminal | El audit AI-DLC del workflow es otra capa, fuera de la infraestructura de U1 |
| Dashboards | Ninguno; el «panel» es la ventana de terminal del visor (estado de salud consumido por U2 y errores inline de U1) | Sin Grafana/CloudWatch |
| Correlación de peticiones | Sin id de correlación nuevo | Decisión Q4 = A de `nfr-design` |
