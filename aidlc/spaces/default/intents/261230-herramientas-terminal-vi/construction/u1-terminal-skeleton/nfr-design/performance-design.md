# Diseño de rendimiento — NFR Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/performance-requirements.md` (NFR5.1–NFR5.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/scalability-requirements.md` (NFR5.5, NFR5.6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/observability-requirements.md` (NFR4.5–NFR4.7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/tech-stack-decisions.md` (NFR6.x, pila)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (F1, F4, F6, máquinas de estado)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR2.2, BR2.5, BR4.1–BR4.3, BR6.4, BR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (Q1 = A, Q3 = A, Q5 = A)

## Decisiones de diseño

| Decisión | Diseño elegido | Alternativas descartadas |
|---|---|---|
| Composición del estado | `GET /api/agent` compone `AgentState` en un solo ciclo: `info`/`buffer`/`files` de `TerminalSession`, `metrics` de `SystemMetricsProvider.sample()`, `context`/`gates`/`gateState` de `TerminalContextProvider.read()`. Sin cachés intermedias ni endpoints auxiliares de métricas/contexto. | Endpoint separado de métricas/contexto, polling periódico, payload extendido por SSE (contrato C1/C2 lo prohíbe). |
| Agrupación de salida del PTY | `TerminalSession.append()` acumula en `buffer` (truncado por la cola a `MAX_BUFFER = 400 * 1024`) y en `pending`; un `setTimeout(flush, 25)` publica `agent/data` y programa el escaneo de archivos a 600 ms. | Publicar por cada chunk (demasiados eventos SSE) o por intervalo más largo (latencia perceptible en xterm). |
| Refresco del cliente | `TerminalApiClient` se suscribe a `ViewerDataService.subscribeEvents()` (una sola conexión `SharedEventStream` por space); filtra eventos `agent` y `change`; aplica `auditTime(150)` ms y deduplica peticiones en vuelo (una sola `GET /api/agent` por ventana, sin solapamiento). | Re-consultar por cada evento (ráfagas de N peticiones), polling temporizado, o abrir `EventSource` propios. |
| Reconexión SSE (Q1 = A) | Confiar en la reconexión automática de `EventSource` (el servidor envía `retry: 3000` y heartbeat `: ping` cada 25 s); al recibir `subscribeEventOpenings` con `reconnected: true`, una re-consulta deduplicada de `GET /api/agent`. Sin temporizador ni backoff propio. | Backoff propio en `TerminalApiClient` o no re-consultar al reconectar (descartados). |
| Espera larga | La carga inicial, un inicio en curso o un refresco arrancan un `timer(5000)` que, si la respuesta no llega, muestra `La conexión está tardando más de lo esperado.` con `Reintentar` manual; la respuesta cancela el temporizador. Sin reintentos automáticos. | Reintento automático, timeout de la petición que aborte la sesión PTY de larga duración (prohibido por C2). |
| Muestreo de métricas | `SystemMetricsProvider.sample()` calcula RAM con `os.totalmem()/os.freemem()` y CPU con el delta de tiempos acumulados de `os.cpus()` frente a la muestra anterior guardada en el propio proveedor; la primera llamada devuelve `cpuPct = null` sin esperas. | Muestreo bloqueante de ~100 ms, `os.loadavg()` (no útil en Windows), hilo/trabajador aparte (innecesario). |
| Render de xterm | `TerminalXtermArea` escribe en `Terminal` el buffer inicial al montar/recuperar estado y luego solo los `agent/data` incrementales; `FitAddon` ajusta al redimensionar; sin reescritura completa del buffer por cada evento. | Reescribir el buffer completo en cada refresco (coste alto con 400 KB). |

## Presupuesto de rendimiento

- **Sin umbral numérico duro** (NFR5.1, Q1 = A de `nfr-requirements`): la verificación es manual en local con `npm start` (fluidez percibida al escribir, responder y redimensionar) más las pruebas automáticas de los límites.
- **Presupuesto de peticiones**: 1 `GET /api/agent` por refresco agrupado (ventana de 150 ms) y 0 endpoints de métricas/contexto.
- **Presupuesto de memoria**: buffer del PTY ≤ 400 KB; `files` ≤ 10; historial ≤ 20; cuerpos ≤ 64/256/4 KB.
- **Presupuesto de latencia percibida**: la salida del PTY llega a xterm en lotes de 25 ms; la carga prolongada avisa a los 5 s.

## Trazabilidad de requisitos

| Requisito | Solución de diseño |
|---|---|
| NFR5.1 | Composición en un solo ciclo, throttle 25 ms, buffer acotado, FitAddon y escritura incremental de xterm. |
| NFR5.2 | Una `GET /api/agent` por refresco agrupado con `auditTime(150)` + dedupe en vuelo; métricas/contexto en el mismo ciclo; sin endpoints/polling extra. |
| NFR5.3 | Temporizador de 5 s → aviso con `Reintentar` manual; sin reintentos automáticos. |
| NFR5.4 | Muestreo no bloqueante en `SystemMetricsProvider` con delta de `os.cpus()` y `cpuPct = null` inicial. |
