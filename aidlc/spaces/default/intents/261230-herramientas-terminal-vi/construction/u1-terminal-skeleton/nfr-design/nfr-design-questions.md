# NFR Design — Preguntas (u1-terminal-skeleton)

Contexto: diseño de los patrones NFR de U1 `u1-terminal-skeleton` a partir de los requisitos ya cerrados (`nfr-requirements/`), `functional-spec.md`, `rules.md` y `contract-summary.md`. La mayoría de patrones están fijados por contrato; estas preguntas cierran las decisiones de diseño que quedan abiertas.

## Q1. [Arquitectura] ¿Cómo tratamos una caída o reconexión del stream SSE (`/api/events`)?

El servidor SSE ya emite `retry: 3000`, snapshot inicial y heartbeat cada 25 s; `SharedEventStream` reutiliza una única conexión por space y notifica aperturas/reconexiones con `{ space, reconnected }`.

- A. Confiar en la reconexión automática de `EventSource` (retry 3000 ms) y, al reconectar (`reconnected: true`), re-consultar `GET /api/agent` una vez deduplicada; sin temporizador de reconexión propio. (Recomendada)
- B. Añadir un temporizador propio de reconexión con backoff en `TerminalApiClient`.
- C. No hacer nada especial: al reconectar, la UI se actualiza solo con eventos nuevos.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Confiar en la reconexión automática de `EventSource` con retry 3000 ms y, al reconectar con `reconnected: true`, re-consultar `GET /api/agent` una vez deduplicada; sin temporizador propio).

## Q2. [Seguridad] ¿Añadimos limitación de tasa o bloqueo por intentos en `POST /api/agent/start`?

La herramienta es local (127.0.0.1) y las escrituras ya exigen `trustedLocal` o `sameOrigin` + `x-viewer-token`; la allowlist exacta se aplica en `TerminalLauncherPolicy` y se revalida en `TerminalSession`.

- A. No: origen/token + allowlist exacta + revalidación bastan; sin estado de rate limit nuevo en memoria. (Recomendada)
- B. Sí: limitar los intentos de inicio por proceso (por ejemplo 10 por minuto) y responder 429 RFC 9457 al exceder.
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (No añadir rate limit: origen/token + allowlist exacta + revalidación en `TerminalSession` bastan; sin estado nuevo en memoria).

## Q3. [Arquitectura] ¿Qué ventana de agrupación usamos para las re-consultas de estado tras eventos SSE?

`TerminalApiClient` re-consulta `GET /api/agent` tras eventos `agent`/`change`; el visor ya usa `auditTime(150)` en otras vistas para agrupar ráfagas.

- A. `auditTime(150)` ms (mismo patrón que las vistas existentes): como máximo una re-consulta por ventana de 150 ms, además de deduplicar peticiones en vuelo. (Recomendada)
- B. 300 ms para agrupar más ráfagas.
- C. Sin ventana: una re-consulta inmediata por evento, solo deduplicando en vuelo.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Ventana `auditTime(150)` ms como en las vistas existentes: como máximo una re-consulta cada 150 ms, además de deduplicar peticiones en vuelo).

## Q4. [Operación] ¿Añadimos un identificador de correlación por petición en los logs del servidor?

La observabilidad acordada es mínima local (errores al console con el patrón existente, estado visible por `GET /api/agent`, sin telemetría ni infraestructura nueva).

- A. No: mantener los logs de error actuales (`sendFailure` registra la causa en consola) sin id de correlación nuevo. (Recomendada)
- B. Sí: añadir un id corto por petición en el log de consola del error, sin exponerlo al cliente.
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Mantener los logs de error actuales de `sendFailure` en consola, sin id de correlación nuevo).

## Q5. [Arquitectura] ¿Cómo aislamos las lecturas de métricas y contexto dentro del ciclo de estado de `GET /api/agent`?

El estado extendido compone sesión, buffer, archivos, métricas (`SystemMetricsProvider`) y contexto/Gates (`TerminalContextProvider`).

- A. Cada proveedor se ejecuta en su propio bloque aislado dentro de `GET /api/agent`: un fallo de métricas devuelve la muestra degradada (`available: false` / `null`) y un fallo de contexto deja `contextState: unreadable`/`gateState: unreadable`; el resto del estado se compone igual (200). (Recomendada)
- B. Si falla cualquiera de los dos proveedores, `GET /api/agent` falla completo con 500.
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Aislar cada proveedor en su propio bloque dentro de `GET /api/agent`: fallo de métricas → muestra degradada; fallo de contexto → `unreadable`; el resto del estado se compone igual con 200).

## Consolidated Summary Confirmation

- Q1: Confiar en la reconexión automática de `EventSource` (retry 3000 ms) y, al reconectar con `reconnected: true`, re-consultar `GET /api/agent` una vez deduplicada; sin temporizador propio.
- Q2: Sin limitación de tasa en `POST /api/agent/start`: origen/token + allowlist exacta + revalidación en `TerminalSession` bastan.
- Q3: Agrupar las re-consultas de estado con `auditTime(150)` ms y deduplicar peticiones en vuelo.
- Q4: Sin identificador de correlación nuevo: mantener los logs de error actuales de `sendFailure` en consola.
- Q5: Aislar cada proveedor (`SystemMetricsProvider`, `TerminalContextProvider`) en su propio bloque dentro de `GET /api/agent`; un fallo devuelve su valor degradado y el resto del estado se compone igual con 200.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
