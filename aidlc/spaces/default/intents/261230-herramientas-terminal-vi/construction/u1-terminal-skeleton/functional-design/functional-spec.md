# Especificación funcional — Functional Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U1 `u1-terminal-skeleton`, `service`, L; alcance y límites de la unidad)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1, US1.2, US2.1, US6.1, US6.2; AC3.1.1, AC3.1.3, AC3.2.1, AC3.2.5 en la parte de U1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR3, FR6, NFR1–NFR4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2, C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md` y `mockups.md` (copy exacto y estados)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-design-questions.md` (Q1–Q5 = A)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/entities.md` (modelo de entidades) y `rules.md` (reglas BRx.y)

## Propósito y alcance de esta unidad

Esta especificación describe el comportamiento de la primera Unit del plan, `u1-terminal-skeleton` (kind `service`, complejidad L): el walking skeleton de la terminal del agente y la base del contrato de estado que consumen las Units posteriores. Es agnóstica de tecnología en su lógica; los nombres de componentes y archivos se citan solo para ubicar la frontera.

**Historias que implementa U1:** US1.1 (allowlist backend en `/api/agent/start`), US1.2 (feedback del lanzador rechazado), US2.1 (walking skeleton: launcher permitido → sesión → terminal), US6.1 (último lanzador en `localStorage`) y US6.2 (historial reciente de comandos con degradación). Además U1 aporta la parte backend de US3.1 (CPU/RAM en `GET /api/agent` con el módulo `os`) y US3.2 (contexto AI-DLC y Gates pendientes en el estado); la superficie visual de esas dos historias corresponde a U2 (`u2-header-context`).

**Límites:** U1 no construye la barra de comandos rápidos, el aviso de espera, los chips de Gate ni `[Revisar artefacto]` (U2), ni la búsqueda/menús de ventana/PiP/confirmación (U3), ni la base E2E (U4). U1 deja el estado, el contrato de eventos y la base visual que esas Units extienden.

**Términos usados en este documento:**

- **Sesión PTY**: la única sesión de shell/agente abierta en el backend (`node-pty`), con su proceso, buffer de salida y estado (`running`).
- **Gate pendiente**: una etapa en estado `[?]` de `## Stage Progress` del `aidlc-state.md` del intent activo; es la etapa que espera la respuesta del operador.
- **Artefacto del Gate**: el archivo `.md` más reciente de la carpeta de la etapa del Gate seleccionado, cuando existe dentro del proyecto.
- **Estado extendido (`AgentState`)**: la respuesta de `GET /api/agent` que reúne sesión, buffer, archivos, métricas CPU/RAM, contexto AI-DLC, Gates y `gateState` en un solo ciclo.
- **Allowlist**: el conjunto exacto de lanzadores permitidos para iniciar sesión: `''` (solo shell), `opencode`, `claude` y `kiro-cli`.

## Flujos de uso

### F1 — Iniciar sesión con un lanzador permitido (US1.1, US2.1, US6.1)

