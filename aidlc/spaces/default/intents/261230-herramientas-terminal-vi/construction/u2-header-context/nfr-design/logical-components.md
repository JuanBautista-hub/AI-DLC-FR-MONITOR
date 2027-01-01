# Componentes lógicos — NFR Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/performance-design.md` (patrones de derivación, red y ancho)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/security-design.md` (controles de confinamiento, navegación, comandos y salida segura)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/performance-requirements.md` (NFR5.1–NFR5.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/security-requirements.md` (NFR2.1–NFR2.7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/tech-stack-decisions.md` (NFR1.x, NFR3.x, NFR4.x, NFR6.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (flujos F1–F6 y límites de U2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/frontend-components.md` (jerarquía y contratos de componentes)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C3, C4, C6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/nfr-design-questions.md` (Q1 = A, Q2 = A)

> Nota de aplicabilidad: U2 es kind `ui`; `scalability-design.md`, `reliability-design.md` y `observability-design.md` no se producen para esta unidad (solo `[service]`). Los patrones de degradación, foco y estados de U2 que normalmente vivirían en esos diseños están cubiertos en `performance-design.md`, `security-design.md` y en los requisitos `tech-stack-decisions.md` (NFR3/NFR4), y en la especificación funcional.

## Inventario de componentes lógicos de U2

| Componente lógico | Responsabilidad NFR | Tipo / aislamiento | Patrones que aplica |
|---|---|---|---|
| `TerminalWindowComponent` (contenedor, extensión de U1) | Dueño único del estado visual (`TerminalUiState`), derivaciones `computed`/signals sobre `AgentState`, señal `widthClass` (Q1 = A), gestión de foco y de alertas/confirmaciones; coordina las fronteras (estado, envío, apertura de artefacto) | Contenedor Angular; único punto de contacto con servicios de U1 y Router; inyecta `TerminalApiClient`, `TerminalPreferencesStore`, `ViewerDataService` (U1), `SelectedDocumentService`, `Router` | Derivación única, sin red nueva, reintentos manuales, señal única de ancho, control de rutas de artefacto y de ids de Gate; `OnPush` |
| `AgentTerminalHeaderComponent` (extensión de U1) | Presenta la cabecera en dos filas y compone los hijos; calcula la selección efectiva de Gate y el `gate` seleccionado para `ReviewArtifactButton`; eleva `gateSelected` y `reviewRequested` | Presentacional (sin servicios); recibe `metrics`, `context`, `gates`, `gateState`, `contextState`, `manualMode`, `sessionActive`, `loading`, `selectedGateId`, `widthClass`; emite `startRequested`, `gateSelected`, `reviewRequested` | Aislamiento de presentación; recálculo de `aria-label`/tooltip por Gate; copy seguro |
| `SystemStatusChipComponent` | Muestra CPU/RAM con estados `loading`/`default`/`partial`/`error`; en `widthClass='compact'` (640–1023 px) se muestra acortado (`CPU {cpu}%`), es enfocable (`tabindex="0"`) y expone tooltip con `aria-describedby`; en `wide` no es interactivo | Presentacional puro; sin servicios; solo `input()` `loading`, `metrics`, `widthClass` | Degradación local (`CPU/RAM: No disponible` / `n/d`); estados no cromáticos; accesibilidad por ancho |
| `GateChipGroupComponent` | Renderiza `Gate: sin gates` / `Gate pendiente` / `Gate no detectado` / `Gate: error` o un chip por Gate con selección única (`aria-pressed=true`, check + borde) y teclado clic/`Enter`/`Espacio`; `aria-label` del chip = texto visible `Gate: {stage}` (C6) | Presentacional puro; sin servicios; `inputs` C4 (`gates`, `sessionActive`, `contextState`, `gateState`, `manualMode`, `selectedGateId`), `output select` | Aislamiento por datos; teclado y ARIA; `@for track gate.id` |
| `ReviewArtifactButtonComponent` | `[Revisar artefacto]` con habilitación única (`sessionActive && gateState==='ok' && gate.artifactPath && gate.artifactExists`) y tooltips por causa; `aria-disabled` sin `disabled` nativo, enfocable; emite `open(artifactPath)` | Presentacional puro; sin servicios ni acceso a archivos/rutas; `inputs` C4 (`gate`, `sessionActive`, `contextState`, `gateState`), `output open` | Confinamiento en la frontera (no resuelve rutas); estados deshabilitados accesibles; copy exacto |
| `QuickCommandBarComponent` | Cuatro botones fijos (`Approve`, `Request Changes`, `Looks correct`, `Continue`) separados del aviso; habilitación por sesión/Gate/modo manual; emite `respond(label)` e `insertToXterm('Request Changes: ')`; deja el punto de extensión de `[...]` para U3 | Presentacional puro; sin servicios; `inputs` C4 (`sessionActive`, `gatePending`, `gateState`, `manualMode`, `stateError`) y opcionales (`commands`, `requestChangesPrefix`), `outputs respond`/`insertToXterm` | Comandos acotados (catálogo fijo); estados deshabilitados enfocables con tooltip; `stateError` informativo |
| `WaitingNoticeBarComponent` | Región no interactiva `role="status"` + `aria-live="polite"` con el texto exacto compuesto por `TerminalWindow` (`text`) y los campos de estado C4 (`visible`, `error`, `mode`, `gateCount`, `gateState`, `manualMode`); permanece en DOM con `sr-only` al minimizar (clase de `TerminalWindow`) | Presentacional puro; sin servicios; `inputs` C4; sin outputs | Región viva accesible; separación del texto de los botones; copy seguro |
| `TerminalFeedbackComponent` (U1, reutilizado) | Franja inline `role="alert"`, aviso de 5 s `role="status"` y confirmación `aria-live="polite"`; botón `Reintentar`/`Elegir lanzador` según tipo de problema; output `retry` | Componente de U1 sin cambios de contrato; U2 lo consume y amplía aditivamente `TerminalErrorType`/`actionLabel()` con `state-load`/`metrics-load` | Un solo canal de errores/confirmaciones; degradación local; reintento manual |
| `TerminalXtermAreaComponent` (U1, reutilizado) | Muestra xterm y estados; `insertCommand(prefix)`/`focusTerminal()` para `Request Changes`; `commandSubmitted` para detectar envío con Enter | Componente de U1 sin cambios en U2 | Reutilización sin duplicar xterm; foco controlado |
| `TerminalApiClient` (U1, reutilizado) | `GET /api/agent`, `POST /api/agent/input`, `POST /api/agent/start|resize`, deduplicación de refrescos, SSE compartido, clasificación de errores base | Servicio de U1; U2 solo lo invoca por su API existente | Única frontera de red; sin peticiones nuevas de U2 |
| `TerminalPreferencesStore` (U1, reutilizado) | Historial de 20 comandos (más reciente primero) y último lanzador en `localStorage` namespaced | Servicio de U1; U2 solo registra comandos enviados a través de él | Sin almacenamiento propio de U2; retención acotada |
| `SelectedDocumentService` + `Router` (visor, existente) | Apertura del artefacto del Gate seleccionado: `select(path)` + navegación a `/workspace?path=…&returnTo=/terminal`; el visor lee por `GET /api/file` | Frontera existente del visor; U2 la consume sin modificar `/api/file` | Capacidad `artifactPath` verificada; navegación interna allowlist |
| `WorkspaceViewComponent.returnToList()` (visor, cambio aditivo mínimo) | Acepta `returnTo=/terminal` además de `/pipeline`, `/codekb` e `/intents` (fallback `/intents`) para que «Volver» regrese a `/app/terminal` | Vista de workspace del visor; cambio aditivo pequeño, sin nueva superficie de red | Allowlist de destinos internos; sin redirección abierta |

