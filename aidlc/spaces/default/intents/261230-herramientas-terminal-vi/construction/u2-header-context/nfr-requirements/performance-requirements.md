# Requisitos de rendimiento — NFR Requirements (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (flujos F1–F6, máquinas de estado y reglas transversales)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/frontend-components.md` (contratos de componentes, derivaciones y copy exacto)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR5, FR3.1, FR3.2, FR4.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2, C4; timeouts y refresco)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (pila Angular 20 + RxJS + `SharedEventStream` y herramientas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/nfr-requirements-questions.md` (Q1 = A)

## Contexto

NFR5 (Rendimiento) de `requirements.md` dice: «sin SLA numéricos formales; la UI debe ser fluida en local sin bloqueo perceptible; las métricas CPU/RAM se refrescan en el mismo ciclo de estado de `/api/agent` (sin endpoint ni polling separado)». La respuesta confirmada **Q1 = A** mantiene la ausencia de umbral numérico duro también para U2 y se apoya en los límites ya aprobados en U1 (throttle de 25 ms, buffer de 400 KB, `auditTime(150)` para deduplicar re-consultas SSE y aviso de carga a los 5 s). U2 es una unidad de UI presentacional sobre el estado que U1 ya compone; su coste de rendimiento debe ser nulo en red y acotado en render.

## Requisitos

| ID | Requisito | Objetivo / criterio medible | Origen | Referencias |
|---|---|---|---|---|
| NFR5.1 | La UI de U2 (chip CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`, aviso y barra de comandos rápidos) es fluida en local sin bloqueo perceptible: todas las derivaciones de vista se calculan con `computed`/signals a partir del `AgentState` vigente y se renderizan en el mismo ciclo de cambio de Angular en que llega la respuesta de `GET /api/agent`. | Sin umbral numérico duro (Q1 = A); verificación con pruebas de componente que cambian el estado y observan el render actualizado, más revisión manual en local con `npm start`; sin bloqueo visible al seleccionar chips, pulsar respuestas o redimensionar. | NFR5 | `functional-spec.md` F1, F2, F3, F4; `frontend-components.md` «TerminalWindowComponent» |
| NFR5.2 | U2 no añade peticiones HTTP, endpoints, polling ni conexiones SSE propias: el header, el aviso y las respuestas se alimentan del `GET /api/agent` existente (U1) y de la conexión SSE compartida `SharedEventStream` (U1); una respuesta rápida inmediata produce como máximo 1 `POST /api/agent/input`; seleccionar un chip, tabular, abrir/cerrar tooltips o cambiar de ancho no produce ninguna petición. | 0 endpoints nuevos; 0 temporizadores de polling; 0 `EventSource` nuevos; 0 peticiones al seleccionar Gate o cambiar de foco; 1 `POST /api/agent/input` por respuesta rápida enviada; 0 peticiones de red propias al abrir un artefacto (lo carga el visor por su contrato `/api/file`). | NFR5, FR3.1, FR4.4 | C1, C2; `functional-spec.md` F1.3, F2, F4 |
| NFR5.3 | La espera larga y los fallos de estado son visibles y manuales: se reutiliza el aviso de 5 s de U1 (`La conexión está tardando más de lo esperado.`, `role="status"` + `aria-live="polite"`) con `Reintentar` manual; `state-load`/`metrics-load` solo reintentan `GET /api/agent` por acción del operador; no hay bucles de reintento automáticos ni temporizadores nuevos en U2. | Aviso a los 5 s (U1); 0 reintentos automáticos; 1 `GET /api/agent` por pulsación de `Reintentar`; 0 temporizadores nuevos distintos del aviso de 5 s de U1. | NFR5, NFR4 | `functional-spec.md` F5; `frontend-components.md` «Nuevos errores y reintentos»; C4 `retry-boundaries` |
| NFR5.4 | El render y la medición responsive son eficientes: los estados derivados (`metrics`, `context`, `gates`, `gateState`, `manualMode`, `selectedGateId` efectivo, `noticeText`, `visible`) son `computed` puros sin trabajo pesado en plantilla; el comportamiento responsive del chip y del header se resuelve por el ancho del contenedor (`container queries`/medida del contenedor) al cambiar el tamaño, no en cada cambio de detección ni con media queries de viewport; la confirmación `aria-live` se actualiza sin temporizadores adicionales. | 0 cálculo pesado (bucles sobre salida de terminal, parseo de HTML o de `aidlc-state.md`) en componentes de U2; 0 listeners de ventana nuevos de U2 (los de xterm son de U1); 0 temporizadores nuevos; el responsive solo reevalúa al cambiar el ancho del contenedor. | NFR5, NFR3 | `functional-spec.md` «Reglas funcionales transversales» 5; `frontend-components.md` «Accesibilidad y responsive» |

## Límites de recursos medibles

| Recurso | Límite / criterio | Verificación |
|---|---|---|
| Peticiones nuevas de U2 | 0 endpoints nuevos, 0 polling, 0 `EventSource` propios | Revisión de `TerminalWindowComponent`/`TerminalApiClient` y pruebas de componente que no esperan HTTP adicional |
| Peticiones por interacción | Selección de chip / foco / tooltip: 0; respuesta rápida inmediata: 1 `POST /api/agent/input`; `Reintentar` de estado: 1 `GET /api/agent` | Pruebas de componente con espías de `TerminalApiClient`/`HttpClient` |
| Temporizadores | Solo el aviso de 5 s de U1; 0 temporizadores nuevos en U2 | Revisión de código y pruebas con `fakeAsync`/temporizadores |
| Conexiones SSE | 1 conexión compartida de U1 reutilizada; 0 nuevas | Revisión de `TerminalApiClient`/`SharedEventStream` |
| Re-render de estado | Derivaciones `computed` puras sobre `AgentState`; render en el mismo ciclo de cambio | Pruebas de componente con señales/estado simulado |
| Límite de tamaño de textos dinámicos | Textos visibles/`aria-label`/tooltips acotados a copy fijo y campos del estado (`stage`, `intent`, `phase`, `N` Gates); sin concatenación de salida de terminal | Pruebas de componente y revisión de copy |

## Restricciones de entorno

- Solo local en Windows con Node >= 18 (CI Node 22) y Chrome/Edge (`requirements.md` NFR6; `technology-stack.md`); sin CDN ni servicios externos; la comprobación de fluidez es local.
- El `auditTime(150)` que agrupa/deduplica las re-consultas a `GET /api/agent` tras SSE es de U1 y no se modifica en U2.
- Ninguna degradación (métricas no disponibles, `gateState` manual/unreadable, fallo de carga de estado) introduce esperas ni bloquea la sesión (ver `security-requirements.md` NFR2 y `tech-stack-decisions.md` NFR4).