1. El operador abre `/app/terminal`; la ventana base (`TerminalWindow`) se muestra con `sessionState = idle`, `sessionActive = false`, foco inicial en `[> Iniciar]` y el área xterm con el mensaje de dos líneas de estado vacío (BR7.1, BR7.3, BR7.5).
2. La ventana consulta `GET /api/agent`. Mientras responde, `sessionState = loading` y se muestra `Conectando...` / `Cargando estado de la terminal...` con `role="status"`; los controles dependientes de estado real permanecen deshabilitados (BR6.4).
3. Llega la respuesta `AgentState`: la ventana aplica `info` (sesión), `buffer`, `files`, `metrics`, `context`, `gates` y `gateState`; `sessionState = idle` si no hay sesión activa (`info.running = false`), `sessionActive = false` (BR7.2).
4. El operador pulsa `[> Iniciar]`. Se abre `LauncherMenu` (`role="menu"`, `aria-haspopup`, `aria-expanded`) con los cuatro lanzadores permitidos, el último lanzador marcado con check e `(Último)` y el historial debajo, más reciente primero (BR5.1, BR5.5, BR5.6).
5. El operador elige un lanzador permitido (por ejemplo `opencode`). El menú se cierra y la ventana entra en estado ocupado (`sessionState = loading`) mientras `TerminalApiClient` envía `POST /api/agent/start` con `{ command: "opencode" }` (BR5.3, BR6.4).
6. El backend autoriza la escritura (BR1.6), valida el `command` contra la allowlist (BR1.1), revalida en `TerminalSession` (BR1.2), detiene la sesión previa si existía (BR2.3), abre el PTY con `cwd = projectRoot`, `cols` acotado 2–500 y `rows` acotado 1–300, inyecta el comando permitido y responde `200 { ok: true, info }` (BR1.4, BR2.1).
7. La salida del PTY se acumula en el buffer acotado a 400 KB y se publica agrupada (throttle 25 ms) como evento SSE `agent/data`; la ventana la escribe en xterm. Los archivos mencionados se detectan del último tramo de salida y se publican como `agent/files` (BR2.5, BR6.5).
8. Con la respuesta 200, la ventana aplica la sesión (`sessionState = active`, `sessionActive = true`), muestra la sesión en `TerminalXtermArea` (xterm activo) y guarda el último lanzador en `TerminalPreferencesStore` bajo `aidlc-viewer:terminal:<space>:<projectKey>` (BR5.3, BR5.8, BR7.3).
9. Eventos SSE `agent` o `change` posteriores provocan re-consultas deduplicadas de `GET /api/agent`, que vuelven a componer el estado extendido en el mismo ciclo (BR2.2, BR6.5).

### F2 — Lanzador rechazado (US1.1, US1.2)

1. Llega a `POST /api/agent/start` un `command` que no es exactamente `''`, `opencode`, `claude` ni `kiro-cli` (por ejemplo `"OpenCode"`, `"claude; algo"`, `" opencode "`, `"   "` o un valor no cadena).
2. `TerminalLauncherPolicy` rechaza el valor; `TerminalHttpApi` responde `400 Bad Request` con `application/problem+json` y los campos `type`, `title`, `status`, `detail` e `instance` en español; la sesión PTY no se abre ni se modifica (BR1.1, BR1.2).
3. `TerminalApiClient` clasifica el error como `allowlist` y `TerminalFeedback` muestra la franja inline `role="alert"` con el texto exacto `No se puede iniciar la sesión: el lanzador seleccionado no está permitido.` y el botón `Elegir lanzador` (BR6.1, BR6.3); si no había sesión previa, la ventana pasa a `sessionState = error` con `sessionActive = false` (BR7.2).
4. Al pulsar `Elegir lanzador` no se reenvía la petición rechazada: se abre `LauncherMenu` y se enfoca el primer lanzador permitido; elegir otro lanzador permitido inicia un nuevo `POST /api/agent/start` y la ventana sale de `error` pasando a `loading` (BR5.4, BR6.2).
5. Si existía una sesión activa previa, permanece intacta (`sessionActive = true`), la ventana sigue operativa y la alerta no la modifica (BR5.4, BR6.3).

### F3 — Fallos de conexión o de PTY y reintento (US1.2, US2.1)

1. Si la petición de inicio no puede conectar con el servidor local, `TerminalApiClient` lo clasifica como `connection` y muestra `No se pudo conectar con el servidor local. Revisa que el visor siga funcionando y vuelve a intentarlo.` con botón `Reintentar`; sin sesión previa, `sessionState = error`, `sessionActive = false` (BR6.1, BR6.3, BR7.2).
2. Si `node-pty` no está disponible, el backend responde `501 RFC 9457`; `info.available = false` y `ptyError` describe la causa; `TerminalApiClient` lo clasifica como `session-start` y la ventana muestra `La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.` con `Reintentar` (BR2.4, BR6.1, BR6.3).
3. Para la rama base de U1, `Reintentar` reintenta el inicio (`connection` o `session-start`) con el último lanzador permitido válido y enfoca `[> Iniciar]` o xterm si la sesión abre (BR6.2). Las ramas `state-load` y `metrics-load` (su `Reintentar` repite `GET /api/agent`) pertenecen a la extensión de U2 sobre el mismo output `retry` de `TerminalFeedback` (C4), que U1 expone sin duplicar.
4. Si la carga inicial, un inicio en curso o un refresco supera 5 s, se muestra `La conexión está tardando más de lo esperado.` con la acción manual `Reintentar`; no hay reintentos automáticos en bucle (BR6.4, BR6.5).
5. Ningún error muestra una sesión falsa ni cierra una sesión existente; los mensajes nunca incluyen JSON crudo, stack traces, tokens ni secretos (BR1.7, BR5.4, BR6.3). Un error desconocido muestra `Ocurrió un error inesperado. Inténtalo de nuevo.` (tipo `unknown`, BR6.1).

