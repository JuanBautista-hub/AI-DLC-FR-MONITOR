# Componentes frontend — Functional Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U2 `u2-header-context`, `ui`, M; componentes que posee y límites)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md` (historias US3.1, US3.2, US3.3, US4.1, US4.2 y aporte a US7.1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (criterios AC3.1.x–AC3.3.x, AC4.1.x, AC4.2.x y AC7.1.1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR2.4, FR3, FR4, FR7.1, NFR2–NFR6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalWindow`, `AgentTerminalHeader`, `SystemStatusChip`, `GateChipGroup`, `ReviewArtifactButton`, `QuickCommandBar`, `WaitingNoticeBar`, `TerminalFeedback`, `TerminalXtermArea`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C3, C4 y extensión C5 de U3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md`, `mockups.md` y `design-system-mapping.md` (copy exacto, estados, ARIA, responsive por contenedor)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-design-questions.md` (Q1 = A: abrir el artefacto en `/workspace?path=...&returnTo=/terminal` con `SelectedDocumentService`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (flujos y máquinas de estado de esta unidad)

## Alcance UI de la unidad

U2 construye la superficie visual del header enriquecido, el aviso de espera y la barra de comandos rápidos sobre la base Angular standalone + signals de U1:

- **Componentes nuevos presentacionales** (sin inyectar servicios de negocio; `input()`/`output()` y estado derivado):
  - `SystemStatusChipComponent` (`app-system-status-chip`)
  - `GateChipGroupComponent` (`app-gate-chip-group`)
  - `ReviewArtifactButtonComponent` (`app-review-artifact-button`)
  - `QuickCommandBarComponent` (`app-quick-command-bar`)
  - `WaitingNoticeBarComponent` (`app-waiting-notice-bar`)
- **Extensiones de componentes de U1**:
  - `AgentTerminalHeaderComponent` (`app-agent-terminal-header`): pasa de la cabecera base (título + `[> Iniciar]`) a la cabecera en dos filas con chip CPU/RAM, contexto AI-DLC, chips de Gate y `[Revisar artefacto]`.
  - `TerminalWindowComponent` (`app-terminal-window`): dueño del estado visual (`TerminalUiState`), deriva el modelo de vista del estado extendido de U1 (`GET /api/agent`), conecta los componentes nuevos y consume `TerminalFeedback`, `TerminalXtermArea`, `TerminalApiClient` y `TerminalPreferencesStore` de U1.
- **Cambio aditivo mínimo en el visor (necesario para Q1 = A)**: `WorkspaceViewComponent.returnToList()` (dueño: la vista de workspace del visor) amplía su lista permitida de `returnTo` para aceptar `/terminal` además de `/pipeline`, `/codekb` e `/intents`, de modo que el botón «Volver» del visor regrese a `/app/terminal`; sin este cambio, `returnTo=/terminal` cae a `/intents`. No se modifica `/api/file` ni el resto del visor.

**Fuera de U2 (no se construye aquí):** búsqueda y barra de búsqueda, menús de ventana `[⋮]` y Más comandos `[...]`, `WindowMenu`, `MoreCommandsMenu`, `TerminalSearchBar`, `ConfirmationDialog`, acciones de xterm (exportar/copiar/limpiar), controles de ventana `[-][#][PiP][x][⋮]` y la base E2E Playwright. U3 añade esas piezas mediante las extensiones C5 (`QuickCommandBar.moreRequested`/`moreMenuOpen`, `AgentTerminalHeader.minimizeRequested`/`toggleMaximizeRequested`/`togglePipRequested`/`closeRequested`/`menuRequested` y los campos de `TerminalWindow.extension-state`), sin redefinir los contratos de U2.

## Jerarquía de componentes

```mermaid
flowchart TD
    TV["TerminalViewComponent (/app/terminal)"] --> TW["TerminalWindowComponent"]
    TW --> H["AgentTerminalHeaderComponent"]
    H --> SC["SystemStatusChipComponent"]
    H --> GC["GateChipGroupComponent"]
    H --> RA["ReviewArtifactButtonComponent"]
    TW --> QC["QuickCommandBarComponent"]
    TW --> WN["WaitingNoticeBarComponent"]
    TW --> FB["TerminalFeedbackComponent (U1)"]
    TW --> LM["LauncherMenuComponent (U1)"]
    TW --> XT["TerminalXtermAreaComponent (U1)"]
    TW --> API["TerminalApiClient (U1)"]
    TW --> PS["TerminalPreferencesStore (U1)"]
    TW --> NAV["SelectedDocumentService + Router"]
```

<!-- Respaldo textual: TerminalWindow compone en orden vertical AgentTerminalHeader (que compone SystemStatusChip, GateChipGroup y ReviewArtifactButton), LauncherMenu de U1 cuando está abierto, TerminalFeedback de U1, QuickCommandBar, WaitingNoticeBar y TerminalXtermArea de U1; usa TerminalApiClient y TerminalPreferencesStore de U1 y abre artefactos con SelectedDocumentService + Router. -->

Orden vertical de la ventana en U2 (coincide con `mockups.md` «Estructura de la ventana flotante»): header (2 filas) → barra de comandos rápidos (`QuickCommandBar`) → barra de aviso (`WaitingNoticeBar`, sólo cuando `visible`) → (U3 insertará la barra de búsqueda aquí) → área xterm (`TerminalXtermArea`). Los menús y el diálogo de U3 se superponen.

## Contratos de componentes

Convenciones: todos los componentes son `standalone: true` con `ChangeDetectionStrategy.OnPush` y signals; los inputs son `input()` (con valor por defecto cuando la tabla lo indica) y los outputs `output()`. Los componentes presentacionales no leen `aidlc-state.md`, no llaman a `/api/*` y no acceden a `localStorage`. Los textos visibles, `aria-label`, tooltips y mensajes son los de la tabla de copy exacto de `interaction-spec.md` (resumida abajo).

### `SystemStatusChipComponent` (`app-system-status-chip`)

