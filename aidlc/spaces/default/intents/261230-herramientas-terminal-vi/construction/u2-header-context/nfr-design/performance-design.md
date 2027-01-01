# Diseño de rendimiento — NFR Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/performance-requirements.md` (NFR5.1–NFR5.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/security-requirements.md` (NFR2.1–NFR2.7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/tech-stack-decisions.md` (NFR6.2, NFR6.4, NFR1.x, NFR3.x, NFR4.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (F1–F6, reglas transversales)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/frontend-components.md` (contratos y derivaciones)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2, C4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/nfr-design-questions.md` (Q1 = A)

## Enfoque de rendimiento para una unidad de UI

U2 no procesa datos ni abre conexiones: renderiza el estado que U1 ya compone en `GET /api/agent`. El diseño de rendimiento se concentra en (a) derivar la vista sin trabajo redundante ni peticiones extra, (b) medir el ancho de la ventana una sola vez por cambio de tamaño para estilos y decisiones de accesibilidad, y (c) conservar las esperas/reintentos manuales de U1 sin añadir temporizadores. Sin umbral numérico duro (Q1 = A de NFR Requirements).

## Patrones y decisiones

| Patrón | Decisión para U2 | NFR que cubre | Dónde se aplica |
|---|---|---|---|
| **Derivación de vista única** | `TerminalWindowComponent` deriva todo el modelo de vista con `computed`/signals puros sobre `AgentState` (`metrics`, `context`, `contextState`, `gates`, `gateState`, `manualMode`, `selectedGate` efectivo, `gatePending`, `stateError`, `noticeText`, `noticeMode`, `noticeError`, `noticeGateCount`, `waitingVisible`); los hijos son presentacionales con `input()`/`output()` y `ChangeDetectionStrategy.OnPush`; ninguna plantilla ejecuta bucles sobre la salida del terminal, parsea HTML ni lee `aidlc-state.md`. | NFR5.1, NFR5.4 | `TerminalWindowComponent` y componentes nuevos (`frontend-components.md` «TerminalWindowComponent») |
| **Sin red nueva** | Se reutilizan `TerminalApiClient` (con su `GET /api/agent` y su deduplicación `auditTime(150)` en vuelo) y la conexión SSE compartida `SharedEventStream` de U1; U2 añade 0 endpoints, 0 polling y 0 `EventSource`. Las respuestas rápidas inmediatas pasan por el pipeline FIFO existente de U1 (`POST /api/agent/input`, como máximo 1 por respuesta); `Request Changes` solo inserta el prefijo en xterm; seleccionar un chip o tabular no lanza ninguna petición. | NFR5.2 | `TerminalWindowComponent`, `QuickCommandBarComponent`, `TerminalApiClient` (U1) |
| **Espera y reintentos manuales** | El aviso de 5 s (`La conexión está tardando más de lo esperado.`) es el de U1; `state-load`/`metrics-load` muestran alerta con `Reintentar` que ejecuta `retryStateLoad()` (un `GET /api/agent` por acción, nunca `POST /api/agent/start`); no hay bucles ni backoff automáticos ni temporizadores nuevos; las confirmaciones `aria-live` permanecen hasta ser reemplazadas por la siguiente confirmación/alerta (sin temporizador de auto-borrado). | NFR5.3 | `TerminalWindowComponent.retryStateLoad()`, `TerminalFeedback` (U1), `WaitingNoticeBarComponent` |
| **Señal única de ancho (Q1 = A)** | Un único `ResizeObserver` sobre el contenedor de la ventana flotante (en `TerminalWindowComponent`) mantiene un signal `widthClass: 'compact' \| 'wide'` (compact = 640–1023 px; wide = ≥1024 px; nunca se evalúa por debajo de 640 px). `widthClass` alimenta (1) las decisiones de plantilla y accesibilidad (`tabindex="0"` y `aria-describedby` del chip CPU/RAM solo en `compact`; destino del foco al cerrar la alerta `state-load`: chip si `compact`, `[> Iniciar]` si `wide`) y (2) las clases de layout/estilos responsive (`flex-wrap`/scroll horizontal de la fila 2, chip acortado `CPU {cpu}%`). No se usan CSS container queries ni media queries de viewport. El observer se crea tras el render inicial, mide una vez al inicio y solo recalcula cuando cambia el tamaño del contenedor; se desconecta en `ngOnDestroy`. | NFR5.4, NFR3.5, NFR4.5, NFR6.4 | `TerminalWindowComponent` (señal `widthClass`), `SystemStatusChipComponent`, `AgentTerminalHeaderComponent`, `ReviewArtifactButtonComponent` |
| **Render eficiente y estable** | Listas de chips con `@for (gate of gates; track gate.id)`; textos y opciones por defecto como constantes congeladas fuera del ciclo de detección; los `computed` memorizan y solo recalculan cuando cambia `AgentState` o el ancho; los componentes presentacionales no inyectan servicios ni hacen trabajo en getters; las transiciones visuales respetan `prefers-reduced-motion` y no bloquean la interacción. | NFR5.1, NFR5.4 | Todos los componentes nuevos; `TerminalWindowComponent` |
| **Foco y acciones sin coste** | `Request Changes` llama a `xtermArea().insertCommand('Request Changes: ')` + `focusTerminal()` (sin peticiones propias); las respuestas inmediatas usan el pipeline de entrada existente y enfocan el botón pulsado; `openArtifact` normaliza la ruta, llama a `SelectedDocumentService.select(path)` y navega una vez con Router a `/workspace` (sin peticiones HTTP propias de U2; el visor carga `/api/file`). | NFR5.2, NFR4.5 | `TerminalWindowComponent`, `QuickCommandBarComponent`, `ReviewArtifactButtonComponent` |