### F4 — Carga y refresco del estado extendido (US3.1, US3.2 — parte U1)

1. `GET /api/agent` exige `sameOrigin` (BR1.6) y compone `AgentState` en un solo ciclo (BR2.2): `info` de la sesión, `buffer` y `files` del snapshot de salida, `metrics` de `SystemMetricsProvider`, `context` y `gates` de `TerminalContextProvider`, y `gateState`. `GET /api/agent/files` exige `sameOrigin` y devuelve `{ files }` con la misma lista que `AgentState.files` (`[]` sin sesión; `403` si el origen no es permitido) (BR2.9).
2. `SystemMetricsProvider` calcula `ramPct = (1 - freemem/totalmem) × 100` redondeado (0–100) y `cpuPct` como el delta no inactivo de `os.cpus()` respecto de la muestra anterior; en la primera llamada fija la línea base y devuelve `cpuPct = null` (BR4.1, BR4.3).
3. Si una métrica falta, la muestra mantiene `available = true` con ese campo `null` (parcial `n/d`); si la lectura falla del todo, `available = false` con ambos campos `null`, sin lanzar error ni impedir la sesión (BR4.2).
4. `TerminalContextProvider` resuelve el space activo y el cursor `active-intent`, lee el `aidlc-state.md` del intent activo y deriva `AidlcContext` (intent, fase, etapa, estado, `contextState`) (BR3.1, BR3.5).
5. Los Gates pendientes son las etapas en `[?]` de `## Stage Progress`, en orden de aparición; `[R]` y los demás estados no cuentan (BR3.2). Cada `GatePending` lleva `id = slug de la etapa` y `stage = slug de la etapa` (el mismo valor; `id` es la clave y `stage` la etiqueta visible `Gate: {stage}`). Para cada Gate se busca el `.md` más reciente de la carpeta de la etapa confinado al proyecto: `<record>/<phase>/<stage>/` en fases no-Construction, y `<record>/construction/<unit>/<stage>/` de todas las unidades en Construction (gana el `.md` más reciente entre todas); si no existe carpeta o no hay `.md`, `artifactPath = null` y `artifactExists = false` (BR3.3, BR3.6).
6. `gateState` resulta `ok` si el estado es legible con intent activo y `## Stage Progress` interpretable (aunque haya 0 Gates), `manual` si es legible pero falta intent activo o la sección no se puede interpretar, y `unreadable` si falla la lectura (BR3.4).
7. Las métricas y el contexto nunca viajan por SSE: los eventos `agent/data|state|files|edited` y `change` solo son señales de refresco; `TerminalApiClient` re-consulta `GET /api/agent` de forma deduplicada y, si el refresco falla, muestra alerta de carga con `Reintentar` manual (BR2.2, BR4.3, BR6.5).

### F5 — Menú Iniciar, último lanzador e historial (US2.1, US6.1, US6.2)

