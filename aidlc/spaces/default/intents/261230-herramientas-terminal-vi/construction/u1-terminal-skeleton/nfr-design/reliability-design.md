# Diseño de fiabilidad — NFR Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/reliability-requirements.md` (NFR4.1–NFR4.4, NFR3.1–NFR3.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/performance-requirements.md`, `scalability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (F1–F7, máquinas de estado)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR2.3, BR2.4, BR2.7, BR2.8, BR3.4, BR3.5, BR4.2, BR5.4, BR6.1–BR6.5, BR7.1–BR7.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (Q1 = A, Q5 = A)

## Patrones de resiliencia

| Patrón | Aplicación en U1 | Configuración |
|---|---|---|
| Degradación con fallback | Cada dependencia degrada a un valor explícito en lugar de tumbar la ventana: PTY no disponible (`info.available=false`, `ptyError`, `501` en `start`), `os` falla (`available=false`/`cpuPct=null`), `aidlc-state.md` ilegible (`contextState=unreadable`, `gateState=unreadable`), `localStorage` falla (estado vacío). | Sin reintentos ni circuit breakers: la herramienta es local y de un proceso. |
| Aislamiento de proveedores (Q5 = A) | `GET /api/agent` ejecuta `SystemMetricsProvider.sample()` y `TerminalContextProvider.read()` en bloques aislados; la excepción de uno deja su valor degradado y el resto del estado se compone igual (200). | `try/catch` por proveedor con log solo de la causa en consola. |
| Reintento manual (sin bucles) | Ningún reintento automático: toda repetición es por acción del operador (`Reintentar`, `Elegir lanzador`). El aviso de espera a los 5 s ofrece `Reintentar` manual. | 0 reintentos automáticos; sin backoff. |
| Reconexión SSE (Q1 = A) | `EventSource` reconecta solo (retry 3000 ms del servidor, heartbeat 25 s); al reconectar (`reconnected: true`) se re-consulta `GET /api/agent` una vez deduplicada. | Sin temporizador de reconexión propio. |
| Preservación de sesión | La sesión PTY vive en el backend y sobrevive al desmontaje de la UI; solo `stop` o el fin del proceso la cierran. Un error nunca rompe ni cierra una sesión previa activa. | `sessionActive` se deriva de la sesión real; `error`/degradaciones no la sobrescriben. |
| Manejo de concurrencia de inicio | `start` con sesión activa detiene la previa y abre la nueva; `sessionId` invalida callbacks tardíos de una sesión anterior; `stop` ignora llamadas repetidas (`stopping`). | Sin paralelismo real (event loop de un proceso). |
| Health check | `GET /api/agent` es la única señal de salud (`info.available`, `info.running`, `info.ptyError`, `gateState`, `contextState`, `metrics.available`); no hay endpoint de health aparte. | — |

## Circuit breaker y backoff

Descartados explícitamente: no hay servicios remotos ni dependencias con fallos transitorios que justifiquen circuit breaker, bulkhead o reintentos con backoff; el contrato C2 prohíbe reintentos automáticos en bucle y la herramienta es local.

## Máquinas de estado y copy

- **Ventana (`sessionState`: `idle`/`loading`/`active`/`error`; `sessionActive` independiente)**: `idle → loading` por primera consulta o por `start` en curso; `loading → active` por sesión activa; `loading → error` por fallo de carga o de inicio sin sesión previa; `error → loading` por `Reintentar` o por `Elegir lanzador` + nuevo intento; `active → error` conservando `sessionActive`; `active/error → idle` por `stop` o fin de proceso. `partial` no es un valor de `sessionState` (las degradaciones usan banderas/valores derivados).
- **`TerminalXtermArea` (`idle`/`loading`/`active`/`error`)**: precedencia: si `sessionActive = true`, el área muestra `active` (xterm) y un error de API/PTY se presenta como alerta inline en `TerminalFeedback`; `idle` con el mensaje de dos líneas; `loading` con `Cargando estado de la terminal...`; `error` (sin sesión activa) con `Sesión no disponible` y `Reintentar`.
- **Copy exacto**: los textos de error, aviso, carga y confirmación se toman de `interaction-spec.md` (tabla de copy); errores inline con `role="alert"`, carga con `role="status"`, confirmaciones/avisos con `aria-live="polite"`.
- **Error de fin de sesión**: `onExit` añade `[proceso finalizado (código N)]`, vacía el pendiente, marca `running=false`, guarda `exitCode` y emite `agent/state`; la UI vuelve a vacío (no sesión falsa).

