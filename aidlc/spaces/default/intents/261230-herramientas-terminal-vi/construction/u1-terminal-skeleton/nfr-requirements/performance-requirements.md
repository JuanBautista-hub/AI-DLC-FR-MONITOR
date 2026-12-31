# Requisitos de rendimiento — NFR Requirements (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (flujos F1–F7 y máquinas de estado)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR2.2, BR2.5, BR4.1–BR4.3, BR6.4, BR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR5, FR3.1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2; timeouts y refresco)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (pila y herramientas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/nfr-requirements-questions.md` (Q1 = A)

## Contexto

NFR5 (Rendimiento) de `requirements.md` dice: sin SLA numéricos formales; la UI debe ser fluida en local sin bloqueo perceptible; las métricas CPU/RAM se refrescan en el mismo ciclo de estado de `/api/agent` (sin endpoint ni polling separado). La respuesta confirmada Q1 = A mantiene la ausencia de umbral numérico duro y se apoya en los límites ya aprobados (throttle de 25 ms, buffer de 400 KB, aviso de carga a los 5 s).

## Requisitos

| ID | Requisito | Objetivo / criterio medible | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR5.1 | La ventana y la terminal son fluidas en local sin bloqueo perceptible: `GET /api/agent` se compone en un solo ciclo; la salida del PTY se agrupa con throttle de 25 ms antes de publicarse y añadirse al buffer; xterm ajusta dimensiones con `FitAddon` al redimensionar. | Sin umbral numérico duro (Q1 = A); verificación manual en local con `npm start` y la suite existente; sin bloqueo visible al escribir, redimensionar o responder. | NFR5 | BR2.2, BR2.5, BR7.3 |
| NFR5.2 | Una sola petición `GET /api/agent` por refresco (carga inicial y re-consultas deduplicadas/agrupadas tras eventos SSE `agent` o `change`), con métricas CPU/RAM, contexto y Gates en el mismo ciclo; sin endpoint ni polling separados para métricas o contexto. | 1 petición de estado por refresco; 0 endpoints de métricas/contexto; 0 temporizadores de polling; las re-consultas por SSE se agrupan/deduplican. | NFR5, FR3.1 | BR2.2, BR4.3, BR6.5; C1, C2 |
| NFR5.3 | La espera larga es visible y manual: si la carga inicial, un inicio en curso o un refresco supera 5 s se muestra `La conexión está tardando más de lo esperado.` con la acción manual `Reintentar`; no hay bucles de reintento automáticos. | Aviso a los 5 s; 0 reintentos automáticos; el reintento solo se dispara por acción del operador. | NFR5, NFR4 | BR6.4, BR6.5; C2 |
| NFR5.4 | El cálculo de métricas no bloquea el ciclo de estado: RAM como `(1 - freemem/totalmem) × 100` y CPU como delta de tiempos acumulados de `os.cpus()` entre muestras consecutivas; la primera muestra devuelve `cpuPct = null` (la UI muestra `n/d`) sin esperas artificiales. | Lectura de `os` en el mismo ciclo de `GET /api/agent`; sin `setTimeout` ni muestreo bloqueante; primera llamada devuelve `cpuPct: null`. | NFR5, FR3.1 | BR4.1, BR4.2, BR4.3; Q2 = A (functional-design) |

## Límites de recursos medibles

| Recurso | Límite | Verificación |
|---|---|---|
| Buffer de salida del PTY | Últimos 400 KB (`MAX_BUFFER = 400 * 1024`) | Prueba de servidor de truncado |
| Archivos detectados en la salida | Hasta 10, más reciente primero | Prueba de servidor de detección |
| Cuerpos de petición `/api/agent*` | 64 KB (`start`), 256 KB (`input`), 4 KB (`resize`) | Prueba de servidor de límites/400 |
| Historial de comandos en `localStorage` | 20 entradas por proyecto | Prueba de `TerminalPreferencesStore` |
| Dimensiones PTY | `cols` 2–500, `rows` 1–300 | Prueba de servidor de acotado |

## Restricciones de entorno

- Solo local en Windows con Node >= 18 (CI Node 22) y Chrome/Edge (`requirements.md` NFR6).
- Sin servidor de métricas, sin CDN ni servicios externos; la medida de rendimiento se hace en la máquina de desarrollo.
- Cualquier degradación (métricas no disponibles, `localStorage` fallido) no debe introducir esperas ni bloquear la sesión (ver `reliability-requirements.md`).