## Presupuestos de rendimiento y verificación

| Presupuesto | Objetivo | Cómo se verifica |
|---|---|---|
| Peticiones HTTP/polling/SSE nuevos de U2 | 0 | Revisión de código y pruebas de componente con espías (`TerminalApiClient` sin llamadas extra; sin `setInterval`/`setTimeout` nuevos) |
| Petición por respuesta rápida inmediata | 1 `POST /api/agent/input` | Pruebas de `sendResponse`: una llamada por clic; el fallo no registra historial |
| Peticiones por selección de chip / foco / cambio de ancho | 0 | Pruebas de `GateChipGroupComponent`/`TerminalWindowComponent` |
| Temporizadores nuevos | 0 (solo el aviso de 5 s de U1) | Revisión y pruebas con `fakeAsync`/espías de temporizadores |
| Medición de ancho | 1 medición inicial + 1 por cambio de tamaño del contenedor; 0 mediciones en el ciclo de detección | Pruebas del signal `widthClass` con mock de `ResizeObserver`; revisión de `ngOnDestroy` (desconexión) |
| Render ante cambio de estado | Actualización en el mismo ciclo de detección de Angular tras la respuesta de `GET /api/agent` | Pruebas de componente que actualizan el estado simulado y comprueban el DOM; revisión manual en local |
| Media queries de viewport | 0 en componentes de U2 | Revisión de plantillas/estilos (`md:`/`lg:` de viewport ausentes; comportamiento por `widthClass`) |

## Presupuesto de latencia / UX percibida

- Sin umbral numérico duro (Q1 = A de NFR Requirements y Q1 = A de NFR Design): la fluidez se garantiza estructuralmente con derivaciones `computed` puras, componentes `OnPush`, ausencia de trabajo pesado en plantillas y ausencia de peticiones nuevas. La verificación es por pruebas de componente (render inmediato tras cambio de estado), más una pasada manual con `npm start` en local comprobando selección de chips, respuestas rápidas, apertura de artefacto y cambio de ancho de la ventana en los tres rangos (640–767, 768–1023, ≥1024 px).
- Mientras `loading=true` no se habilitan controles dependientes del estado real; cuando llega la respuesta, la UI se actualiza en el mismo ciclo y no se re-renderiza xterm (U1 conserva su propio manejo de `FitAddon`).

## Alternativas consideradas

| Alternativa | Por qué se descarta |
|---|---|
| CSS container queries para estilos + `ResizeObserver` solo para atributos (`Q1 = B`) | Duplica la lógica de umbrales (640/1024 px) en CSS y TypeScript; el estado enfocable del chip y el foco tras reintento ya dependen de `widthClass`, así que una única señal en TypeScript es más simple y testeable. |
| Solo CSS container queries (`Q1 = C`) | No puede resolver `tabindex`/`aria-describedby` ni la elección de foco por ancho; incumpliría NFR3.5/NFR4.5. |
| Temporizador para autoborrar la confirmación `aria-live` | Añade un temporizador nuevo y puede cortar el anuncio del lector de pantalla; se prefiere que la confirmación se reemplace por la siguiente o por una alerta. |
| Re-solicitar `GET /api/agent` tras cada selección o apertura | Innecesario: el estado ya llega por el ciclo existente; añadiría peticiones sin valor y podría solaparse con la deduplicación de U1. |

## Trazabilidad de requisitos de rendimiento

| NFR | Solución de diseño |
|---|---|
| NFR5.1 | Derivaciones `computed`/signals y componentes `OnPush`; render en el mismo ciclo de estado (`TerminalWindowComponent`). |
| NFR5.2 | Reutilización de `TerminalApiClient`/SSE compartido de U1; 0 endpoints/polling/`EventSource` nuevos; 1 `POST /api/agent/input` por respuesta. |
| NFR5.3 | Reintento manual `state-load`/`metrics-load` con `retryStateLoad()` + aviso de 5 s de U1; sin bucles ni temporizadores nuevos. |
| NFR5.4 | Señal única `widthClass` con `ResizeObserver` sobre la ventana (Q1 = A); `computed` puros; `@for track` estable; sin listeners de viewport ni trabajo pesado en plantilla. |