## Fronteras, dominios de fallo y radio de impacto

| Frontera / dominio de fallo | Qué puede fallar | Comportamiento aislado en U2 | Radio de impacto |
|---|---|---|---|
| **Estado extendido (`GET /api/agent` vía U1)** | Fallo de carga inicial o de re-consulta SSE; respuesta parcial (`metrics=null`/`available=false`, `contextState=no-intent/unreadable`, `gateState=manual/unreadable`) | `state-load` → alerta inline con `Reintentar` que repite `GET /api/agent` (1 por clic, sin bucles); se conserva el estado real previo y `sessionActive`; `metrics-load`/parciales degradan solo el chip o el aviso; la ventana y la sesión PTY siguen operativas | Solo la UI de U2 en el navegador; no afecta al backend ni a otras unidades |
| **Envío de respuestas (`POST /api/agent/input` vía pipeline FIFO de U1)** | Error de red/servidor al enviar una respuesta rápida o la línea `Request Changes: …` | Alerta inline `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.`; no se borra la línea de xterm ni se registra historial; la sesión no se cierra | Solo la interacción de respuesta; xterm y sesión permanecen |
| **Apertura de artefacto (Router + visor)** | Gate sin artefacto/`artifactExists=false`; ruta inválida; fallo de navegación; fallo de lectura de `/api/file` | Botón deshabilitado con tooltip si no hay artefacto; alerta `Solo se pueden abrir rutas del proyecto.` o `No se pudo abrir la ruta indicada.` sin navegar; los errores de lectura los muestra el visor; la terminal sigue activa | Solo la acción de revisión; no afecta a la sesión PTY ni a los datos del intent |
| **Presentación (componentes hijos)** | Datos inesperados en campos de estado | Cada componente presentacional degrada con copy fijo (placeholder/`n/d`/`No disponible`/`Sin intent activo`/`Contexto no disponible`); sin propagar excepciones a la ventana | Aislado al componente; la ventana sigue operativa |
| **Persistencia (U1 `TerminalPreferencesStore`)** | `localStorage` no disponible/corrupto/cuota | Comportamiento degradado de U1 (historial vacío, no bloquea inicio); U2 no añade acceso propio | Sin impacto en la sesión ni en la UI de estado |
| **Ancho de ventana (`ResizeObserver` → `widthClass`)** | Contenedor sin medidas iniciales o redimensionado | `widthClass` por defecto `wide` hasta la primera medida; el observer se desconecta al destruir; sin listeners de viewport | Solo estilos/atributos de U2; sin afectar a xterm (`FitAddon` de U1) |

