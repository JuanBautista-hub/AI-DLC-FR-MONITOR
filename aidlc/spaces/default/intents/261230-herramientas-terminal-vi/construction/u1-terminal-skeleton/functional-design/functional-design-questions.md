# Functional Design — Preguntas (u1-terminal-skeleton)

Alcance de esta pasada: U1 `u1-terminal-skeleton` (allowlist de lanzadores, sesión PTY única y contrato `GET /api/agent` extendido, contexto AI-DLC/Gates, métricas CPU/RAM, base de UI `TerminalWindow`, `LauncherMenu`, `TerminalXtermArea`, `TerminalFeedback`, `TerminalPreferencesStore`, `TerminalApiClient`, `AgentTerminalHeader` base).

## Q1. [Backend] ¿Cómo tratamos los espacios alrededor de `command` en `POST /api/agent/start`?

El criterio de aceptación AC1.1.4 exige rechazar mayúsculas distintas o caracteres adicionales (por ejemplo `OpenCode` o `claude; algo`), pero no dice qué hacer con espacios exteriores (`" opencode "` o `"   "`). Hoy `agent.ts` recorta el comando antes de usarlo.

- A. Coincidencia exacta sin recortar: solo `""` (cadena vacía), `opencode`, `claude` y `kiro-cli`; `" opencode "` o `"   "` se rechazan con `400` RFC 9457. (Recomendada)
- B. Recortar espacios antes de validar: `" opencode "` se acepta como `opencode` y `"   "` se trata como comando vacío (solo shell).
- C. Recortar solo espacios exteriores, pero rechazar cadenas que solo contengan espacios.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Coincidencia exacta sin recortar: solo `""`, `opencode`, `claude` y `kiro-cli`; `" opencode "` o `"   "` se rechazan con 400 RFC 9457).

## Q2. [Backend] ¿Qué mostramos de CPU en el primer ciclo de estado, antes de tener dos muestras?

`os.cpus()` da tiempos acumulados; un porcentaje de CPU fiable necesita comparar dos lecturas (la primera solo sirve de línea base). En Windows `os.loadavg()` no es útil. La RAM sí se puede calcular en la primera lectura.

- A. `cpuPct: null` en el primer ciclo (la UI muestra `CPU n/d` y la RAM sí se muestra) hasta el siguiente ciclo de estado, sin bloquear la petición. (Recomendada)
- B. Tomar una muestra corta bloqueante (~100 ms) en la primera petición para devolver un porcentaje de CPU ya en el primer ciclo.
- C. Devolver `CPU/RAM: No disponible` en el primer ciclo hasta tener dos muestras.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (`cpuPct: null` en el primer ciclo, sin bloquear la petición, hasta el siguiente ciclo de estado; la RAM sí se muestra).

## Q3. [Producto] ¿Qué marcas de `aidlc-state.md` cuentan como Gate pendiente?

Las historias hablan de "Gates pendientes" detectados en `aidlc-state.md` (por ejemplo `[?]`/`[R]` en `## Stage Progress`), pero no fijan qué estados cuentan como Gate que espera respuesta del operador.

- A. Solo las etapas en `[?]` (esperando aprobación) de `## Stage Progress` del intent activo; `[R]` (en revisión) no cuenta como Gate pendiente. (Recomendada)
- B. `[?]` y `[R]` cuentan como Gates pendientes (uno por etapa).
- C. Cualquier etapa no completada (`[ ]`, `[-]`, `[?]`, `[R]`) cuenta como Gate pendiente.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Solo las etapas en `[?]` de `## Stage Progress` del intent activo; `[R]` no cuenta como Gate pendiente).

## Q4. [Producto] ¿Qué artefacto abre `[Revisar artefacto]` para un Gate pendiente?

`TerminalContextProvider` debe devolver el `artifactPath` confinado al proyecto por cada Gate (contrato C1). Las historias no dicen qué archivo es "el artefacto del Gate".

- A. El `.md` más reciente de la carpeta de la etapa del intent activo (por ejemplo `inception/delivery-planning/bolt-plan.md`); si la carpeta no existe o no tiene `.md`, el Gate queda sin artefacto asociado y el botón deshabilitado con su tooltip. (Recomendada)
- B. El entregable principal que declare la definición de la etapa (primer `produces` de la etapa); si no se puede determinar, el `.md` más reciente de la carpeta.
- C. El artefacto de revisión del revisor de la etapa (si la etapa tiene revisor y existe su review); si no, el `.md` más reciente de la carpeta.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (El `.md` más reciente de la carpeta de la etapa del intent activo; si no existe o no tiene `.md`, el Gate queda sin artefacto asociado y el botón deshabilitado).

## Q5. [Producto] ¿Cuándo mostramos `Gate no detectado` (modo manual) en lugar de `Gate: sin gates`?

El contrato y la especificación de interacción distinguen `Gate: sin gates` (0 Gates), `Gate no detectado` (modo manual) y `Gate: error` (`aidlc-state.md` ilegible). Falta fijar el caso en que `aidlc-state.md` es legible pero no hay un Gate claro.

- A. Solo cuando `aidlc-state.md` es legible pero no hay intent activo o no se puede interpretar su `## Stage Progress`; con intent activo legible y sin `[?]`, se muestra `Gate: sin gates`. Un fallo de lectura de `aidlc-state.md` da `Gate: error`. (Recomendada)
- B. Siempre que no haya Gates pendientes se muestra `Gate no detectado` en vez de `Gate: sin gates`.
- C. Únicamente cuando no hay intent activo; si hay intent y 0 Gates, `Gate: sin gates`.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Solo cuando `aidlc-state.md` es legible pero no hay intent activo o no se puede interpretar su `## Stage Progress`; con intent activo legible y sin `[?]` se muestra `Gate: sin gates`; un fallo de lectura da `Gate: error`).

## Consolidated Summary Confirmation

- Q1: Allowlist de `command` por coincidencia exacta sin recortar: solo `""`, `opencode`, `claude` y `kiro-cli`; `" opencode "` o `"   "` se rechazan con 400 RFC 9457.
- Q2: En el primer ciclo de estado, `cpuPct: null` (la UI muestra `CPU n/d`, la RAM sí se muestra) hasta el siguiente ciclo, sin bloquear la petición.
- Q3: Un Gate pendiente es una etapa en `[?]` de `## Stage Progress` del intent activo; `[R]` no cuenta.
- Q4: El artefacto del Gate es el `.md` más reciente de la carpeta de la etapa del intent activo; si no existe o no tiene `.md`, el Gate queda sin artefacto y el botón deshabilitado.
- Q5: `Gate no detectado` solo cuando `aidlc-state.md` es legible pero no hay intent activo o no se puede interpretar `## Stage Progress`; con intent activo legible y sin `[?]` se muestra `Gate: sin gates`; un fallo de lectura da `Gate: error`.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