1. Con el menú abierto, `LauncherMenu` muestra solo lanzadores permitidos: `opencode`, `claude`, `kiro-cli` y `Otro (solo terminal)` (este último con `command = ''`); el último lanzador guardado se marca con icono de check y `(Último)` (BR5.1).
2. Con sesión activa, `[> Iniciar]` sigue habilitado para consultar el historial, pero los lanzadores quedan con `aria-disabled="true"` sin `disabled` nativo, tooltip `Hay una sesión activa. Detenla para iniciar otro lanzador.` y no inician sesión (BR5.2).
3. El historial muestra hasta 20 comandos, más reciente primero; durante la carga muestra `Cargando historial de comandos...` (`role="status"`) y si está vacío o corrupto `Sin comandos recientes` (BR5.6).
4. Activar una entrada del historial inserta el comando en la línea de entrada de xterm sin enviarlo, cierra el menú y enfoca xterm; el operador decide si lo edita y pulsa Enter (BR5.6).
5. Solo se registran los comandos efectivamente enviados en la sesión (líneas no vacías enviadas con Enter vía `commandSubmitted`); se guardan al inicio del historial, con tope de 20 que descarta el más antiguo; nunca se guarda salida de terminal, archivos ni secretos (BR5.7).
6. Ante `localStorage` no disponible, JSON corrupto o cuota agotada, el store devuelve estado vacío sin bloquear el inicio ni borrar un último lanzador válido; el menú sigue operativo (BR5.8).
7. Teclado: flechas navegan entre lanzadores e historial, Enter/Espacio activan un ítem habilitado, Escape cierra y devuelve foco a `[> Iniciar]` (BR5.5).

### F6 — Fin de sesión y detención (base de U1)

1. `POST /api/agent/stop` detiene la sesión PTY y responde `200 { ok: true, info }` con `running = false`; sin sesión responde `200` con `info` (`running = false`); si el cierre falla responde `500 RFC 9457` con `No se pudo cerrar la sesión de terminal.` (BR2.7).
2. `POST /api/agent/input` sin sesión activa responde `409 RFC 9457`; con sesión escribe `data` en el PTY y responde `200 { ok: true }` (BR2.6).
3. Si el proceso del PTY termina por sí mismo, se añade la línea `[proceso finalizado (código N)]`, se vacía el buffer pendiente, `running` pasa a `false`, se guarda `exitCode` y se publica `agent/state`; la ventana deja de mostrar sesión activa (BR2.8).
4. La UI no detiene el PTY al desmontarse la vista; solo una acción explícita de detención lo hace (BR2.3).

### F7 — Degradaciones parciales

- **`aidlc-state.md` legible sin intent activo o sin `## Stage Progress` interpretable:** `contextState = no-intent` (`Sin intent activo`) o `gateState = manual` (`Gate no detectado`); la ventana sigue operativa (BR3.4, BR3.5).
- **`aidlc-state.md` ilegible:** `contextState = unreadable` (`Contexto no disponible`) y `gateState = unreadable` (`Gate: error`); la ventana sigue operativa (BR3.4, BR3.5).
- **Métricas parciales o no disponibles:** `CPU n/d` o `CPU/RAM: No disponible` en la UI de U2 a partir de la muestra; la sesión y la ventana siguen operativas (BR4.2).
- **Gate sin artefacto:** `artifactExists = false`, `artifactPath = null`; `[Revisar artefacto]` queda deshabilitado con su tooltip en U2 (BR3.3).

## Máquinas de estado

### Sesión PTY (`TerminalSessionInfo`)

```mermaid
stateDiagram-v2
    [*] --> Inactiva
    Inactiva --> Iniciando: POST /api/agent/start (allowlist OK)
    Iniciando --> Activa: PTY abierto (running=true)
    Iniciando --> Inactiva: allowlist rechazada (400) / PTY no disponible (501)
    Activa --> Activa: input / resize
    Activa --> Terminada: onExit (running=false, exitCode)
    Activa --> Inactiva: POST /api/agent/stop (200)
    Terminada --> Iniciando: POST /api/agent/start
    Inactiva --> Inactiva: POST /api/agent/stop (200, running=false)
    Activa --> Activa: POST /api/agent/start (detiene previa y abre nueva)
```

<!-- Respaldo textual: la sesión pasa de inactiva a activa cuando un lanzador permitido abre el PTY; una allowlist rechazada o un PTY no disponible la dejan inactiva; la salida del proceso la lleva a terminada con running=false y exitCode; un stop explícito la devuelve a inactiva; iniciar con una sesión activa detiene la previa y abre una nueva. -->