## Estrategia de respaldo y recuperación

- **Sin datos propios en disco**: el servidor no persiste la sesión ni la salida; el árbol `aidlc/` es la fuente de verdad y U1 solo lo lee para contexto/Gates.
- **Preferencias recreables**: último lanzador e historial en `localStorage` son opcionales; su pérdida o corrupción no bloquea el uso.
- **Reinicio del servidor**: la sesión PTY arranca de cero; la ventana refleja el estado real (`idle`) y el operador inicia de nuevo.
- **Recuperación tras fallo**: reintento manual por tipo de error (allowlist → `Elegir lanzador`; connection/session-start → `Reintentar` con el último lanzador válido); un fallo de refresco se recupera con la siguiente acción o evento SSE.

## Diseño de accesibilidad (NFR3)

| Tema | Diseño | Requisito |
|---|---|---|
| Teclado y foco | Foco inicial en `[> Iniciar]`; orden de tabulación lógico; menú Iniciar con flechas, `Enter`/`Espacio` y `Escape` (foco a `[> Iniciar]`); controles deshabilitados con `aria-disabled="true"` sin `disabled` nativo (enfocables y con explicación); foco visible en todo control. | NFR3.1 |
| Contraste y estados | Tokens de Tailwind con contraste AA (4.5:1 texto, 3:1 componentes); estados con icono + texto + borde/marca además del color (último lanzador con check + `(Último)`; errores con icono + texto). | NFR3.2 |
| Roles y etiquetas ARIA | `role="dialog"` `aria-modal="false"` `aria-labelledby` al `h2`; landmarks `header`/`main` (`aria-label="Salida de la terminal"`); `role="menu"`/`menuitem` con `aria-haspopup`/`aria-expanded`; `aria-label` en controles de icono; `role="alert"` y `role="status"`. | NFR3.3 |
| Regiones vivas | Errores `role="alert"`; carga `role="status"`; confirmaciones y avisos `aria-live="polite"`; texto de aviso separado de los botones; diálogo modal con `Escape` cuando exista (extensión U3). | NFR3.4 |

## Checklist de modos de fallo

| Componente | Si no está disponible | Radio de impacto |
|---|---|---|
| `node-pty` | `available=false` + `ptyError`; `start` → `501`; UI con mensaje de PTY no disponible y `Reintentar`. | Solo la terminal; el servidor y el resto del visor siguen. |
| `os` | Muestra `available=false` o parcial; UI con `CPU n/d`/`CPU/RAM: No disponible`. | Solo el chip de estado (U2); la sesión continúa. |
| `aidlc-state.md` / intent | `contextState`/`gateState` `unreadable`; UI con `Contexto no disponible`/`Gate: error`. | Solo contexto/chips (U2); la terminal sigue operativa. |
| `localStorage` | Estado vacío; menú operativo; historial `Sin comandos recientes`. | Solo preferencias/historial. |
| SSE `/api/events` | La UI conserva el último estado; `EventSource` reconecta y re-consulta. | Refresco en vivo; la sesión y las acciones HTTP siguen. |
| Servidor local caído | Peticiones fallan; UI con error de conexión y `Reintentar`. | Todo el visor (herramienta local). |

## Trazabilidad de requisitos

| Requisito | Solución de diseño |
|---|---|
| NFR4.1 | Máquinas de estado de ventana/xterm con `sessionState` de 4 valores, `sessionActive` independiente y copy exacto por estado. |
| NFR4.2 | Tabla de degradación por dependencia (PTY, `os`, `aidlc-state.md`, `localStorage`) con valores explícitos y UI que no se rompe. |
| NFR4.3 | Reintento manual por tipo de error (base C4), sin bucles automáticos; sesión previa intacta; `sessionActive` según sesión real; aviso de 5 s con reintento manual. |
| NFR4.4 | Sesión y buffer en backend; refresco deduplicado tras SSE; sin persistencia de salida; `onExit` deja estado vacío con `exitCode`. |
| NFR3.1 | Plan de teclado y foco (foco inicial, menú Iniciar, `aria-disabled` enfocable, foco visible). |
| NFR3.2 | Contraste AA y estados no solo por color (icono + texto + borde). |
| NFR3.3 | Roles, landmarks y etiquetas ARIA del contrato de interacción. |
| NFR3.4 | Regiones vivas (`role="alert"`, `role="status"`, `aria-live="polite"`) y diálogo modal con `Escape` en la extensión. |