- **Dirección de dependencias**: componentes presentacionales ← `AgentTerminalHeaderComponent` ← `TerminalWindowComponent` → servicios de U1 (`TerminalApiClient`, `TerminalPreferencesStore`, `ViewerDataService`) y Router/`SelectedDocumentService`. Los componentes presentacionales no inyectan servicios ni conocen `aidlc-state.md`, HTTP ni `localStorage`; la única comunicación con el exterior pasa por `TerminalWindowComponent`.
- **Aislamiento de presentación**: cada componente nuevo es `standalone` con `ChangeDetectionStrategy.OnPush` e `input()`/`output()`; ningún hijo mantiene estado de negocio ni duplica derivaciones de `AgentState`.
- **Acoplamiento entre unidades**: U2 solo consume los contratos C3/C4/C1/C2 existentes y añade de forma aditiva `TerminalErrorType`/`actionLabel()` (U1) y la allowlist `returnTo` de `WorkspaceViewComponent`; no modifica backend, SSE, `/api/file` ni los componentes de U3.
- **Recursos compartidos**: la conexión SSE compartida y `TerminalApiClient` (U1), `TerminalFeedback` (U1), la instancia de `TerminalXtermArea`/xterm (U1), la clave namespaced de `TerminalPreferencesStore` (U1) y la selección de `SelectedDocumentService` (visor). U2 no crea recursos compartidos nuevos ni conexiones propias.

## Mapa de patrones NFR por componente

```mermaid
flowchart LR
    TW["TerminalWindowComponent (estado, widthClass, foco)"] --> H["AgentTerminalHeaderComponent"]
    H --> SC["SystemStatusChipComponent"]
    H --> GC["GateChipGroupComponent"]
    H --> RA["ReviewArtifactButtonComponent"]
    TW --> QC["QuickCommandBarComponent"]
    TW --> WN["WaitingNoticeBarComponent"]
    TW --> FB["TerminalFeedbackComponent (U1)"]
    TW --> XT["TerminalXtermAreaComponent (U1)"]
    TW --> API["TerminalApiClient (U1)"]
    TW --> PS["TerminalPreferencesStore (U1)"]
    TW --> NAV["SelectedDocumentService + Router"]
    NAV --> WS["WorkspaceViewComponent.returnToList (cambio aditivo)"]
```

<!-- Respaldo textual: TerminalWindowComponent concentra el estado derivado, la señal de ancho widthClass, el foco y las fronteras (envío de respuestas, apertura de artefacto, alertas); compone AgentTerminalHeader (que compone SystemStatusChip, GateChipGroup y ReviewArtifactButton), QuickCommandBar, WaitingNoticeBar y los componentes de U1 TerminalFeedback, TerminalXtermArea, TerminalApiClient y TerminalPreferencesStore; la apertura de artefacto usa SelectedDocumentService + Router hacia /workspace (con la allowlist aditiva returnTo=/terminal en WorkspaceViewComponent.returnToList). Los componentes hijos son presentacionales sin servicios. -->

## Decisión de componentes lógicos y alternativas

| Decisión | Elección para U2 | Justificación | Alternativas descartadas |
|---|---|---|---|
| Propiedad del estado | `TerminalWindowComponent` como único contenedor con derivaciones `computed`; hijos presentacionales | Mantiene un solo punto de verdad, pruebas unitarias de derivaciones y componentes puros; coherente con C3/C4 | Servicios de estado por componente o estado duplicado (más acoplamiento y riesgo de desincronización) |
| Medición del ancho (Q1 = A) | Señal única `widthClass` en `TerminalWindowComponent` con un `ResizeObserver` sobre la ventana; alimenta plantilla (accesibilidad/foco) y clases responsive | Evita duplicar umbrales en CSS y TypeScript; resuelve `tabindex`/`aria-describedby`/foco que CSS no puede | CSS container queries solas (`Q1 = C`) o mixto (`Q1 = B`) descartados |
| Frontera de apertura de artefacto | Capacidad emitida por `ReviewArtifactButton` + verificación en `TerminalWindow` + contrato existente del visor (`/api/file`) | Confinamiento en dos capas sin duplicar la lógica del visor; cambio aditivo mínimo en `returnToList` | Abrir archivos desde componentes hijos o duplicar `/api/file` en U2 (descartado) |
| Error/confirmación | Reutilizar `TerminalFeedback` de U1 con ampliación aditiva de tipos (`state-load`/`metrics-load`) | Un solo canal `role=alert`/`aria-live` en la ventana y ningún duplicado de UI de errores | Nueva franja de errores propia de U2 (duplicaría regiones vivas y contratos) |
| Extensión de U3 | Puntos de extensión en `AgentTerminalHeader` (controles de ventana) y `QuickCommandBar` (`[...]`) sin añadirlos en U2 | Respeta el reparto U2/U3 y C5; evita redefinir contratos | Implementar controles/menús de U3 en U2 (fuera de alcance) |