### Estado de la ventana (`TerminalWindow.sessionState` / `sessionActive`)

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> loading: primera consulta GET /api/agent
    idle --> loading: POST /api/agent/start en curso (estado ocupado)
    loading --> idle: respuesta sin sesión activa
    loading --> active: respuesta con sesión activa o start 200
    loading --> error: fallo de carga o de inicio sin sesión previa (400 allowlist, 501 PTY, connection, session-start)
    active --> loading: inicio de nueva sesión o re-consulta en curso (sesión previa intacta)
    active --> error: fallo de API/PTY (sessionActive se conserva según la sesión real)
    error --> loading: Reintentar (repetición de la carga o del inicio)
    error --> loading: Elegir lanzador y elegir un lanzador permitido
    error --> idle: alerta cerrada sin sesión activa
    active --> idle: stop 200 o fin de proceso
    error --> idle: stop 200 o fin de proceso
```

<!-- Respaldo textual: sessionState distingue idle, loading, active y error; 'partial' no es un valor de sessionState (las degradaciones parciales —gateState manual/unreadable, métricas null, localStorage degradado— se representan con banderas/valores derivados). Desde idle, la primera consulta o un POST /api/agent/start en curso llevan a loading (estado ocupado); un fallo de carga o de inicio sin sesión previa lleva a error; Reintentar o elegir otro lanzador tras allowlist devuelven a loading; con una sesión previa activa un error conserva sessionActive=true; stop o fin de proceso devuelven a idle. -->

### Área de terminal (`TerminalXtermArea.state`)

| Estado | Condición | Comportamiento |
|---|---|---|
| `idle` | `sessionActive = false` y carga completada sin sesión | Mensaje de dos líneas de estado vacío |
| `loading` | `sessionState = loading` | `Cargando estado de la terminal...` (`role="status"`) |
| `active` | `sessionActive = true` | xterm con buffer y salida SSE |
| `error` | fallo de PTY/API | `Sesión no disponible` + botón `Reintentar` que emite `retry` |

### Contexto y Gates (`contextState` / `gateState`)

| Lectura de `aidlc-state.md` | Intent activo | `## Stage Progress` interpretable | `contextState` | `gateState` | Texto visible (U2) |
|---|---|---|---|---|---|
| Falla | — | — | `unreadable` | `unreadable` | `Contexto no disponible` / `Gate: error` |
| OK | No | — | `no-intent` | `manual` | `Sin intent activo` / `Gate no detectado` |
| OK | Sí | No | `ok` | `manual` | Contexto / `Gate no detectado` |
| OK | Sí | Sí, sin `[?]` | `ok` | `ok` | Contexto / `Gate: sin gates` |
| OK | Sí | Sí, con `[?]` | `ok` | `ok` | Contexto / un chip `Gate: {stage}` por Gate |

## Vista derivada — diagrama entidad-relación

```mermaid
erDiagram
    AGENT_STATE ||--|| TERMINAL_SESSION_INFO : contiene
    AGENT_STATE ||--o| SYSTEM_METRIC_SAMPLE : incluye
    AGENT_STATE ||--|| AIDLC_CONTEXT : incluye
    AGENT_STATE ||--o{ GATE_PENDING : incluye
    AIDLC_CONTEXT ||--o{ GATE_PENDING : posee
    TERMINAL_SESSION_INFO ||--|| TERMINAL_OUTPUT_SNAPSHOT : posee
    TERMINAL_OUTPUT_SNAPSHOT ||--o{ TERMINAL_FILE : referencia
    ALLOWED_LAUNCHER ||--o| LAUNCHER_PREFERENCE : referenciado_por
    LAUNCHER_PREFERENCE ||--o{ COMMAND_HISTORY_ENTRY : agrupa
    TERMINAL_UI_STATE }o--o| TERMINAL_SESSION_INFO : refleja
    TERMINAL_UI_STATE }o--o| GATE_PENDING : selecciona
    TERMINAL_UI_STATE }o--o| PROBLEM : alerta
```

