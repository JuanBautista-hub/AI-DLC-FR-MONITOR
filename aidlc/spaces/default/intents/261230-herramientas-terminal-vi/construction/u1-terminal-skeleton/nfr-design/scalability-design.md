# Diseño de escalabilidad — NFR Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/scalability-requirements.md` (NFR5.5, NFR5.6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/performance-requirements.md` y `reliability-requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/tech-stack-decisions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (F1, F4, F6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR2.3, BR2.5, BR5.7, BR5.8, BR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (Q1 = A, Q3 = A)

## Forma de escalado

U1 es una herramienta local de un solo usuario: **no hay escalado horizontal ni vertical** (sin réplicas, balanceo, colas, sharding ni auto-escalado). El diseño se apoya en el monolito local existente: un proceso Node/Express con la SPA Angular servida en `/app/`.

## Decisiones de diseño

| Decisión | Diseño elegido | Alternativas descartadas |
|---|---|---|
| Sesión única (NFR5.5) | `TerminalSession` mantiene una única sesión PTY en el cierre del servicio (`let term`, `sessionId` monotónico para invalidar callbacks tardíos). `start` con sesión activa detiene la previa y abre una nueva; `stop` es idempotente. Varias pestañas comparten la misma sesión del backend y la misma conexión SSE por space (`SharedEventStream`); no hay bloqueo de instancia ni segunda sesión. | Mapa de sesiones por pestaña/multi-sesión (fuera de alcance, `scope-document.md`); bloqueo de la segunda pestaña. |
| Reparto de conexiones SSE | `ViewerDataService`/`SharedEventStream` abre un único `EventSource` por space mientras haya consumidores y lo comparte entre componentes; al cambiar de space cambia la URL; se cierra al salir el último consumidor. | Una conexión por componente o por pestaña (duplica conexiones y eventos). |
| Crecimiento acotado (NFR5.6) | Topes fijos: buffer del PTY 400 KB (truncado por la cola), `files` ≤ 10 (`scanForFiles`), historial ≤ 20 comandos en `localStorage`, cuerpos ≤ 64/256/4 KB, `cols` 2–500 y `rows` 1–300. El servidor no escribe salida ni archivos de log propios; la SPA no persiste salida ni archivos. | Buffer ilimitado, historial sin tope, persistencia de la salida en disco. |
| Aislamiento de datos por proyecto | Preferencias bajo `aidlc-viewer:terminal:<space>:<projectKey>` (namespace por space y proyecto); el contexto y los Gates se leen del intent activo del space activo; no hay datos compartidos entre proyectos. | Una clave global sin namespace (mezcla proyectos/espacios). |
| Capacidad y umbrales | Sin umbrales de auto-escalado; capacidad = una sesión PTY y un operador en la máquina local. El límite práctico lo marcan el buffer de 400 KB y el tamaño del árbol del intent leído en cada ciclo. | Umbrales de carga o métricas de capacidad (no aplican a herramienta local). |
| Crecimiento futuro | Un cambio a multi-sesión, multiusuario o despliegue remoto implicaría revisar `scalability-requirements.md`, la arquitectura y el alcance (fuera de este intent). | — |

## Trazabilidad de requisitos

| Requisito | Solución de diseño |
|---|---|
| NFR5.5 | Sesión PTY única en el proceso, con `sessionId` monotónico y `start` que detiene la previa; varias pestañas comparten sesión y `SharedEventStream` sin bloqueo. |
| NFR5.6 | Topes fijos (buffer 400 KB, 10 archivos, 20 comandos de historial, 64/256/4 KB, cols/rows), sin persistencia de salida/archivos y preferencias namespaced por space/proyecto. |