Chip de estado del sistema con CPU/RAM del ciclo de `GET /api/agent` (contrato C4: `inputs: [loading, metrics]`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `loading` | `boolean` | no | `false` | Muestra `Conectando...` con spinner y `role="status"`/`aria-live="polite"`. |
| `metrics` | `SystemMetricSample \| null` | no | `null` | Muestra de U1: `{ cpuPct, ramPct, collectedAt, available }`. `available=false` o `null` es fallo total; `available=true` con una métrica `null` es parcial (`n/d` sólo en la faltante); ambos números es OK. |

**Estados y texto visible**

| Estado | Condición | Texto visible (ancho amplio) | Texto visible (640–1023 px) | `aria-label` | Tooltip (`aria-describedby` en 640–1023 px) |
|---|---|---|---|---|---|
| `loading` | `loading=true` | `Conectando...` | `Conectando...` | `Conectando con el servidor local` | — |
| `default` | sin carga y ambas métricas numéricas | `CPU {n}%  RAM {n}%` | `CPU {cpu}%` | `Estado del sistema: CPU {n}%, RAM {n}%` | `CPU {cpu}% · RAM {ram}%` |
| `partial` | sin carga, `available=true`, una métrica `null` | `CPU {n}%  RAM n/d` o `CPU n/d  RAM {n}%` | `CPU {cpu}%` (p. ej. `CPU n/d` o `CPU 37%`) | `Estado del sistema: CPU {n}%, RAM no disponible` o `Estado del sistema: CPU no disponible, RAM {n}%` | `CPU {cpu}% · RAM {ram}%` (p. ej. `CPU n/d · RAM 62%`) |
| `error` | `metrics=null` o `metrics.available=false` | `CPU/RAM: No disponible` | `CPU/RAM: No disponible` (sin acortar) | `Estado del sistema no disponible` | `No se pudieron leer las métricas de CPU y RAM.` |

**Responsive y accesibilidad**

- El ancho se mide por el **contenedor de la ventana** (`container queries`/medida del contenedor), nunca por media queries de viewport.
- Ancho amplio (≥1024 px): no interactivo ni enfocable.
- Ancho medio/estrecho (640–1023 px): enfocable con `tabindex="0"`, `aria-describedby` apunta al tooltip visible también con foco (WCAG 2.1 AA 1.4.13), en todos los estados que muestran tooltip (OK, parcial y error total).
- `role="status"` + `aria-live="polite"` durante la carga; en éxito/parcial/error el texto visible no depende sólo del color (icono gauge/estado + texto + borde).

### `GateChipGroupComponent` (`app-gate-chip-group`)

Grupo de chips de Gates pendientes con selección única y estados de sesión/lectura (contrato C4: `inputs: [gates, sessionActive, contextState, gateState, manualMode, selectedGateId]`, `outputs: [select]`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `gates` | `readonly GatePending[]` | sí | `[]` | Gates pendientes de U1 en orden de aparición de `## Stage Progress`; cada uno `{ id, stage, artifactPath, artifactExists }`. |
| `sessionActive` | `boolean` | sí | `false` | Sin sesión activa no se renderizan chips y se muestra `Gate: sin gates` aunque `gates` contenga Gates en disco. |
| `contextState` | `'ok' \| 'no-intent' \| 'unreadable'` | no | `'ok'` | Estado del contexto de U1; con `no-intent` y `gateState='manual'` aplica el estado manual. |
| `gateState` | `'ok' \| 'manual' \| 'unreadable'` | no | `'ok'` | Distingue `ok` (chips/`Gate: sin gates`), `manual` (`Gate no detectado`) y `unreadable` (`Gate: error`). |
| `manualMode` | `boolean` | no | `false` | Derivado en `TerminalWindow`: `gateState === 'manual'` (contrato C4). El estado `gateState === 'unreadable'` se maneja explícitamente por `gateState`, no plegado en `manualMode`. |
| `selectedGateId` | `string \| null` | no | `null` | Selección explícita del operador (señal de `TerminalWindow`); si es `null` o no existe en `gates`, la selección efectiva es el primer Gate de izquierda a derecha (primer elemento de `gates`). |

**Outputs**

| Output | Tipo | Descripción |
|---|---|---|
| `select` | `output<string>()` | Emite el `id`/`stage` del chip activado por el operador (clic, `Enter` o `Espacio`). |

**Estados y render (precedencia)**

1. `loading` del header: no se renderiza `GateChipGroup`; el header muestra `Gate: ...` (ver `AgentTerminalHeaderComponent`).
2. `sessionActive === false` → texto no interactivo `Gate: sin gates` sin chips, aunque `gateState` sea `manual`/`unreadable` o `gates` tenga elementos (FR4.2, AC4.1.2). `aria-label="Sin Gates pendientes"`.
3. `sessionActive === true` y `gateState === 'unreadable'` → texto `Gate: error`, sin chips seleccionables. El detalle accesible completo vive en `WaitingNoticeBar` (`No se pudo leer el estado de Gates (aidlc-state.md).`, `role="status"` + `aria-live="polite"`).
4. `sessionActive === true` y `gateState === 'manual'` → texto `Gate no detectado` (sin chips). `aria-label="No se pudo detectar un Gate claro; modo manual"`.
5. `sessionActive === true`, `gateState === 'ok'`, `gates.length === 0` → texto `Gate: sin gates` (sin chips). `aria-label="Sin Gates pendientes"`.
6. `sessionActive === true`, `gateState === 'ok'`, `gates.length > 0` → un chip `<button type="button">` por Gate, en el orden de `gates`, con texto visible `Gate: {stage}`. **El nombre accesible del chip es su texto visible `Gate: {stage}`** (no se antepone ningún `aria-label` que lo sustituya), de modo que cumple el selector `gate-chip` del contrato C6 (`role=button`, `name: "Gate: {stage}"`) que consume U4; la cadena descriptiva `Gate pendiente: {stage}` de `interaction-spec.md` se expone como `title` (tooltip), no como nombre accesible. El chip seleccionado efectivo lleva `aria-pressed="true"`, icono de check (`fa-check`) y borde marcado (indicador no cromático); los demás `aria-pressed="false"`.

**Selección y teclado**

- Sólo con `sessionActive === true`, `gateState === 'ok'` y `gates.length > 0` los chips son interactivos.
- La selección cambia únicamente con clic, `Enter` o `Espacio` sobre un chip (botón nativo); al activarlo emite `select` con su `id` y el foco permanece en el chip. `Tab`/`Shift+Tab` no cambian la selección: si el foco sale del grupo hacia `[Revisar artefacto]`, la selección efectiva persiste (AC3.2.2, AC3.2.3).
- Selección efectiva derivada: `selectedGateId` si está presente en `gates`; si no, `gates[0].id`. No se emite `select` por cambios de datos ni por defecto: la selección efectiva se calcula para render y para `[Revisar artefacto]`.

### `ReviewArtifactButtonComponent` (`app-review-artifact-button`)

Botón presentacional `[Revisar artefacto]` (contrato C4: `inputs: [gate, sessionActive, contextState, gateState]`, `outputs: [open]`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `gate` | `GatePending \| null` | no | `null` | Gate seleccionado efectivo (lo calcula `AgentTerminalHeader`/`TerminalWindow`); `null` si no hay selección. |
| `sessionActive` | `boolean` | sí | `false` | Sin sesión activa el botón siempre está deshabilitado. |
| `contextState` | `'ok' \| 'no-intent' \| 'unreadable'` | no | `'ok'` | Se conserva por contrato C4; no habilita por sí solo. |
| `gateState` | `'ok' \| 'manual' \| 'unreadable'` | no | `'ok'` | Con `unreadable` aplica el tooltip de error de lectura; con `manual` el de «no hay Gate pendiente». |

**Outputs**

| Output | Tipo | Descripción |
|---|---|---|
| `open` | `output<string>()` | Emite la ruta confinada `artifactPath` del Gate seleccionado cuando el botón está habilitado. No lee archivos, no resuelve ni confina rutas (eso es del backend `/api/file`, dueño del visor). |

**Habilitación (única condición)**

Habilitado si y sólo si: `sessionActive === true` **y** `gateState === 'ok'` **y** `gate !== null` **y** `gate.artifactPath` es cadena no vacía **y** `gate.artifactExists === true` (AC3.3.1, AC3.3.3).

- **Habilitado**: texto visible `Revisar artefacto` (icono `fa-file-lines`), `aria-label="Revisar artefacto de {gate.stage}"`; clic/`Enter`/`Espacio` emiten `open(gate.artifactPath)`.
- **Deshabilitado**: `aria-disabled="true"` **sin** `disabled` nativo (enfocable por teclado), `aria-describedby` apunta al tooltip visible (también con foco); ignora clic/`Enter`/`Espacio`; `aria-label` y tooltip se recalculan al cambiar el Gate seleccionado. Tooltip y nombre accesible exactos según la causa, en este orden:
  1. `gateState === 'unreadable'`: `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).`
  2. `gate` seleccionado con `gateState === 'ok'` pero sin `artifactPath` o con `artifactExists === false`: `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.`
  3. Sin sesión activa, `gateState === 'manual'` o sin Gate seleccionado: `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`

### `AgentTerminalHeaderComponent` (`app-agent-terminal-header`) — extensión de U1

Cabecera fija en dos filas. Conserva la base de U1 (título `h2` `Terminal del agente` con `id="agent-terminal-heading"` y botón `[> Iniciar]` con foco inicial) y la amplía.

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `title` | `string` | no | `'Terminal del agente'` | Texto del `h2` único (referenciado por `aria-labelledby` de la ventana). |
| `sessionActive` | `boolean` | sí | `false` | Propaga a `GateChipGroup` y `ReviewArtifactButton`; sin sesión: `Gate: sin gates`, `[Revisar artefacto]` deshabilitado. |
| `loading` | `boolean` | no | `false` | Alimentado por `sessionState() === 'loading'`: chip `Conectando...`, contexto `Contexto AI-DLC: cargando...`, slot de Gate `Gate: ...`; `[> Iniciar]` con `aria-disabled="true"` (base U1); controles dependientes deshabilitados. |
| `metrics` | `SystemMetricSample \| null` | no | `null` | Se pasa a `SystemStatusChip`. |
| `context` | `AidlcContext \| null` | no | `null` | Contexto AI-DLC de U1. Con `loading=true` se muestra `Contexto AI-DLC: cargando...`; con `contextState='no-intent'` → `Sin intent activo`; con `contextState='unreadable'` o `null` → `Contexto no disponible`; con `contextState='ok'` → `Contexto AI-DLC: intent {intent}` y `Fase: {phase}  Etapa: {stage}` (`n/d` si `phase`/`stage` faltan). Contenedor con `aria-label="Contexto AI-DLC del intent activo"`. |
| `gates` | `readonly GatePending[]` | sí | `[]` | Se pasa a `GateChipGroup`; el header calcula el Gate seleccionado efectivo. |
| `gateState` | `'ok' \| 'manual' \| 'unreadable'` | no | `'ok'` | Se pasa a `GateChipGroup` y `ReviewArtifactButton`. |
| `manualMode` | `boolean` | no | `false` | `gateState === 'manual'` (contrato C4); `gateState === 'unreadable'` se evalúa por separado en `GateChipGroup`/`ReviewArtifactButton`/`QuickCommandBar`. |
| `contextState` | `'ok' \| 'no-intent' \| 'unreadable'` | no | `'ok'` | Derivado de `context.contextState`; se pasa a `GateChipGroup` y `ReviewArtifactButton`. |
| `selectedGateId` | `string \| null` | no | `null` | Selección explícita del operador; el header calcula la selección efectiva (ver `GateChipGroup`) y el `gate` seleccionado para `ReviewArtifactButton`. |

**Outputs**

| Output | Tipo | Descripción |
|---|---|---|
| `startRequested` | `output<void>()` | Base U1: solicita abrir/cerrar el menú `[> Iniciar]`. |
| `gateSelected` | `output<string>()` | Eleva `select` de `GateChipGroup` hacia `TerminalWindow`. |
| `reviewRequested` | `output<string>()` | Eleva `open` de `ReviewArtifactButton` (ruta `artifactPath` del Gate seleccionado) hacia `TerminalWindow`. |

**Estructura y comportamiento**

- **Fila 1**: `[> Iniciar]` (`btn btn-primary`, icono `fa-play`, texto visible `Iniciar`, `aria-label="Iniciar sesión de terminal"`, `aria-haspopup="menu"`, `aria-expanded`), título `h2` `Terminal del agente`, `SystemStatusChip`. (U3 añadirá los controles `[-][#][PiP][x][⋮]` al extremo derecho de esta fila; U2 deja el espacio sin crear esos botones.)
- **Fila 2**: contexto AI-DLC, `GateChipGroup` (o el texto `Gate: ...` mientras `loading=true`), `ReviewArtifactButton`. (U3 añadirá aquí lo que corresponda a estructura de ventana; U2 no crea otros controles.)
- `loading=true`: `SystemStatusChip[loading]=true`; contexto `Contexto AI-DLC: cargando...`; slot de Gate con texto `Gate: ...`; `ReviewArtifactButton` deshabilitado con tooltip `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`; `[> Iniciar]` conserva `aria-disabled="true"` y no emite `startRequested` (base U1).
- Foco: el header expone `focusStartButton()` (base U1) para el foco inicial en `[> Iniciar]`; orden lógico de tabulación: fila 1 (`[> Iniciar]`, chip de estado si es enfocable en 640–1023 px), fila 2 (chips de Gate, `[Revisar artefacto]`). El foco nunca se mueve por cambios de estado; la selección de chip no cambia al tabular.
- Accesibilidad: `<header>` landmark; `h2` único; controles con `aria-label`/tooltip de la tabla de copy; todos los estados con indicador no cromático.

### `QuickCommandBarComponent` (`app-quick-command-bar`)

Barra de comandos rápidos separada del texto del aviso (contrato C4: `inputs: [sessionActive, gatePending, gateState, manualMode, stateError]`, `outputs: [respond, insertToXterm]`; U3 añade la extensión `moreMenuOpen`/`moreRequested` y el botón `[...]`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `sessionActive` | `boolean` | sí | `false` | Sin sesión activa, los cuatro botones quedan deshabilitados (`aria-disabled="true"`, sin `disabled` nativo, enfocables, tooltip `Inicia una sesión para usar este control.`). |
| `gatePending` | `boolean` | no | `false` | `true` cuando hay sesión activa, `gateState='ok'` y al menos un Gate pendiente en el estado real vigente (también si hay una alerta `state-load` de refresco con estado previo retenido). Habilita las respuestas en modo normal. |
| `gateState` | `'ok' \| 'manual' \| 'unreadable'` | no | `'ok'` | Con `unreadable` y sesión activa, las respuestas permanecen habilitadas en modo manual operativo. |
| `manualMode` | `boolean` | no | `false` | `gateState === 'manual'` (contrato C4); mantiene las respuestas habilitadas con `sessionActive=true` (AC4.1.3). |
| `stateError` | `boolean` | no | `false` | Informativo: `true` mientras la alerta `state-load` está activa (fallo de `GET /api/agent`). **No** altera por sí solo la habilitación ni los tooltips: la alerta no borra el estado real previo ni `sessionActive`, de modo que una sesión activa con estado válido conserva la habilitación de sus controles; se usa para el estado visual/`aria-busy` de la barra. Sin estado previo, `sessionActive=false` y aplican las reglas de «sin sesión». |

**Outputs (U2)**

| Output | Tipo | Descripción |
|---|---|---|
| `respond` | `output<string>()` | Emite la etiqueta del comando rápido inmediato: `Approve`, `Looks correct` o `Continue`. |
| `insertToXterm` | `output<string>()` | Emite el prefijo `Request Changes: ` para insertarlo en la línea de entrada de `xterm` sin enviarlo. |

**Contenido y comportamiento**

- Botones en orden: `Approve`, `Request Changes`, `Looks correct`, `Continue`, con etiquetas literales (tokens preservados) y `aria-label`: `Responder: Approve`, `Insertar prefijo Request Changes en la terminal`, `Responder: Looks correct`, `Responder: Continue`.
- Habilitación de respuestas: `sessionActive === true` **y** (`gatePending === true` **o** `manualMode === true` **o** `gateState === 'unreadable'`). En cualquier otro caso: `aria-disabled="true"` sin `disabled` nativo, enfocables, `aria-describedby` al tooltip (`Inicia una sesión para usar este control.` si no hay sesión; `Disponible cuando haya un Gate pendiente.` si hay sesión en modo normal sin Gate), ignoran clic/`Enter`/`Espacio`. `stateError` no interviene en esta condición.
- `Approve`, `Looks correct`, `Continue`: al activarlos emiten `respond(etiqueta)`; botón en estado ocupado breve durante el envío inmediato; el foco permanece en el botón pulsado.
- `Request Changes`: al activarlo emite `insertToXterm('Request Changes: ')`; no envía nada; `TerminalWindow` inserta el prefijo en xterm y mueve el foco a xterm para que el operador complete y pulse `Enter`.
- El botón `[...]` y `MoreCommandsMenu` no se renderizan en U2; la plantilla deja un punto de extensión (contenedor final de la barra) para que U3 añada `[...]`/`moreRequested` según C5 sin cambiar los inputs/outputs de U2.

### `WaitingNoticeBarComponent` (`app-waiting-notice-bar`)

Barra de aviso accesible de espera o modo manual, no interactiva. **Interfaz canónica = contrato C4** (`visible`, `text`, `error`, `mode`, `gateCount`, `gateState`, `manualMode`); es la que rige para U3 y para el `TerminalWindow` final. `interaction-spec.md` describe la UX con `options`/`manual`; `TerminalWindow` los traduce a `text`/`mode`/`manualMode` al componer el aviso.

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `visible` | `boolean` | sí | `false` | Si es `false` no se renderiza (no queda en DOM). `TerminalWindow` lo calcula en `sessionActive && (gatePending \|\| gateState === 'manual' \|\| gateState === 'unreadable')`. |
| `text` | `string` | sí | `''` | Mensaje exacto compuesto por `TerminalWindow.noticeText` con la precedencia de «Render»; si `visible=true` y `text` está vacío no se renderiza contenido. |
| `error` | `boolean` | no | `false` | `true` cuando `gateState === 'unreadable'` (fallo de lectura de `aidlc-state.md`); marca el estado de error de lectura (mismo canal `role="status"` + `aria-live="polite"`, estilo de error no cromático). |
| `mode` | `'normal' \| 'manual'` | no | `'normal'` | `'manual'` cuando `gateState === 'manual'` (Gate no detectado). |
| `gateCount` | `number` | no | `0` | Número de Gates pendientes con estado `ok` y sesión activa; informativo del estado. |
| `gateState` | `'ok' \| 'manual' \| 'unreadable'` | no | `'ok'` | Estado de lectura de Gates de U1. |
| `manualMode` | `boolean` | no | `false` | `gateState === 'manual'` (así lo fija C4; `unreadable` no se pliega en `manualMode`). |

**Outputs:** ninguno.

**Render**

- Región `role="status"` + `aria-live="polite"`, no interactiva; nunca contiene los botones de respuesta (separados en `QuickCommandBar`). Se muestra cuando `visible === true` y `text` no está vacío.
- Precedencia con la que `TerminalWindow.noticeText` compone `text` a partir del estado (mismo orden que C4/`interaction-spec.md`):
  1. `gateState === 'unreadable'` (`error=true`) → `No se pudo leer el estado de Gates (aidlc-state.md).`
  2. `gateState === 'manual'` (`mode='manual'`, `manualMode=true`) → `Modo manual: responde con los comandos rápidos`
  3. `gateState === 'ok'` y `gates.length >= 2` → `El agente espera tu respuesta: {N} Gates pendientes`
  4. `gateState === 'ok'` y `gates.length === 1` → `El agente espera tu respuesta: {opciones.join(' / ')}` con opciones por defecto `['Approve', 'Request Changes']` (`El agente espera tu respuesta: Approve / Request Changes`)
  5. Otro caso (sin sesión o estado `ok` sin Gates) → `visible=false` y `text=''` (no se renderiza).
- En ventana minimizada la región permanece montada en el DOM visualmente oculta con `sr-only` (clase aplicada por `TerminalWindow`; el control de minimizar es de U3) para no perder el anuncio (AC4.1.1, mockups).
- El cambio de texto se anuncia por `aria-live="polite"`; nunca sólo por color (icono/borde + texto).

### `TerminalWindowComponent` (`app-terminal-window`) — extensión de U1

Dueño único de `TerminalUiState` y de los signals de esta extensión. Añade al estado base de U1:

| Signal / miembro | Tipo | Origen / cálculo |
|---|---|---|
| `metrics` | `computed<SystemMetricSample \| null>` | `state()?.metrics ?? null` |
| `context` | `computed<AidlcContext \| null>` | `state()?.context ?? null` |
| `contextState` | `computed<'ok' \| 'no-intent' \| 'unreadable'>` | `context()?.contextState ?? 'unreadable'` |
| `gates` | `computed<readonly GatePending[]>` | `state()?.gates ?? []` |
| `gateState` | `computed<'ok' \| 'manual' \| 'unreadable'>` | `state()?.gateState ?? 'manual'` |
| `manualMode` | `computed<boolean>` | `gateState() === 'manual'` (contrato C4); `unreadable` se evalúa aparte por `gateState`. |
| `selectedGateId` | `signal<string \| null>` | Selección explícita del operador; la setea `selectGate(id)` sólo si `id` existe en `gates()` con `sessionActive` y `gateState='ok'`. |
| `effectiveSelectedGateId` | `computed<string \| null>` | Si `sessionActive && gateState === 'ok'` y hay Gates: `selectedGateId()` si existe en `gates()`, si no `gates()[0].id`; en cualquier otro caso `null`. |
| `selectedGate` | `computed<GatePending \| null>` | `gates().find(g => g.id === effectiveSelectedGateId()) ?? null` |
| `gatePending` | `computed<boolean>` | `sessionActive() && gateState() === 'ok' && gates().length > 0` (estado real vigente, también si hay alerta `state-load` de refresco con estado previo retenido) |
| `loading` | `computed<boolean>` | `sessionState() === 'loading'` |
| `stateError` | `computed<boolean>` | `true` mientras la alerta `state-load` está activa (fallo de `GET /api/agent`); informativo para `QuickCommandBar.aria-busy`/estado visual, no altera la habilitación ni borra el estado previo |
| `waitingVisible` | `computed<boolean>` | `sessionActive() && (gatePending() \|\| gateState() === 'manual' \|\| gateState() === 'unreadable')` |
| `noticeText` | `computed<string>` | Texto exacto de `WaitingNoticeBar` por precedencia: `gateState()==='unreadable'` → `No se pudo leer el estado de Gates (aidlc-state.md).`; `gateState()==='manual'` → `Modo manual: responde con los comandos rápidos`; `gateState()==='ok' && gates().length >= 2` → `El agente espera tu respuesta: {N} Gates pendientes`; `gateState()==='ok' && gates().length === 1` → `El agente espera tu respuesta: {opciones.join(' / ')}` con opciones por defecto `['Approve','Request Changes']`; en otro caso `''`. |
| `noticeMode` | `computed<'normal' \| 'manual'>` | `gateState() === 'manual' ? 'manual' : 'normal'` |
| `noticeError` | `computed<boolean>` | `gateState() === 'unreadable'` |
| `noticeGateCount` | `computed<number>` | `sessionActive() && gateState() === 'ok' ? gates().length : 0` |
| `toast` | `signal<string \| null>` | Confirmaciones breves (`Respuesta enviada: ...`) que consume `TerminalFeedback`. |
| `alert` / `slowNotice` | `signal` de U1 | Se reutilizan para la alerta `state-load` y el aviso de 5 s de U1. |

**Métodos y flujos de U2 en `TerminalWindow`**

| Método | Comportamiento |
|---|---|
| `selectGate(id)` | Valida `sessionActive && gateState==='ok' && gates().some(g => g.id === id)`; si es válido `selectedGateId.set(id)`. No emite eventos ni navega. |
| `openArtifact(path)` | Manejador de `(reviewRequested)`. Comprueba que `path` coincide con `selectedGate()?.artifactPath` de un Gate con `artifactExists===true` y `sessionActive && gateState==='ok'`; normaliza `\`→`/` y recorta; si la ruta vacía/no confinada falla la validación de ruta de documento, muestra alerta inline `Solo se pueden abrir rutas del proyecto.` en `TerminalFeedback`; si es válida llama `selectedDocument.select(path)` y `router.navigate(['/workspace'], { queryParams: { path, returnTo: '/terminal', intent, phase, stage } })`; si la navegación devuelve `false` o falla, muestra alerta inline `No se pudo abrir la ruta indicada.` El artefacto lo lee el visor por su contrato existente `/api/file` (dueño: visor); no se modifica `/api/file`. U2 incluye además el cambio aditivo en `WorkspaceViewComponent.returnToList()` (dueño: la vista de workspace del visor) para que su lista permitida de `returnTo` acepte `/terminal` además de `/pipeline`, `/codekb` e `/intents` y el botón «Volver» regrese a `/app/terminal`; sin ese cambio el valor cae a `/intents`. |
| `sendResponse(label)` | Manejador de `(respond)`. Obtiene el texto literal del catálogo `quick-commands.ts` (misma fuente que la UI: `Approve`, `Looks correct`, `continue` para `Continue`); si no hay `sessionActive` ignora; encola `texto + '\r'` por el mismo pipeline FIFO de entrada de U1 (`api.input`) con callbacks de resultado: éxito → registra el comando en `TerminalPreferencesStore` (historial de U1), fija `toast = 'Respuesta enviada: ' + label` y retira la alerta previa; error → fija la alerta inline `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.` y no registra historial ni borra el texto de xterm. |
| `insertRequestChanges(prefix)` | Manejador de `(insertToXterm)`. Llama `xtermArea()?.insertCommand(prefix)` y `xtermArea()?.focusTerminal()`; no envía, no registra historial, no muestra confirmación hasta el `Enter`. |
| `recordCommand(line)` (U1) | Se amplía: además de registrar historial (U1), si `line` empieza por `Request Changes: ` y tiene texto no blanco tras el prefijo, fija `toast = 'Respuesta enviada: Request Changes'`. |
| `retryStateLoad()` | Rama `state-load`/`metrics-load` del output `retry` de `TerminalFeedback`: repite `GET /api/agent` vía `TerminalApiClient.getState()` (nunca `POST /api/agent/start`); el foco permanece en `Reintentar` mientras la alerta siga visible y, si se cierra, pasa al chip de estado cuando es enfocable (640–1023 px) o a `[> Iniciar]` en ancho amplio. Los problemas de estado se construyen como `TerminalProblem { type: 'state-load', message: 'No se pudo cargar el estado de la terminal.', status }`. |

**Integración con servicios de U1 (API integration points)**

| Frontera | Uso en U2 | Contrato |
|---|---|---|
| `GET /api/agent` vía `TerminalApiClient.getState()` | Carga inicial y re-consulta deduplicada tras SSE `agent`/`change`; alimenta `metrics`, `context`, `gates`, `gateState` y `sessionActive` en el mismo ciclo de estado. Sin endpoint ni polling nuevos. | C1, C2; `AgentState`, `AidlcContext`, `GatePending`, `SystemMetricSample` |
| SSE `agent`/`change` (SharedEventStream, ya en U1) | Sólo señal de re-consulta; no transporta métricas ni contexto. | C2 |
| `POST /api/agent/input` vía el pipeline FIFO existente | Envío inmediato de respuestas rápidas (`respond`) y entrada de xterm (`Request Changes: ` tecleado). | C1 |
| `TerminalFeedback` de U1 | `problem` (alertas inline, incluida la rama `state-load` con `No se pudo cargar el estado de la terminal.`), `slowNotice` (5 s), `toast` (confirmaciones `aria-live="polite"`) y `retry`. U2 amplía de forma aditiva `TerminalErrorType` (`terminal-api.models.ts`) con `'state-load'` y `'metrics-load'` y `TerminalFeedbackComponent.actionLabel()` para devolver `Reintentar` en esos tipos; los tipos base de U1 (`allowlist`, `connection`, `session-start`, `unknown`) se conservan. | C3, C4 (`retry-boundaries`) |
| `TerminalXtermArea` de U1 | `insertCommand(prefix)`/`focusTerminal()` para `Request Changes`; `commandSubmitted` para detectar el envío con Enter; `retry` de xterm reconduce a `retryStateLoad` si el fallo es de estado. | C3 |
| `TerminalPreferencesStore` de U1 | Registro de respuestas rápidas enviadas y del `Request Changes: …` enviado con Enter (historial de 20, más reciente primero). | C3 |
| `SelectedDocumentService` + `Router` (`/workspace`) | Apertura del artefacto del Gate seleccionado; el visor lee por `GET /api/file` (contrato existente del visor, sin cambios). | C3/C4 (integración existente del visor) |
| `WorkspaceViewComponent.returnToList()` (vista de workspace, dueño: visor) | Cambio aditivo mínimo de U2: la lista permitida de `returnTo` acepta `/terminal` además de `/pipeline`, `/codekb` e `/intents` para que «Volver» regrese a `/app/terminal`; sin este cambio `returnTo=/terminal` cae a `/intents`. No se modifica `/api/file`. | Contrato existente del visor (retorno), ampliado de forma aditiva |

**Nuevos errores y reintentos (extensión U2 sobre `TerminalFeedback`)**

- `state-load`: fallo de `GET /api/agent` (carga inicial o re-consulta tras SSE). `TerminalWindow` construye `TerminalProblem { type: 'state-load', message: 'No se pudo cargar el estado de la terminal.', status }` y `TerminalFeedback` lo muestra como alerta inline `role="alert"` con botón `Reintentar` (U2 amplía de forma aditiva `TerminalErrorType` con `'state-load'`/`'metrics-load'` y `TerminalFeedbackComponent.actionLabel()` para devolver `Reintentar` también en esos tipos; dueño del cambio aditivo: U2 sobre los archivos de U1 ya extendidos, sin cambiar los tipos base de U1). `retry` ejecuta `retryStateLoad()` que repite `GET /api/agent`; nunca inicia sesión; foco según `retryStateLoad()`. El estado real anterior (si existía sesión activa) no se borra ni se cierra y los controles conservan su habilitación.
- `metrics-load`: la carga de estado responde pero `metrics` es `null` o `available=false`. No hay alerta bloqueante: el chip muestra `CPU/RAM: No disponible` (o `n/d` en parcial); `metrics-load` existe como tipo/rama de reintento (actionLabel `Reintentar`, `retryStateLoad()`) para cualquier alerta de carga de métricas; el mismo `retryStateLoad()` y los ciclos SSE/`GET /api/agent` refrescan la muestra; nunca inicia sesión.
- Aviso de 5 s (base U1): `La conexión está tardando más de lo esperado.` con `Reintentar` manual; su reintento pertenece a `state-load` cuando la operación en curso es la carga de estado.

## Alineación con los contratos C4 y C5

| Contrato C4 | Dónde vive en este diseño |
|---|---|
| `AgentTerminalHeader.inputs: [loading, metrics, context, gates, sessionActive, gateState, manualMode]` | `AgentTerminalHeaderComponent` (más `title`, `contextState` y `selectedGateId` tomados de `interaction-spec.md`/C4 `GateChipGroup` para la selección). `artifactAvailable` de `interaction-spec.md` se deriva en el header/botón del Gate seleccionado (`artifactPath` + `artifactExists`), sin input duplicado. |
| `AgentTerminalHeader.outputs: [startRequested, gateSelected, reviewRequested]` | Idénticos; `reviewRequested` eleva `ReviewArtifactButton.open` con `artifactPath`. |
| `SystemStatusChip.inputs: [loading, metrics]` | Idénticos; `cpuPct`/`ramPct` del `interaction-spec.md` son campos de `metrics`. |
| `GateChipGroup.inputs: [gates, sessionActive, contextState, gateState, manualMode, selectedGateId]`, `outputs: [select]` | Idénticos. |
| `ReviewArtifactButton.inputs: [gate, sessionActive, contextState, gateState]`, `outputs: [open]` | Idénticos; `open` emite `artifactPath` (cadena). |
| `WaitingNoticeBar.inputs: [visible, text, error, mode, gateCount, gateState, manualMode]` | **Contrato canónico para U3: exactamente estos nombres** (la tabla de props arriba). `interaction-spec.md` describe la UX con `options`/`manual` y `TerminalWindow` la traduce: compone `text` con el copy exacto (`noticeText`), pone `mode='manual'`/`manualMode=true` cuando `gateState === 'manual'`, `error=true` cuando `gateState === 'unreadable'`, `gateCount` sólo con estado `ok` y sesión activa, y usa las opciones por defecto `['Approve','Request Changes']` para el texto de un Gate. `manualMode = (gateState === 'manual')` según C4 (unreadable no se pliega en manualMode). |
| `WaitingNoticeBar.outputs: []` | Sin outputs. |
| `QuickCommandBar.inputs: [sessionActive, gatePending, gateState, manualMode, stateError]`, `outputs: [respond, insertToXterm]` | Idénticos (más `commands`/`requestChangesPrefix` opcionales con los valores por defecto de `interaction-spec.md`); `manualMode = (gateState === 'manual')` y `gateState === 'unreadable'` se evalúa explícitamente en la condición de habilitación; `stateError` es informativo y no deshabilita por sí solo. |
| `QuickCommandBar` extension C5 (`moreMenuOpen`, `moreRequested`, botón `[...]`) | Fuera de U2: U3 añade el botón `[...]`/`moreRequested` y el menú; U2 no lo renderiza ni emite. |
| `AgentTerminalHeader` extension C5 (`pipAvailable`, `pipActive`, `maximized`, `minimized`, outputs de ventana) | Fuera de U2: U3 añade los controles de ventana y sus outputs; U2 no los renderiza. |
| `TerminalFeedback-integration` (U1 lo posee; U2 consume `retry` para `state-load`/`metrics-load`) | `TerminalWindow` conecta `retry` a `retryStateLoad()` para `state-load`/`metrics-load`, conserva las ramas base de U1 y usa `problem`/`slowNotice`/`toast` de `TerminalFeedback`; construye `TerminalProblem { type: 'state-load', message: 'No se pudo cargar el estado de la terminal.', status }` y U2 amplía de forma aditiva `TerminalErrorType` (`terminal-api.models.ts`) y `TerminalFeedbackComponent.actionLabel()` para renderizar `Reintentar` en `state-load`/`metrics-load`. |
| `retry-boundaries`: base U1 `[allowlist, connection, session-start]`; extensión U2 `[state-load, metrics-load]` | Respetado: U2 no redefine los tipos base ni sus acciones; añade `'state-load'` y `'metrics-load'` al union `TerminalErrorType` y el caso `Reintentar` en `TerminalFeedbackComponent.actionLabel()` (cambio aditivo en archivos de U1 que U2 extiende; dueño del cambio: U2, registrado en C4 `u2-extension`), y `state-load`/`metrics-load` repiten `GET /api/agent` y nunca llaman a `POST /api/agent/start`. |
| Contrato C6 (`terminal-e2e-flow`) | `gate-chip`: `role=button`, nombre accesible `Gate: {stage}` (texto visible del chip, sin `aria-label` que lo sustituya) y `aria-pressed="true"` en el seleccionado; `waiting-notice`: `role=status` + `aria-live="polite"` con los textos de la tabla de copy; `quick-command-*`: botones con textos `Approve`/`Looks correct`/`Continue`/`Request Changes` y nombres `Responder: …`/`Insertar prefijo Request Changes en la terminal`; `review-artifact-button`: `role=button`, nombre `Revisar artefacto` (habilitado: `Revisar artefacto de {stage}`). La discrepancia de `interaction-spec.md` sobre el `aria-label` del chip (`Gate pendiente: {stage}`) se resuelve a favor de C6: ese texto se expone como `title`/tooltip descriptivo. |

## Copy exacto relevante (resumen de `interaction-spec.md`)

| Elemento | Texto visible | `aria-label` / tooltip |
|---|---|---|
| Título | `Terminal del agente` | `h2` único referenciado por `aria-labelledby` |
| Botón iniciar | `Iniciar` (icono `fa-play`) | `Iniciar sesión de terminal` |
| Chip CPU/RAM OK (ancho amplio) | `CPU {n}%  RAM {n}%` | `Estado del sistema: CPU {n}%, RAM {n}%` |
| Chip CPU/RAM carga | `Conectando...` | `Conectando con el servidor local`; `role="status"` |
| Chip CPU/RAM error total | `CPU/RAM: No disponible` | `Estado del sistema no disponible`; tooltip `No se pudieron leer las métricas de CPU y RAM.` |
| Chip CPU/RAM parcial | `CPU {n}%  RAM n/d` / `CPU n/d  RAM {n}%` | `Estado del sistema: CPU {n}%, RAM no disponible` / `Estado del sistema: CPU no disponible, RAM {n}%` |
| Chip CPU/RAM compacto (640–1023 px) | OK/parcial `CPU {cpu}%`; error total `CPU/RAM: No disponible` | tooltip `CPU {cpu}% · RAM {ram}%` (OK/parcial) o `No se pudieron leer las métricas de CPU y RAM.` (error total); enfocable con `tabindex="0"` y `aria-describedby` |
| Contexto OK | `Contexto AI-DLC: intent {intent}` / `Fase: {phase}  Etapa: {stage}` | `Contexto AI-DLC del intent activo` |
| Contexto carga / sin intent / ilegible | `Contexto AI-DLC: cargando...` / `Sin intent activo` / `Contexto no disponible` | — |
| Gate chip | `Gate: {stage}` | Nombre accesible = texto visible `Gate: {stage}` (contrato C6; sin `aria-label` que lo sustituya); tooltip `title="Gate pendiente: {stage}"`; `aria-pressed="true"` + check + borde marcado |
| Gate carga / sin gates / manual / error | `Gate: ...` / `Gate: sin gates` / `Gate no detectado` / `Gate: error` | `Sin Gates pendientes` / `No se pudo detectar un Gate claro; modo manual` / `No se pudo leer el estado de Gates (aidlc-state.md).` |
| Revisar artefacto (habilitado) | `Revisar artefacto` | `Revisar artefacto de {stage}` |
| Revisar artefacto deshabilitado | — | `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.` / `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).` / `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.` |
| Comandos rápidos | `Approve`, `Request Changes`, `Looks correct`, `Continue` | `Responder: Approve`, `Insertar prefijo Request Changes en la terminal`, `Responder: Looks correct`, `Responder: Continue` |
| Aviso de espera (1 Gate) | `El agente espera tu respuesta: Approve / Request Changes` | región `role="status"` + `aria-live="polite"` |
| Aviso de espera (2+ Gates) | `El agente espera tu respuesta: {N} Gates pendientes` | región `role="status"` + `aria-live="polite"` |
| Aviso modo manual | `Modo manual: responde con los comandos rápidos` | región `role="status"` + `aria-live="polite"` |
| Aviso error de lectura de Gates | `No se pudo leer el estado de Gates (aidlc-state.md).` | región `role="status"` + `aria-live="polite"` |
| Deshabilitado sin sesión | — | tooltip `Inicia una sesión para usar este control.` (respuestas y `[...]`; `[...]` es de U3) |
| Deshabilitado sin Gate | — | tooltip `Disponible cuando haya un Gate pendiente.` (respuestas) |
| Confirmación de respuesta | `Respuesta enviada: {comando}` (`Approve`, `Looks correct`, `Continue`) / `Respuesta enviada: Request Changes` | `aria-live="polite"` (vía `TerminalFeedback.toast`) |
| Fallo de envío de respuesta | `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.` | inline `role="alert"` |
| Carga de estado fallida | `No se pudo cargar el estado de la terminal.` | inline `role="alert"` + `Reintentar` |

## Validaciones de entrada y confinamiento

- No hay formularios ni campos de captura propios en U2; las entradas del operador son activaciones de botones/chips y la línea de `xterm` (gestionada por U1).
- La ruta del artefacto que abre `[Revisar artefacto]` es el `artifactPath` confinado que entrega `TerminalContextProvider` (U1) y la lectura final la valida `/api/file` (dueño: visor). U2 no resuelve ni confina rutas: comprueba que la ruta sea una cadena no vacía y no vacía la selección del Gate; si la validación de ruta de documento falla, muestra la alerta `Solo se pueden abrir rutas del proyecto.` (sin abrir nada).
- Nunca se muestran JSON crudo, stack traces, tokens ni secretos; los mensajes de error usan el copy exacto en español.

## Accesibilidad y responsive (resumen operativo)

- **WCAG 2.1 AA**: foco visible (≥2 px, contraste 3:1), contraste 4.5:1 texto / 3:1 componentes, estados nunca sólo por color (icono + texto + borde/`aria-pressed`), nombres accesibles dinámicos en todos los controles, `role="status"`/`aria-live="polite"` para aviso y confirmaciones, `role="alert"` para errores inline.
- **Deshabilitados enfocables**: `[Revisar artefacto]`, respuestas rápidas y `[...]` usan `aria-disabled="true"` sin `disabled` nativo, `aria-describedby` al tooltip y ignoran clic/`Enter`/`Espacio`.
- **Teclado**: chips de Gate con clic/`Enter`/`Espacio` (Tab no cambia la selección); botones nativos para respuestas y `[Revisar artefacto]`; sin trampas de foco nuevas en U2.
- **Responsive por contenedor** (nunca media queries de viewport): anchos de ventana amplio ≥1024 px, medio 768–1023 px y estrecho 640–767 px (mínimo 640 px). Fila 2 con `flex-wrap`/scroll horizontal accesible si no cabe; chip CPU/RAM compacto y enfocable en 640–1023 px; header envuelve sin ocultar información; sin layout móvil.

## Supuestos y puntos abiertos

- [assumption] La cabecera conserva el `id="agent-terminal-heading"` del `h2` de U1 (referenciado por `aria-labelledby` de la ventana); `interaction-spec.md` menciona `id="terminal-window-title"` como concepto, pero no se duplican ids y la prueba de accesibilidad de C6 no fija el literal del id.
- [assumption] La barra de comandos rápidos usa las etiquetas de `interaction-spec.md` y, para el texto enviado, los literales del catálogo existente `quick-commands.ts` (`Continue` envía `continue` y se confirma como `Respuesta enviada: Continue`); no se introduce un catálogo nuevo.
- [assumption] `SelectedDocumentService` + `Router` a `/workspace?path=...&returnTo=/terminal` es la integración elegida para abrir el artefacto del Gate (Q1 = A); el visor carga el documento con su contrato existente `/api/file` sin cambios. U2 incluye el cambio aditivo mínimo en `WorkspaceViewComponent.returnToList()` para aceptar `returnTo=/terminal` (hoy solo admite `/pipeline`, `/codekb` e `/intents`) y que «Volver» regrese a `/app/terminal`.
- [assumption] El nombre accesible del chip de Gate es el texto visible `Gate: {stage}` (contrato C6, consumido por U4); `Gate pendiente: {stage}` de `interaction-spec.md` se expone como `title`/tooltip descriptivo, no como `aria-label` que sustituya el nombre.
- [assumption] `WaitingNoticeBar` consume los nombres de entrada del contrato C4 (`visible`, `text`, `error`, `mode`, `gateCount`, `gateState`, `manualMode`) y `manualMode = (gateState === 'manual')` (unreadable no se pliega); `options`/`manual` de `interaction-spec.md` se traducen en `TerminalWindow` a `text`/`mode`/`manualMode`.
- [assumption] `state-load`/`metrics-load` se representan como tipos aditivos de `TerminalProblem` (`TerminalErrorType` amplía el union y `TerminalFeedbackComponent.actionLabel()` devuelve `Reintentar` para ellos); el cambio lo entrega U2 en los archivos de U1 que ya extiende, sin alterar los tipos base `allowlist`/`connection`/`session-start`/`unknown`. La rama `metrics-load` no añade una alerta bloqueante ni un botón propio en el chip: la degradación visible es el propio chip y el reintento de estado (o el siguiente ciclo SSE) vuelve a pedir `GET /api/agent`.
- [assumption] La alerta `state-load` por fallo de refresco con sesión activa no borra el estado ni cambia `sessionActive`: conserva la habilitación de los controles (`stateError` es informativo); `manualMode` es solo `gateState === 'manual'`.
- **Trazabilidad:** el sensor de trazabilidad deriva para U2, además de los AC de US3.1–US3.3, US4.1, US4.2 y la historia compartida US7.1, los AC de US5.1–US5.3 y US7.2–US7.5 (asignados únicamente a U3); se registran todos como `N/A` con destino `u3-window-tools` —y `AC3.1.1` como `N/A` con destino `u1-terminal-skeleton` (backend)— para cubrir todos los IDs derivados sin atribuir a U2 alcance ajeno ni dejar huecos; el resto de `AC3.1.x`–`AC4.2.x` se cubre en `functional-spec.md`/`frontend-components.md`.