<!-- Respaldo textual (derivado de entities.md, donde el YAML es la fuente de verdad): AgentState compone TerminalSessionInfo, SystemMetricSample (0..1), AidlcContext y GatePending (0..*); cada GatePending pertenece al AidlcContext; TerminalSessionInfo posee un TerminalOutputSnapshot con TerminalFile; LauncherPreference referencia un AllowedLauncher y agrupa CommandHistoryEntry (0..20); TerminalUiState refleja la sesión, selecciona un Gate y referencia un Problem como alerta. -->

## Vista derivada — resumen de reglas

El detalle y el YAML fuente de verdad están en `rules.md`; este resumen es solo lectura rápida.

| Grupo | Reglas | Tema |
|---|---|---|
| BR1 | BR1.1–BR1.7 | Allowlist exacta, rechazo 400 RFC 9457, shell solo, pruebas de servidor, origen/token y no exposición de secretos |
| BR2 | BR2.1–BR2.9 | Validación de peticiones, composición de `AgentState`, sesión PTY única, PTY no disponible, buffer/SSE/archivos, input, stop, fin de proceso y `GET /api/agent/files` |
| BR3 | BR3.1–BR3.6 | Contexto del intent activo, Gates `[?]`, artefacto `.md` más reciente, `gateState`, `contextState` y confinamiento |
| BR4 | BR4.1–BR4.3 | Cálculo de CPU/RAM, muestra parcial/no disponible y métricas en el mismo ciclo de estado |
| BR5 | BR5.1–BR5.8 | Menú Iniciar, lanzadores deshabilitados con sesión activa, flujo de inicio, errores de inicio, teclado/ARIA, historial, registro de comandos y `TerminalPreferencesStore` |
| BR6 | BR6.1–BR6.5 | Normalización de errores, acción/foco por tipo, alertas inline, carga y aviso de 5 s, SSE y refresco deduplicado |
| BR7 | BR7.1–BR7.5 | Estructura y foco de la ventana base, `sessionActive`, estados de `TerminalXtermArea`, controles deshabilitados sin sesión y cabecera base |

## Supuestos y puntos abiertos

- [assumption] `projectKey` del namespace `aidlc-viewer:terminal:<space>:<projectKey>` queda fijado así (BR5.8): `<space>` es el campo `space` de `/api/overview` (`default` si falta) y `<projectKey>` es el campo `project` (raíz del proyecto) saneado a `[A-Za-z0-9._-]` sustituyendo el resto por guiones (colapsados y sin guiones en los extremos), con `default` si queda vacío o falta.
- [assumption] El orden de los Gates pendientes es el orden de aparición en `## Stage Progress`; cuando la interfaz muestre varios chips, U2 elige el primero por defecto.
- [assumption] Un archivo `.md` con el mismo mtime se desempata de forma determinista por ruta para que `artifactPath` sea estable entre peticiones.
- [assumption] En Construction la carpeta de la etapa se busca en `<record>/construction/<unit>/<stage>/` de todas las unidades y el `.md` más reciente entre todas las encontradas es el artefacto del Gate; si no hay ninguno, el Gate queda sin artefacto asociado.
- [assumption] El contenido exacto de los textos visibles se toma de `interaction-spec.md`; cualquier ajuste de copy en etapas posteriores debe respetar los tokens literales (`Approve`, `Request Changes`, `Looks correct`, `Continue`, `opencode`, `claude`, `kiro-cli`).
- **Trazabilidad:** `traceability.json` declara todos los IDs que el sensor de trazabilidad deriva para U1 (incluidos los de historias compartidas o con superficie visual en otras Units); los criterios que corresponden a la superficie visual de `u2-header-context` (US3.1/US3.2/US3.3/US4.1/US4.2) y de `u3-window-tools` (US7.1) se registran como `N/A` con esa unidad como destino, coherente con `unit-of-work-story-map.md` y las notas de preocupaciones transversales; no son huecos de U1.
- **Pregunta abierta (U2):** los criterios de US3.1/US3.2/US3.3/US4.1/US4.2 que corresponden a la superficie visual quedan cubiertos por el Functional Design de `u2-header-context`; US7.1 por el de `u3-window-tools`.
