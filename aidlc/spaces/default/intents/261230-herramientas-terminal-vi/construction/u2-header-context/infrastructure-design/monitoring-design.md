# Diseño de monitorización — Infrastructure Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/performance-design.md` (NFR5.1–NFR5.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/security-design.md` (NFR2.1–NFR2.7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/logical-components.md` (fronteras y degradaciones)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (componentes de UI y proveedores de estado)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (estados y copy exacto)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2, C4, C6)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (pila existente; sin herramientas de observabilidad externas)

## Enfoque de observabilidad

La observabilidad acordada para el proyecto es **mínima local**: sin APM, Sentry, CloudWatch, Prometheus, trazas ni dashboards externos; sin telemetría de cliente (`Q3 = A` de NFR Requirements de U2; observabilidad mínima de U1). En U2 la "monitorización" es la propia UI de estado y sus mensajes accesibles dentro de la ventana (`SystemStatusChip`, `GateChipGroup`, contexto AI-DLC, `WaitingNoticeBar`, `TerminalFeedback` y las alertas inline). U2 no escribe logs de cliente ni envía eventos; los errores de servidor siguen registrándose en la consola local con el patrón existente de U1 (`sendFailure`, sin secretos), sin cambios en U2. No hay dashboards externos: el panel operativo es la ventana de terminal del agente.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Estado de la ventana enriquecida (`loading` / sin sesión / `ok` / `manual` / `unreadable`) | `TerminalWindow` a partir de `AgentState` de `GET /api/agent` (U1) | Cambio visible con copy exacto; sin umbral numérico duro (Q1 = A de NFR Requirements y Q1 = A de NFR Design) | El operador distingue carga, sesión activa, degradación y error sin abrir otras pantallas |
| CPU/RAM del header | `AgentState.metrics` (`SystemMetricsProvider` de U1) renderizado en `SystemStatusChip` | OK `CPU {n}%  RAM {n}%` (o `CPU {cpu}%` en compacto); parcial `n/d` solo en la métrica faltante; total `CPU/RAM: No disponible` | Detecta degradación de métricas sin romper la ventana ni la sesión |
| Contexto AI-DLC (`intent`, `fase`, `etapa`) | `AgentState.context` (`TerminalContextProvider` de U1) renderizado en el header | `Contexto AI-DLC: intent {intent}` + `Fase: {phase}  Etapa: {stage}`; `Sin intent activo` / `Contexto no disponible` / `Contexto AI-DLC: cargando...` | Ubica el trabajo del intent activo y señala lecturas ausentes o fallidas |
| Gates pendientes y selección | `AgentState.gates`/`gateState` renderizado en `GateChipGroup` y `WaitingNoticeBar` | `Gate: sin gates`; un chip `Gate: {stage}` por Gate; `Gate no detectado` (manual); `Gate: error` (unreadable); aviso `El agente espera tu respuesta: …` / `Modo manual: …` / `No se pudo leer el estado de Gates (aidlc-state.md).` | El operador ve cuándo el agente espera respuesta y qué Gate atender |
| Estado de carga de estado / reintento | `TerminalWindow.stateError`, `TerminalFeedback` (`state-load`) y aviso de 5 s de U1 | `state-load` → alerta `No se pudo cargar el estado de la terminal.` + `Reintentar`; 5 s → `La conexión está tardando más de lo esperado.` + `Reintentar`; 0 reintentos automáticos | Esperas visibles y reintento manual, sin bucles ni bloqueo de la sesión |
| Resultado del envío de respuestas rápidas | `QuickCommandBar` → `TerminalWindow.sendResponse` → `TerminalFeedback.toast` / alerta inline | Confirmación `Respuesta enviada: {Approve\|Looks correct\|Continue}` / `Respuesta enviada: Request Changes`; fallo → alerta `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.` | Confirma la respuesta al Gate y preserva el texto redactado ante fallo |
| Resultado de abrir el artefacto del Gate | `ReviewArtifactButton` → `TerminalWindow.openArtifact` → Router `/workspace` | Navegación al visor o alerta `Solo se pueden abrir rutas del proyecto.` / `No se pudo abrir la ruta indicada.`; botón deshabilitado con tooltip si no hay artefacto | Revisar el documento del Gate sin salir del visor y sin rutas inválidas |
| Ancho de ventana (`widthClass`) | `ResizeObserver` sobre la ventana en `TerminalWindow` (Q1 = A de NFR Design) | `compact` 640–1023 px (chip enfocable con tooltip y texto acortado); `wide` ≥1024 px (chip no interactivo, texto completo) | Garantiza responsive por contenedor y accesibilidad del chip/foco |
| Estado de la sesión PTY y del área xterm | `TerminalXtermArea` de U1 (`idle`/`loading`/`active`/`error`) | Sin cambios en U2; el error de xterm conserva su botón `Reintentar` de U1 | Mantiene la sesión operativa y visible; U2 no la altera |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| `state-load` (inline `role="alert"`) | `GET /api/agent` falla en carga inicial o en re-consulta SSE | Informativa local (sin severidad P1/P2; herramienta de un operador) | Operador en la ventana (`TerminalFeedback`) con botón `Reintentar`; foco en `Reintentar` |
| Degradación `metrics-load` | `GET /api/agent` responde 200 con `metrics` `null` o `available=false` (o una métrica `null`) | Informativa local | `SystemStatusChip` en el header con `CPU/RAM: No disponible` o `n/d` y tooltip; sin alerta bloqueante |
| `Gate: error` / `Contexto no disponible` | `gateState='unreadable'` / `contextState='unreadable'` | Informativa local | Header (`Gate: error`, `Contexto no disponible`), `WaitingNoticeBar` con `No se pudo leer el estado de Gates (aidlc-state.md).` en `role="status"` + `aria-live="polite"`; `[Revisar artefacto]` deshabilitado con tooltip |
| `Gate no detectado` (modo manual) | `gateState='manual'` (estado legible sin Gate claro o sin intent activo) | Informativa local | Header `Gate no detectado`, aviso `Modo manual: responde con los comandos rápidos`, respuestas habilitadas en modo manual |
| Fallo de envío de respuesta | Error en `POST /api/agent/input` para una respuesta rápida o línea `Request Changes: …` | Informativa local | Alerta inline en `TerminalFeedback` (`role="alert"`) con el copy de conservación del texto; la línea de xterm no se borra |
| Apertura de artefacto rechazada o fallida | Ruta no válida/no confinada o navegación rechazada | Informativa local | Alerta inline en `TerminalFeedback` (`Solo se pueden abrir rutas del proyecto.` / `No se pudo abrir la ruta indicada.`); sin navegación |
| Aviso de 5 s (base U1) | Carga inicial, inicio o refresco > 5 s | Informativa local | `role="status"` + `aria-live="polite"` con `La conexión está tardando más de lo esperado.` y `Reintentar` manual |
| Degradación de audio/otras alertas externas | No aplica | — | Sin alertas externas (correo, escritorio, chat, PagerDuty) en el alcance local |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Cobertura de estados y copy accesible de U2 | 100 % de los estados de los componentes de U2 con el copy exacto en español y atributos ARIA verificados por pruebas de componente/checklist | Por PR / cada ciclo de CI |
| Accesibilidad WCAG 2.1 AA de los controles de U2 | 100 % de los controles nuevos con teclado completo, foco visible, contraste 4.5:1 texto / 3:1 componentes y nombres accesibles (`Gate: {stage}`, `Responder: …`, `Revisar artefacto de {stage}`) | Por PR / revisión manual en local |
| Refresco de estado renderizado | 100 % de las respuestas 200 de `GET /api/agent` se reflejan en header/aviso en el mismo ciclo de cambio, sin peticiones adicionales (sin umbral numérico duro, Q1 = A) | Por sesión local / pruebas de componente |
| Operatividad de la ventana ante fallos de estado/métricas/API | La ventana y la sesión PTY visible permanecen operativas y degradan con copy explícito en el 100 % de los casos simulados (state-load, metrics-load, `gateState` manual/unreadable, `contextState` no-intent/unreadable) | Por sesión local / pruebas de componente |
| Sin fuga de secretos ni telemetría no deseada en U2 | 0 tokens/secretos en DOM/consola de componentes de U2; 0 llamadas de telemetría o almacenamiento propio | Por PR / revisión y pruebas |

## Logs & Tracing

- **Logs de cliente**: U2 no añade `console.*`, logs estructurados ni envío de errores a servidor; los fallos se muestran al operador en la propia ventana con copy fijo seguro (nunca `detail` crudo, stack traces, tokens ni secretos). Los logs de servidor existentes (consola local vía `sendFailure` en U1, sin secretos) no se modifican.
- **Trazas**: sin trazas distribuidas ni identificadores de correlación nuevos; la herramienta es local, de un solo proceso y un solo operador (`monitoring-design` de U1 coherente). La correlación de un fallo de estado se hace por el tipo visible (`state-load`/`metrics-load`) y su copy en la ventana.
- **Retención**: U2 no persiste logs ni métricas; no hay agregación remota ni ficheros de log nuevos.
- **Dashboard specifications**: sin dashboards externos; el "dashboard" operativo es la ventana `/app/terminal`: header (chip CPU/RAM, contexto AI-DLC, chips de Gate/indicador, `[Revisar artefacto]`), barra de comandos rápidos, aviso `aria-live="polite"` y franja de feedback `role="alert"`/`aria-live`. Los estados de esos elementos son la lectura de salud de la UI de U2.
- **Escalado/escalation**: no aplica; cualquier alerta visible en la ventana es para el operador local, que decide reintentar o revisar.
