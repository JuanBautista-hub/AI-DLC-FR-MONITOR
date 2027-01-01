# Componentes frontend — Functional Design (u3-window-tools)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U3 `u3-window-tools`, `ui`, L; componentes nuevos y extensiones)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md` (US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (AC5.1.x–AC5.3.x y AC7.1.x–AC7.5.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR5, FR7, NFR1–NFR6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalWindow`, `TerminalSearchBar`, `WindowMenu`, `MoreCommandsMenu`, `ConfirmationDialog`, `AgentTerminalHeader`, `QuickCommandBar`, `TerminalXtermArea`, `TerminalFeedback`, `TerminalApiClient`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C6; C5 es el contrato de extensión de U3 y C3/C4 los contratos base que se consumen sin redefinir)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md`, `mockups.md`, `design-system-mapping.md` y `accessibility-checklist.md` (copy exacto, estados, ARIA, foco y responsive por contenedor)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/functional-design/functional-design-questions.md` (Q1 = A: el PiP muestra una vista espejo en vivo y en solo lectura de la salida de la terminal)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/functional-design/functional-spec.md` (flujos, máquinas de estado y copy exacto de esta unidad)

## Alcance UI de la unidad

U3 construye las herramientas de la terminal y completa la estructura de la ventana flotante sobre la base Angular standalone + signals de U1 (`TerminalWindow`, `AgentTerminalHeader` base, `TerminalXtermArea`, `TerminalFeedback`, `LauncherMenu`, `TerminalApiClient`, `TerminalPreferencesStore`, `ConfirmationDialogComponent`) y U2 (`GateChipGroup`, `ReviewArtifactButton`, `SystemStatusChip`, `WaitingNoticeBar`, `QuickCommandBar`, header enriquecido):

- **Componentes nuevos presentacionales** (sin inyectar servicios de negocio; `input()`/`output()` y estado derivado; `ChangeDetectionStrategy.OnPush`):
  - `TerminalSearchBarComponent` (`app-terminal-search-bar`)
  - `WindowMenuComponent` (`app-window-menu`)
  - `MoreCommandsMenuComponent` (`app-more-commands-menu`)
- **Componentes existentes ampliados**:
  - `ConfirmationDialogComponent` (`app-confirmation-dialog`, `src/app/shared/confirmation-dialog/confirmation-dialog.component.ts`): se amplía con `cancelLabel` y `errorMessage` y foco accesible; no se crea un diálogo paralelo.
  - `AgentTerminalHeaderComponent` (`app-agent-terminal-header`): añade los controles de ventana `[-][#][PiP][x][⋮]`, la barra compacta de minimizado y las salidas de extensión de C5.
  - `QuickCommandBarComponent` (`app-quick-command-bar`): añade el botón `[...]` (`Más comandos`), su estado deshabilitado/tooltip y las salidas/entradas de extensión de C5.
  - `TerminalXtermAreaComponent` (`app-terminal-xterm-area`): añade búsqueda/resaltado/contador, enlaces de rutas confinadas, exportación de buffer, copia de selección y limpieza, con los eventos de C5.
  - `TerminalWindowComponent` (`app-terminal-window`): dueño de `TerminalUiState` y de la orquestación completa de búsqueda, menús, diálogo, detener/cerrar, PiP, minimizado/maximizado y foco.
  - `TerminalViewComponent` (`src/app/terminal/terminal-view/terminal-view.component.ts`): cambio aditivo mínimo para que, al ocultarse la ventana por `[x]`, el foco pase al botón `agent-terminal-toggle` (`data-testid="agent-terminal-toggle"`, `aria-controls="agent-terminal-panel"`, `aria-expanded` ya enlazado a `showAgentTerminal()`) y la ventana se reabra desde ese botón con foco inicial en `[> Iniciar]`. No se cambia el contrato del botón ni la ruta `/app/terminal`.
- **Detalle interno de `TerminalWindow`**: la ventana Document Picture-in-Picture y su espejo de solo lectura (Q1 = A) se implementan como detalle interno de `TerminalWindow` (o un helper puro `terminal-pip` sin contrato entre unidades); no requiere componente público nuevo en el catálogo.

**Fuera de U3 (no se construye aquí):** la base E2E Playwright (U4), la allowlist y sesión PTY (U1), el contenido de CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`, aviso y respuestas rápidas (U2, que se conservan), y cualquier cambio en `server/`, `/api/file`, `/api/agent*`, `package.json` de dependencias de ejecución no aprobadas en NFR Requirements, configuración de Karma/Cucumber/Prettier/ESLint o `.github/workflows/ci.yml`. Tampoco se accede directamente a `localStorage`: el historial y el último lanzador se leen/escriben con `TerminalPreferencesStore` (U1).

## Jerarquía de componentes

```mermaid
flowchart TD
    TV["TerminalViewComponent (/app/terminal)"] --> TW["TerminalWindowComponent"]
    TW --> AH["AgentTerminalHeaderComponent (extendido)"]
    TW --> QC["QuickCommandBarComponent (extendido)"]
    TW --> WN["WaitingNoticeBarComponent (U2)"]
    TW --> TS["TerminalSearchBarComponent (nuevo)"]
    TW --> FB["TerminalFeedbackComponent (U1)"]
    TW --> LM["LauncherMenuComponent (U1)"]
    TW --> XT["TerminalXtermAreaComponent (extendido)"]
    TW --> WM["WindowMenuComponent (nuevo)"]
    TW --> MM["MoreCommandsMenuComponent (nuevo)"]
    TW --> CD["ConfirmationDialogComponent (ampliado)"]
    TW --> API["TerminalApiClient (U1)"]
    TW --> PS["TerminalPreferencesStore (U1)"]
    TW --> NAV["SelectedDocumentService + Router"]
    TW --> PIP["Ventana Document PiP + espejo de solo lectura (detalle interno)"]
    AH --> SC["SystemStatusChipComponent (U2)"]
    AH --> GC["GateChipGroupComponent (U2)"]
    AH --> RA["ReviewArtifactButtonComponent (U2)"]
    TV --> TOGGLE["agent-terminal-toggle (botón robot existente)"]
```

<!-- Respaldo textual: TerminalViewComponent aloja TerminalWindowComponent y el botón agent-terminal-toggle. TerminalWindow compone, en orden vertical, AgentTerminalHeaderComponent (que compone SystemStatusChip, GateChipGroup y ReviewArtifactButton de U2), LauncherMenu (U1) cuando está abierto, TerminalFeedback (U1), QuickCommandBar (extendido), WaitingNoticeBar (U2), TerminalSearchBar (nuevo, cuando searchOpen), TerminalXtermArea (extendido); superpone WindowMenu (nuevo), MoreCommandsMenu (nuevo) y ConfirmationDialog (ampliado); usa TerminalApiClient y TerminalPreferencesStore de U1, abre rutas con SelectedDocumentService + Router y mantiene la ventana PiP como detalle interno. -->

Orden vertical de la ventana (coincide con `mockups.md`): header (2 filas; en minimizado, barra compacta) → `LauncherMenu` (si abierto) → `TerminalFeedback` → `QuickCommandBar` → `WaitingNoticeBar` (si visible) → `TerminalSearchBar` (si `searchOpen`) → `TerminalXtermArea`. `WindowMenu` se superpone junto a `[⋮]`; `MoreCommandsMenu` junto a `[...]`; `ConfirmationDialog` es modal sobre la ventana; la ventana PiP es independiente de la ventana principal.

## Contratos de componentes

Convenciones: componentes `standalone: true` con `ChangeDetectionStrategy.OnPush` y signals; inputs `input()` (con default cuando la tabla lo indica), outputs `output()`. Los componentes presentacionales no leen `aidlc-state.md`, no llaman a `/api/*` y no acceden a `localStorage`. Las etiquetas, tooltips, textos visibles y mensajes exactos son los de la tabla de copy de `functional-spec.md` (resumida en este documento en cada componente). Los controles deshabilitados con tooltip usan `aria-disabled="true"` sin atributo `disabled` nativo, son enfocables y exponen su explicación mediante `aria-describedby` a un tooltip visible también con foco; ignoran clic, `Enter` y `Espacio`.

### `TerminalSearchBarComponent` (`app-terminal-search-bar`)

Barra de búsqueda presentacional (contrato C5: `inputs: [resultCount, currentIndex, errorMessage]` más `open`/`query` de `interaction-spec.md`; `outputs: [search, next, previous, close]`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `open` | `boolean` | no | `false` | Visibilidad de la barra; cuando pasa a `true`, enfoca el campo de búsqueda. |
| `query` | `string` | no | `''` | Término de búsqueda actual (controlado por `TerminalWindow`). |
| `resultCount` | `number` | no | `0` | Número de coincidencias (`≥ 0`). |
| `currentIndex` | `number \| null` | no | `null` | Coincidencia activa 1-based, o `null` si no hay resultados o hay error. |
| `errorMessage` | `string \| null` | no | `null` | Si es una cadena no vacía, activa el estado de error y muestra ese mensaje (por defecto `No se pudo inicializar la búsqueda en la terminal.`); `null`/vacío = sin error. |

| Output | Tipo | Descripción |
|---|---|---|
| `search` | `output<string>()` | Emite el término al escribir en el campo. |
| `next` | `output<void>()` | Emite al pulsar `Siguiente` o `Enter` en el campo. |
| `previous` | `output<void>()` | Emite al pulsar `Anterior` o `Shift+Enter` en el campo. |
| `close` | `output<void>()` | Emite al pulsar `Cerrar búsqueda` o `Escape`. |

**Render y accesibilidad**

- `role="search"`; etiqueta visible `Buscar` con `for="terminal-search-input"` asociada al campo (`id="terminal-search-input"`, `aria-label="Buscar en la salida de la terminal"`, placeholder `Buscar en la salida...`).
- Botones visibles `Anterior` (`aria-label="Coincidencia anterior"`) y `Siguiente` (`aria-label="Coincidencia siguiente"`), y botón de cierre `fa-xmark` (`aria-label="Cerrar búsqueda"`).
- Contador en región `aria-live="polite"`: `{i} de {N}` cuando `resultCount > 0` y `currentIndex` válido (p. ej. `1 de 3`); `0 resultados` cuando no hay error y `resultCount === 0` con término no vacío; no muestra contador cuando `query` está vacío. El estado de error (`errorMessage` no vacío) se renderiza en `role="status"` + `aria-live="polite"` con el mensaje exacto, y tiene precedencia sobre el contador (`0 resultados` no se muestra junto al error).
- Teclado: `Escape` en cualquier punto de la barra emite `close` sin propagarse; `Enter` emite `next` y `Shift+Enter` emite `previous`; `Siguiente`/`Anterior` también emiten `next`/`previous`. El foco al abrir entra en el campo; al cerrar, `TerminalWindow` devuelve el foco a `xterm`.
- La barra nunca ofrece `Exportar buffer` ni acciones del menú de ventana.

### `WindowMenuComponent` (`app-window-menu`)

Menú desplegable de ventana `role="menu"` (contrato C5: `inputs: [sessionActive, disabledReason]`; `outputs: [search, export, copy, clear, stop]`; `open` de `interaction-spec.md`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `open` | `boolean` | no | `false` | Visibilidad del menú; al abrir, enfoca el primer ítem. |
| `sessionActive` | `boolean` | sí | `false` | Habilita las acciones que requieren sesión. |
| `disabledReason` | `string \| null` | no | `null` | Tooltip opcional para las acciones deshabilitadas por falta de sesión; si es `null`, usa `Inicia una sesión para usar este control.`. `Buscar en la terminal` usa siempre su tooltip específico `Inicia una sesión para buscar en la salida.`. |

| Output | Tipo | Descripción |
|---|---|---|
| `search` | `output<void>()` | Acción `Buscar en la terminal`; abre la barra de búsqueda y enfoca su campo. |
| `export` | `output<void>()` | Acción `Exportar buffer`. |
| `copy` | `output<void>()` | Acción `Copiar selección`. |
| `clear` | `output<void>()` | Acción `Limpiar terminal`. |
| `stop` | `output<void>()` | Acción `Detener sesión`; abre el diálogo de confirmación. |

**Contenido, estados y accesibilidad**

- `role="menu"` con `aria-label="Menú de ventana"`; ítems `role="menuitem"` en orden: `Exportar buffer`, `Copiar selección`, `Limpiar terminal`, `Buscar en la terminal` (tooltip/atajo `Ctrl+F`), `Detener sesión`. Iconos decorativos con `aria-hidden="true"`.
- Con `sessionActive = false`: `Exportar buffer`, `Copiar selección`, `Limpiar terminal` y `Detener sesión` con `aria-disabled="true"` sin `disabled` nativo, enfocables, tooltip vía `aria-describedby`; `Buscar en la terminal` con `aria-disabled="true"` y su tooltip específico; las activaciones de ítems deshabilitados se ignoran (no emiten output).
- Con `sessionActive = true`: los cinco ítems habilitados.
- Teclado: `ArrowDown`/`ArrowUp` mueven el foco entre ítems con salto circular; `Home`/`End` opcionales; `Enter`/`Espacio` activan el ítem enfocado si está habilitado y emiten su output; `Escape` emite `close` (o el `TerminalWindow` cierra el menú) y devuelve el foco a `[⋮]`. El menú no renderiza el botón `[⋮]` ni emite `toggle` (el disparador pertenece a `AgentTerminalHeader`; `TerminalWindow` controla `open`).
- Para el cierre con `Escape`, el componente emite un output adicional `close` (adición compatible con las salidas de C5 `search`/`export`/`copy`/`clear`/`stop`) o `TerminalWindow` captura `Escape` en el menú; el contrato observable es el mismo: `Escape` cierra el menú y devuelve el foco a `[⋮]`, y seleccionar una acción cierra el menú y devuelve el foco a `[⋮]` (salvo `Buscar`, que enfoca el campo de búsqueda, y `Detener sesión`, que abre el diálogo con foco en `Cancelar`).

### `MoreCommandsMenuComponent` (`app-more-commands-menu`)

Menú desplegable Más comandos (contrato C5: `inputs: [open, commands]`, más `sessionActive` de `interaction-spec.md`; `outputs: [run, close]`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `open` | `boolean` | no | `false` | Visibilidad del menú; con `sessionActive = false` no se renderiza ni abre aunque `open` sea `true`. |
| `commands` | `readonly string[]` | no | `['Done', 'Go', 'aidlc --doctor', '/aidlc --status', '/aidlc --version', 'Park']` | Etiquetas visibles de los comandos; se resuelven contra `quick-commands.ts` por `label` para obtener el texto ejecutable (`text`: `Done`→`done`, `Go`→`go`, `aidlc --doctor`→`aidlc --doctor`, `/aidlc --status`→`/aidlc --status`, `/aidlc --version`→`/aidlc --version`, `Park`→`/aidlc park`); una etiqueta desconocida se envía tal cual. |
| `sessionActive` | `boolean` | sí | `false` | Si es `false`, el menú no se renderiza ni ejecuta comandos (el botón `[...]` y su estado deshabilitado pertenecen a `QuickCommandBar`). |

| Output | Tipo | Descripción |
|---|---|---|
| `run` | `output<string>()` | Emite el texto ejecutable del comando seleccionado (`done`, `go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `/aidlc park`, o la etiqueta desconocida) para enviarlo de inmediato a la sesión activa y cerrar el menú. |
| `close` | `output<void>()` | Emite al cerrar por `Escape` (o cierre solicitado) para que `TerminalWindow` ponga `moreCommandsMenuOpen = false` y devuelva el foco a `[...]`. |

**Render, teclado y accesibilidad**

- `role="menu"` con `aria-label="Más comandos"`; ítems `role="menuitem"` con texto visible literal y `aria-label="Enviar comando a la terminal: {etiqueta visible}"` (p. ej. `Enviar comando a la terminal: Done`).
- Teclado: al abrir, foco en el primer ítem; `ArrowDown`/`ArrowUp` con salto circular; `Enter`/`Espacio` activan el ítem enfocado, emiten `run(texto)` y cierran; `Escape` emite `close` y no ejecuta nada.
- El componente no renderiza el botón `[...]` (dueño: `QuickCommandBar`) ni abre `WindowMenu`.
- Activación por clic: mismo efecto que `Enter`/`Espacio` (emite `run` con el texto ejecutable y cierra).

### `ConfirmationDialogComponent` (`app-confirmation-dialog`, ampliado)

Diálogo modal reutilizado (contrato C5: `inputs: [title, message, confirmLabel, cancelLabel, errorMessage]`, `outputs: [confirmed, cancelled]`). Se amplía el componente existente `src/app/shared/confirmation-dialog/confirmation-dialog.component.ts` sin romper sus usos actuales (p. ej. el diálogo «Cambiar espacio de trabajo» de `TerminalViewComponent`).

| Prop | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `title` | `string` | sí | `''` | Título visible y `aria-labelledby` (`confirmation-title`). |
| `message` | `string` | sí | `''` | Mensaje visible y `aria-describedby` (`confirmation-message`). |
| `confirmLabel` | `string` | sí | `'Confirmar'` | Etiqueta del botón primario (`Detener sesión` o `Cerrar y detener`). |
| `cancelLabel` | `string` | no | `'Cancelar'` | Etiqueta del botón secundario. |
| `errorMessage` | `string` | no | `''` | Si no está vacío, se renderiza dentro del diálogo en `role="alert"` (p. ej. `No se pudo detener la sesión. La sesión sigue activa.`). |

| Output | Tipo | Descripción |
|---|---|---|
| `confirmed` | `output<void>()` | Emite al pulsar el botón primario (`confirmLabel`). |
| `cancelled` | `output<void>()` | Emite al pulsar `cancelLabel` o `Escape`/evento `cancel` del `<dialog>`. |

**Comportamiento y accesibilidad**

- `<dialog>` nativo con `role="dialog"`, `aria-modal="true"`, `aria-labelledby` al título y `aria-describedby` al mensaje; foco atrapado por el modal nativo; foco inicial en `Cancelar`.
- `Escape` dispara `cancelDialog` (preventDefault del `cancel` nativo) y emite `cancelled`; `Enter` activa el botón enfocado. El botón primario conserva `data-testid="confirmation-confirm"`.
- Cuando `errorMessage` no está vacío, el diálogo permanece abierto y `TerminalWindow` coloca el foco en el botón primario de confirmación (p. ej. mediante un método público `focusConfirm()` del componente o consulta al botón `confirmation-confirm`), que sigue habilitado y pulsable para reintentar; `Escape`/`Cancelar` siguen disponibles.
- El componente no conoce el origen (`menu`/`close`) ni llama a la API; `TerminalWindow` decide título/mensaje/etiquetas/error y qué hacer al confirmar o cancelar. El foco de retorno al disparador (`[⋮]`, `[x]`) o al botón `agent-terminal-toggle` lo gestiona `TerminalWindow`/`TerminalViewComponent`.

### `AgentTerminalHeaderComponent` (`app-agent-terminal-header`, extendido)

Extiende el header de U2 con los controles de ventana y la barra compacta de minimizado (contrato C5: `extension-inputs: [pipAvailable, pipActive, maximized, minimized]`, más `windowMenuOpen` para `aria-expanded`; `extension-outputs: [minimizeRequested, toggleMaximizeRequested, togglePipRequested, closeRequested, menuRequested]`). Conserva intactos los inputs/outputs de U2 (`loading`, `sessionActive`, `menuOpen`, `metrics`, `context`, `contextState`, `gates`, `gateState`, `manualMode`, `selectedGateId`, `widthClass`, `title`, `startRequested`, `gateSelected`, `reviewRequested`).

| Prop (extensión) | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `minimized` | `boolean` | no | `false` | Muestra la barra compacta: título, chip CPU/RAM y chip/indicador compacto de Gate, control `[^]`; oculta `[> Iniciar]`, fila 2 y controles de ventana restantes. |
| `maximized` | `boolean` | no | `false` | Cambia el glifo/etiqueta de `[#]`/`[<>]` (`Maximizar ventana` ↔ `Restaurar tamaño`). |
| `pipAvailable` | `boolean` | no | `false` | Si es `false`, `[PiP]` deshabilitado con tooltip de no soportado; si es `true`, operativo según `pipActive`. |
| `pipActive` | `boolean` | no | `false` | Estado activo de PiP: `aria-pressed`, etiqueta, title e icono. |
| `windowMenuOpen` | `boolean` | no | `false` | `aria-expanded` de `[⋮]` y estado visual del disparador del menú de ventana. |

| Output (extensión) | Tipo | Descripción |
|---|---|---|
| `minimizeRequested` | `output<void>()` | Emitido por `[-]` (minimizar) o `[^]` (restaurar); `TerminalWindow` decide alternar `minimized`. |
| `toggleMaximizeRequested` | `output<void>()` | Emitido por `[#]`/`[<>]`. |
| `togglePipRequested` | `output<void>()` | Emitido por `[PiP]` cuando está disponible y habilitado. |
| `closeRequested` | `output<void>()` | Emitido por `[x]`; `TerminalWindow` decide confirmar u ocultar. |
| `menuRequested` | `output<void>()` | Emitido por `[⋮]` para abrir/cerrar `WindowMenu`. |

**Controles añadidos en la fila 1 (estado normal/maximizado)**

- Después del chip CPU/RAM, los controles reales (botones nativos enfocables, fuera de contenedores `aria-hidden`; se elimina el contenedor vacío `agent-terminal-header-controls-slot` con `aria-hidden="true"`):
  - `[-]` / `[^]`: en estado normal `aria-label="Minimizar ventana"`, `title="Minimizar ventana"`, icono `fa-chevron-down`, emite `minimizeRequested`; en estado minimizado el control visible es `[^]` con `aria-label="Restaurar ventana"`, `title="Restaurar ventana"`, icono `fa-chevron-up`, emite `minimizeRequested`.
  - `[#]` / `[<>]`: `aria-label`/`title` `Maximizar ventana` con icono `fa-expand` cuando `maximized=false`; `Restaurar tamaño` con icono `fa-compress` cuando `maximized=true`; emite `toggleMaximizeRequested`.
  - `[PiP]`: disponible inactivo: `aria-pressed="false"`, `aria-label`/`title` `Abrir en Picture-in-Picture`, icono `fa-clone`; activo: `aria-pressed="true"`, `aria-label`/`title` `Cerrar Picture-in-Picture`, icono `fa-window-restore`; no soportado: `aria-disabled="true"` sin `disabled` nativo, enfocable, `aria-describedby` a tooltip `Picture-in-Picture no está disponible en este navegador.`, ignora activación; emite `togglePipRequested` solo si `pipAvailable && !aria-disabled`.
  - `[x]`: `aria-label="Cerrar ventana"`, `title="Cerrar ventana"`, icono `fa-xmark`; emite `closeRequested`.
  - `[⋮]`: `aria-label="Menú de ventana"`, `title="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded` = `windowMenuOpen`, icono `fa-ellipsis-vertical`; emite `menuRequested`.
- Los controles se mantienen con `loading`/sin sesión; `[> Iniciar]` conserva su `aria-disabled` de carga de U2.

**Estado minimizado (barra compacta)**

- La cabecera renderiza solo la barra compacta: icono de robot + `h2` `Terminal del agente` (único `h2#agent-terminal-heading`), chip CPU/RAM (`app-system-status-chip` con los mismos estados y `widthClass`), indicador compacto de Gate (texto no interactivo; ver regla de texto en `functional-spec.md` F2) y `[^]` (`Restaurar ventana`). No se muestran `[> Iniciar]`, la fila 2 (`contexto`, `GateChipGroup`, `ReviewArtifactButton`) ni los botones `[-][#][PiP][x][⋮]`.
- El indicador compacto de Gate deriva de `gates`, `sessionActive`, `gateState` y `manualMode`: sin sesión siempre `Gate: sin gates`; con sesión y `gateState='ok'`: 0 Gates `Gate: sin gates`, 1 `Gate: {stage}`, 2+ `Gate: {N} pendientes`; `manual` → `Gate: no detectado`; `unreadable` → `Gate: error`. No usa chips interactivos ni `aria-pressed`.
- `focusStartButton()` de U2 ya no debe enfocar un botón oculto cuando está minimizado; `TerminalWindow` no llama a `focusStartButton()` en minimizado (el foco va a `[^]`). Se mantiene `focusStatusChip()` para el foco tras recuperación de estado de U2.

### `QuickCommandBarComponent` (`app-quick-command-bar`, extendido)

Extiende la barra de U2 con el botón `[...]` (contrato C5: `extension-inputs: [moreMenuOpen]`; `extension-outputs: [moreRequested]`). Conserva los inputs/outputs de U2 (`sessionActive`, `gatePending`, `gateState`, `manualMode`, `stateError`, `commands`, `requestChangesPrefix`, `respond`, `insertToXterm`).

| Prop (extensión) | Tipo | Obligatorio | Default | Descripción |
|---|---|---|---|---|
| `moreMenuOpen` | `boolean` | no | `false` | `aria-expanded` del botón `[...]` y estado visual del disparador. |

| Output (extensión) | Tipo | Descripción |
|---|---|---|
| `moreRequested` | `output<void>()` | Emitido al activar `[...]` cuando está habilitado (con `sessionActive = true`). |

**Botón `[...]`**

- Se renderiza al final de la barra, fuera de cualquier contenedor `aria-hidden` (se elimina el `span[data-testid="quick-command-bar-extra"][aria-hidden="true"]` o pasa a ser un contenedor accesible sin `aria-hidden`): botón nativo con icono `fa-ellipsis`, `aria-label="Más comandos"`, `title="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded` = `moreMenuOpen`.
- Habilitación: con `sessionActive = false`, `aria-disabled="true"` sin `disabled` nativo, enfocable, tooltip `Inicia una sesión para usar este control.` vía `aria-describedby` (mismo patrón que los botones deshabilitados de U2), ignora clic/`Enter`/`Espacio` y no emite `moreRequested`. Con `sessionActive = true` está siempre habilitado (aunque no haya Gate pendiente) y emite `moreRequested` al activarse.
- Los cuatro botones de respuesta y sus reglas de U2 no cambian; `stateError` sigue siendo informativo.

### `TerminalXtermAreaComponent` (`app-terminal-xterm-area`, extendido)

Extiende el área xterm de U1 con búsqueda, enlaces de rutas, exportación, copia y limpieza (contrato C5). Conserva `state`, `sessionActive`, `buffer`, `projectRoot`, `retry`, `commandSubmitted`, `terminalInput`, `resized` y los métodos públicos `dimensions()`, `writeOutput()`, `insertCommand()`, `focusTerminal()`, `handleInput()` de U1.

**Superficie de comandos de C5**

C5 declara sobre `TerminalXtermArea`: `inputs: [projectRoot, search, next, previous, close, export, copy, clear, dispatch]` y `outputs: [searchStateChange, actionResult, pathOpen, commandSubmitted, retry]`. En Angular, `TerminalWindow` reenvía los comandos mediante `viewChild`/métodos públicos equivalentes (o inputs de comando one-shot que se consumen al cambiar); la semántica y los nombres de C5 se conservan:

| Comando / entrada | Semántica |
|---|---|
| `projectRoot` | Ruta raíz del proyecto (ya recibida de U1/U2) para confinar rutas clicables; `null` o vacío ⇒ no se presentan enlaces de ruta. |
| `search` (aplica término) | Aplica el término de búsqueda en `xterm` (viewport + scrollback; literal, sin regex, sin distinguir mayúsculas/minúsculas), resalta coincidencias, fija la activa en la primera y emite `searchStateChange`. Término vacío ⇒ limpia resaltado y emite `{resultCount: 0, currentIndex: null, errorMessage: null}`. |
| `next` | Avanza a la siguiente coincidencia con salto circular y emite `searchStateChange`; sin coincidencias no cambia nada (emite el estado actual). |
| `previous` | Retrocede a la coincidencia anterior con salto circular y emite `searchStateChange`; sin coincidencias no cambia nada. |
| `close` | Limpia resaltado y estado de búsqueda interno, enfoca `xterm` y emite `searchStateChange` con `{resultCount: 0, currentIndex: null, errorMessage: null}`. |
| `export` | Serializa el buffer actual de `xterm` (texto plano, saltos de línea, viewport y scrollback) y dispara la descarga `.txt`; emite `actionResult` con `kind: 'export'` y `status: 'success'` o `'error'`. |
| `copy` | Obtiene la selección actual de `xterm` y la copia con `navigator.clipboard.writeText`; emite `actionResult` con `kind: 'copy'` y `status: 'success'`, `'no-selection'` o `'error'` (`message` opcional). |
| `clear` | Borra la vista visible y el scrollback de `xterm` manteniendo la sesión PTY activa e intacta y el buffer de estado sincronizado (el siguiente estado no repinta lo limpiado); emite `actionResult` con `kind: 'clear'` y `status: 'success'` (o `'error'` si no puede ejecutarse). |
| `dispatch` | Punto único opcional para despachar comandos de herramientas (`export`/`copy`/`clear`) desde `TerminalWindow`; su semántica es la suma de las filas anteriores y no cambia los outputs. |

| Output | Tipo | Descripción |
|---|---|---|
| `searchStateChange` | `output<{ resultCount: number; currentIndex: number \| null; errorMessage: string \| null }>()` | Emitido tras cada búsqueda, `next`/`previous`, `close` o fallo de inicialización/ejecución de la búsqueda. En fallo: `resultCount: 0`, `currentIndex: null`, `errorMessage: 'No se pudo inicializar la búsqueda en la terminal.'`. |
| `actionResult` | `output<{ kind: 'export' \| 'copy' \| 'clear'; status: 'success' \| 'error' \| 'no-selection'; message: string \| null }>()` | Resultado de cada acción de herramientas despachada desde `WindowMenu`, para que `TerminalWindow` lo traduzca a confirmación o alerta. |
| `pathOpen` | `output<string>()` | Emitido al activar un enlace de ruta confinado al proyecto, con la ruta normalizada relativa al proyecto (separadores `/`). |
| `commandSubmitted` | `output<string>()` (U1) | Se conserva: línea enviada con `Enter` en `xterm` (solo no vacía), para el historial y la confirmación de `Request Changes` de U2. |
| `retry` | `output<void>()` (U1) | Se conserva para el reintento del estado de error de sesión. |

**Búsqueda y resaltado**

- Aplica búsqueda y resaltado sobre la instancia de `xterm` (`Terminal`), sin detener el PTY ni tocar el servidor; el contador es 1-based (`currentIndex` = 1 para la primera coincidencia; `null` si no hay). Al no haber coincidencias, `resultCount = 0`, `currentIndex = null`, sin resaltado.
- La inicialización/ejecución de la búsqueda se protege con manejo de errores: cualquier excepción o falta del mecanismo de búsqueda produce `searchStateChange` con `resultCount: 0`, `currentIndex: null`, `errorMessage: 'No se pudo inicializar la búsqueda en la terminal.'` (AC5.1.2/NFR4) sin romper la sesión.
- Al cambiar el estado de `xterm` a no activo (`idle`/`error`/`loading`) se limpia cualquier resaltado y estado de búsqueda.

**Rutas clicables**

- Con `projectRoot` no vacío, detecta candidatos de ruta de archivo en las líneas de salida y presenta como enlaces enfocables/clicables solo los confinados al proyecto (normaliza `\`→`/`, rechaza rutas absolutas fuera de `projectRoot`, escapes `..` y URLs/esquemas externos). Los candidatos fuera del proyecto no son activables.
- Los enlaces se registran en `xterm` (proveedor de enlaces/proveedor de rutas o mecanismo equivalente de `@xterm/xterm`), con foco visible/contraste AA y activación por clic o `Enter`/`Espacio`; al activarse emiten `pathOpen` con la ruta normalizada relativa al proyecto (p. ej. `src/app/foo.ts`). No abren archivos ni validan `/api/file` por sí mismos.
- Al liberar/destruir el área se limpian los proveedores/enlaces y la búsqueda; la sesión PTY no se detiene por desmontar (comportamiento U1).

**Acciones de herramientas**

- `export`: nombre de archivo `.txt` único con marca de tiempo (p. ej. `terminal-buffer-<AAAAMMDD-HHmmss>.txt`), tipo `text/plain;charset=utf-8`, descarga mediante Blob + enlace temporal; cualquier error o bloqueo de descarga se captura y emite `actionResult` `{kind: 'export', status: 'error'}`.
- `copy`: `getSelection()`; selección vacía o solo espacios ⇒ `no-selection`; si `navigator.clipboard?.writeText` no existe o rechaza/falla ⇒ `error`; éxito ⇒ `success`.
- `clear`: borra la vista visible y el scrollback de `xterm` (`clear`/secuencias de limpieza de xterm o API equivalente que deje vacía el área y el scrollback) y sincroniza el último buffer escrito para que un refresco de estado no vuelva a pintar lo limpiado; mantiene la sesión PTY activa y no emite `retry` ni cambia `state`/`sessionActive`; éxito ⇒ `actionResult` `{kind: 'clear', status: 'success'}`.

### `TerminalWindowComponent` (`app-terminal-window`, extendido)

Contenedor dueño de `TerminalUiState` y orquestador de U3 (contrato C3 base + C4 consumido + extensión C5). Conserva todos los inputs/outputs y comportamientos de U1/U2 (`token`, `projectRoot`, `lastLauncher`, `history`, `startRequested`, `retry`, `closeRequested`, `sessionState`, `state`, `sessionActive`, `buffer`, `alert`, `slowNotice`, `toast`, `launcherMenuOpen`, `historyLoading`, `minimized`, `maximized`, `selectedGateId`, `windowOpen` y derivaciones de header/aviso/comandos/`widthClass`).

**Estado y derivaciones añadidas (C5 `extension-state`)**

| Señal | Tipo | Default | Descripción |
|---|---|---|---|
| `searchOpen` | `boolean` | `false` | Barra de búsqueda visible; se fuerza a `false` cuando `sessionActive` pasa a `false`. Al minimizar se conserva el estado (la barra se oculta visualmente y reaparece al restaurar, como indica F2). |
| `searchQuery` | `string` | `''` | Último término emitido por `TerminalSearchBar`. |
| `searchResultCount` | `number` | `0` | `resultCount` recibido de `searchStateChange`. |
| `searchCurrentIndex` | `number \| null` | `null` | `currentIndex` recibido de `searchStateChange`. |
| `searchErrorMessage` | `string \| null` | `null` | `errorMessage` recibido de `searchStateChange`. |
| `windowMenuOpen` | `boolean` | `false` | Menú `[⋮]` visible; excluyente con `moreCommandsMenuOpen` y `launcherMenuOpen`. |
| `moreCommandsMenuOpen` | `boolean` | `false` | Menú `[...]` visible; excluyente con `windowMenuOpen` y `launcherMenuOpen`. |
| `confirmationDialogOpen` | `boolean` | `false` | Diálogo de confirmación visible. |
| `pipActive` | `boolean` | `false` | PiP abierto y sincronizado con la ventana Document PiP. |
| `pipAvailable` | `boolean` | `false` | Derivado de la presencia de `documentPictureInPicture.requestWindow` en el entorno; se evalúa al montar (y en ngOnChanges/afterNextRender si aplica). |

Además mantiene estado interno no compartido: `confirmationOrigin: 'menu' | 'close' | null`, el diálogo activo (`confirmTitle`, `confirmMessage`, `confirmLabel`, `dialogError`), la referencia a la ventana PiP abierta y su espejo, y `confirmDialog` `viewChild` para enfocar el botón primario si hiciera falta.

**Manejo de `minimized` / `maximized`**

- `onMinimize()`/`onRestore()` (desde `minimizeRequested`): alterna `minimized`; al minimizar enfoca `[^]` (método del header `focusRestoreButton()` o equivalente); al restaurar vuelve al estado/tamaño previos (incluido `maximized` si lo estaba) y enfoca `[-]` (`focusMinimizeButton()`); no destruye `TerminalXtermArea` (ocultación visual con CSS, no `@if`), conserva la sesión, el buffer y `searchOpen` (si estaba abierta, se vuelve a mostrar al restaurar).
- `onToggleMaximize()` (desde `toggleMaximizeRequested`): alterna `maximized`; aplica las clases de maximizado que ocupan el viewport disponible del área de trabajo de `/app/terminal` (guardando en memoria el rectángulo previo; sin persistencia), mantiene el foco en el botón `[#]`/`[<>]` y deja que `FitAddon` recalcule y emita `resized` (que ya propaga `api.resize` en U1). Al restaurar, vuelve al rectángulo previo.
- En estado minimizado, el contenedor `<section>` cambia `aria-labelledby` por `aria-label="Terminal del agente minimizada"` (sin `aria-labelledby`) y oculta visualmente fila 2, `QuickCommandBar`, `WaitingNoticeBar` visual (`sr-only` en el componente de aviso cuando `visible`), `TerminalSearchBar` y `TerminalXtermArea` (sin desmontar xterm); la barra compacta se renderiza dentro de `AgentTerminalHeader`.

**Manejo de menús**

- `menuRequested` desde el header: alterna `windowMenuOpen`; al abrir cierra `moreCommandsMenuOpen` y `launcherMenuOpen`; al cerrar (por `Escape`, selección de acción o toggle) devuelve el foco a `[⋮]` salvo que la acción abra la búsqueda o el diálogo (foco a sus destinos).
- `moreRequested` desde `QuickCommandBar`: ignorado si `!sessionActive`; alterna `moreCommandsMenuOpen`; al abrir cierra `windowMenuOpen` y `launcherMenuOpen`; al cerrar devuelve el foco a `[...]`.
- `closeLauncherMenu()` y `toggleLauncherMenu()` existentes se ajustan para cerrar `windowMenuOpen`/`moreCommandsMenuOpen` al abrir el menú Iniciar (regla de un solo menú abierto a la vez).
- El cierre de menús al ejecutar acciones (`search`, `export`, `copy`, `clear`, `stop`, `run`) lo hace `TerminalWindow` tras recibir el output correspondiente.

**Búsqueda**

- `Ctrl+F`/`Cmd+F` escuchado mientras la ventana tenga el foco (el evento se atiende solo si `windowHost` contiene `document.activeElement`), con `sessionActive = true`, `!minimized()` y `!confirmationDialogOpen()`; si se cumple, `preventDefault()` y abre la búsqueda (`searchOpen = true`, enfoca el campo; si ya estaba abierta, solo enfoca el campo). Sin sesión, minimizada o con diálogo abierto se ignora sin error.
- Barra visible en el layout entre `WaitingNoticeBar` y `TerminalXtermArea` cuando `searchOpen`; recibe `[open]`, `[query]`, `[resultCount]`, `[currentIndex]`, `[errorMessage]`; reenvía `search`, `next`, `previous`, `close` a `TerminalXtermArea` mediante su superficie de comandos de C5.
- `search`, `next`, `previous` actualizan `searchQuery`/estado al recibir `searchStateChange`; `close` pone `searchOpen = false`, limpia resaltado en xterm y devuelve el foco a `xterm`.
- `WindowMenu` → `search`: cierra el menú, con `sessionActive = true` pone `searchOpen = true` y enfoca el campo; sin sesión el ítem está deshabilitado y no llega a emitir.
- Al pasar `sessionActive` a `false` (stop o SSE) o al desmontar la ventana, `searchOpen = false`, `searchQuery = ''`, `searchResultCount = 0`, `searchCurrentIndex = null`, `searchErrorMessage = null`, y se limpia la búsqueda en xterm. Al minimizar se conserva el estado pero la barra se oculta (F2).

**Rutas de proyecto (`pathOpen`)**

- `openProjectPath(path)`: normaliza la ruta (`\`→`/`, recorta, elimina prefijo `./`), valida que sea ruta segura y que quede confinada a `projectRoot` (cuando `projectRoot` está presente; rechaza absolutas fuera de la raíz, `..` que escapen, esquemas externos) y comprueba que figure normalizada en `this.state()?.files ?? []`. Si falla la validación/confianza → alerta inline `Solo se pueden abrir rutas del proyecto.` (`role="alert"`), sin navegar. Si no figura en `files` → aviso `No se pudo abrir la ruta indicada.` en `TerminalFeedback` (`aria-live="polite"`) sin navegar. Si es válida y accesible → `selectedDocument.select(path)` y `router.navigate(['/workspace'], { queryParams: { path, returnTo: '/terminal' } })`; si la navegación devuelve `false` o rechaza → alerta inline `No se pudo abrir la ruta indicada.` (`role="alert"`). En todos los casos la sesión PTY continúa activa.
- No se modifica la navegación de artefactos de U2 (`openArtifact`) ni `WorkspaceViewComponent` (ya acepta `returnTo=/terminal`).

**Acciones de herramientas y `actionResult`**

- Al recibir `actionResult` de `TerminalXtermArea`, `TerminalWindow` traduce:
  - `export`/`success` → `toast` `Buffer exportado como archivo .txt.`; `export`/`error` → alerta inline `role="alert"` `No se pudo exportar el buffer. La sesión continúa activa.`.
  - `copy`/`success` → `toast` `Selección copiada al portapapeles.`; `copy`/`no-selection` → `toast` `No hay texto seleccionado para copiar.`; `copy`/`error` → alerta inline `role="alert"` `No se pudo copiar la selección. Revisa los permisos del portapapeles.`.
  - `clear`/`success` → `toast` `Terminal limpia. La sesión sigue activa.`; `clear`/`error` → alerta inline `role="alert"` `Ocurrió un error inesperado. Inténtalo de nuevo.`.
- Las confirmaciones usan el `toast` de `TerminalFeedback` (región `aria-live="polite"`), las alertas el `alert` inline (`role="alert"`). No se mezclan con `WaitingNoticeBar` ni con `QuickCommandBar`. Los mensajes de error desconocido reutilizan el copy existente.

**Más comandos (`run`)**

- `runCommand(commandText)`: si `!sessionActive` ignora; cierra `moreCommandsMenuOpen` y devuelve foco a `[...]`; envía `commandText + '\r'` por el mismo `enqueueInput` FIFO de U1/U2 que usan las respuestas rápidas; en éxito registra `preferences.addHistoryCommand(commandText)` (más reciente primero, tope 20; sin registrar si falla); en error no registra historial y muestra alerta (`No se pudo enviar la respuesta...` si aplica a línea de edición o `Ocurrió un error inesperado. Inténtalo de nuevo.`) sin detener la sesión. No inserta en xterm ni llama a `focusTerminal` para escribir el comando (solo envía).

**Detener sesión, cerrar y diálogo**

- `stopFlow` desde `WindowMenu.stop`: cierra `windowMenuOpen`, fija `confirmationOrigin = 'menu'`, título `Detener sesión`, mensaje `¿Detener la sesión activa? Se cerrará el proceso de terminal.`, confirmLabel `Detener sesión`, `dialogError = ''`, `confirmationDialogOpen = true`; foco inicial en `Cancelar` (autofocus del diálogo).
- `closeRequested` desde el header (`[x]`):
  - Si `sessionActive = false`: no abre diálogo; oculta/cierra la ventana emitiendo `closeRequested` (output base hacia `AgentTerminalComponent` → `TerminalViewComponent`, que pone `showAgentTerminal = false` y enfoca `agent-terminal-toggle`); si el PiP estaba abierto, ciérralo y `pipActive = false`. No llama a `/api/agent/stop`.
  - Si `sessionActive = true`: fija `confirmationOrigin = 'close'`, título `Cerrar ventana`, mensaje `Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?`, confirmLabel `Cerrar y detener`, `dialogError = ''`, `confirmationDialogOpen = true`; foco inicial en `Cancelar`.
- Confirmar el diálogo (`confirmed`): llama a `api.stop(this.token()).subscribe(...)`.
  - En éxito: cierra el diálogo (`confirmationDialogOpen = false`, `dialogError = ''`), aplica `result.info` (sesión detenida, `sessionActive = false`, `sessionState = 'idle'`, limpia alerta/aviso lento como hace `applyInfo`), cierra la búsqueda, cierra PiP si estaba abierto; si `confirmationOrigin === 'close'` emite `closeRequested` (la ventana se oculta y el foco va a `agent-terminal-toggle`); si `confirmationOrigin === 'menu'` mantiene la ventana abierta en estado vacío y enfoca `[⋮]`; limpia `confirmationOrigin`.
  - En error: mantiene el diálogo abierto, `dialogError = 'No se pudo detener la sesión. La sesión sigue activa.'` (se renderiza en `role="alert"` dentro del diálogo), enfoca el botón primario de confirmación (`Detener sesión` o `Cerrar y detener` según origen) y no oculta la ventana ni altera la sesión; reintentos repiten `api.stop`; cancelar/Escape cierra sin detener y devuelve foco al disparador (`[⋮]` o `[x]`).
- Cancelar (`cancelled` o `Escape`): cierra el diálogo sin llamar a la API, no cambia `sessionActive`/PiP, limpia `confirmationOrigin` y devuelve el foco al disparador (`[⋮]` si origen `menu`; `[x]` si origen `close`).
- Mientras `confirmationDialogOpen` no se abre ningún menú ni se atiende `Ctrl+F`; los controles del fondo quedan inertes por el modal nativo. El error de detención se muestra solo dentro del diálogo (nunca también inline en `TerminalFeedback`).

**Picture-in-Picture (Q1 = A)**

- `pipAvailable` se deriva de `documentPictureInPicture.requestWindow` (typeof function). Al montar se evalúa; si no está disponible, `[PiP]` se muestra deshabilitado con tooltip y no se intenta abrir nada.
- `onTogglePip()` desde `togglePipRequested`: si `!pipAvailable` ignora; si `pipActive` cierra la ventana PiP abierta (y `pipActive = false`); si no está activo, solicita la ventana con `documentPictureInPicture.requestWindow` (p. ej. `{ width: 480, height: 320 }`), y al resolver: crea el contenido espejo de solo lectura dentro del documento de la ventana PiP (título visible `Terminal del agente`, área oscura con el texto del buffer actual actualizado en cada cambio de `state()?.buffer`/sesión, mensaje de estado vacío de dos líneas si no hay sesión activa), registra el cierre de la ventana PiP (`pagehide`/evento equivalente) para volver `pipActive = false` y limpiar el espejo, y pone `pipActive = true`. Si la petición falla/rechaza: `pipActive` permanece `false` y se muestra en `TerminalFeedback` la alerta inline `Ocurrió un error inesperado. Inténtalo de nuevo.` (`role="alert"`), sin detener la sesión ni cerrar la ventana principal.
- El espejo no acepta entrada, no usa `localStorage`, no persiste la salida y no toca la sesión PTY; se actualiza con el mismo `buffer`/estado y eventos SSE que alimentan el xterm principal, sin duplicar conexiones SSE. Al cerrar la ventana principal (F9) se cierra el PiP si estaba abierto y `pipActive = false`.
- La ventana PiP es independiente de `minimized`/`maximized`; no cambia el layout ni el `widthClass` de la ventana principal.

**Foco, accesibilidad y teclado**

- Foco inicial de la ventana al montar/reabrir: `[> Iniciar]` (comportamiento U1/U2). Minimizar → foco a `[^]`; restaurar → foco a `[-]`; maximizar/restaurar tamaño → foco permanece en `[#]`/`[<>]`; abrir menú → foco al primer ítem; cerrar menú con `Escape` → foco a su disparador `[⋮]` o `[...]`; seleccionar acción → foco al destino definido (búsqueda si `Buscar`; `[⋮]` para `export`/`copy`/`clear`; diálogo con foco en `Cancelar` si `Detener sesión`); abrir búsqueda → foco al campo; cerrar búsqueda → foco a `xterm`; cerrar sesión con `[x]` sin sesión o confirmar `Cerrar y detener` → foco a `agent-terminal-toggle`; cancelar diálogo → foco al disparador (`[⋮]` o `[x]`); fallo al detener → foco al botón principal de confirmación dentro del diálogo.
- `height`/layout de la ventana: maximizado ocupa el 100 % del área de trabajo disponible de `/app/terminal` conservando los márgenes de la página; el header en 2 filas, las barras, el aviso, la búsqueda y xterm permanecen dentro del viewport; los menús tienen scroll interno si exceden la altura; el diálogo se ajusta con `max-width` y scroll interno en ventanas de 640 px. Todo el comportamiento responsivo se decide por el ancho de la propia ventana (`widthClass`/`ResizeObserver`), nunca por media queries de viewport.
- Los landmarks `header` y `main` (`aria-label="Salida de la terminal"`) se mantienen; el `h2#agent-terminal-heading` es único; en minimizado el diálogo usa `aria-label="Terminal del agente minimizada"`; las regiones `aria-live="polite"`/`role="status"`/`role="alert"` y `role="menu"`/`menuitem`/`dialog` se usan según la tabla de copy y accesibilidad de `functional-spec.md`.

### `TerminalViewComponent` (cambio aditivo mínimo)

- `showAgentTerminal` sigue controlando el montaje de `<app-agent-terminal id="agent-terminal-panel">`; el botón `agent-terminal-toggle` conserva `data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"` y `aria-expanded` enlazado a `showAgentTerminal()`.
- Al recibir `(closed)` de `app-agent-terminal`, además de `showAgentTerminal.set(false)`, el componente enfoca el botón `agent-terminal-toggle` (después de actualizar la vista, p. ej. `afterNextRender` o `queueMicrotask`/`setTimeout(0)`), de modo que al cerrar con `[x]` sin sesión o confirmar `Cerrar y detener` el foco termine en ese botón (AC7.4.2 y flujo 4 de `interaction-spec.md`). No se cambia el comportamiento de «Abrir terminal» (`windows-terminal-toggle`) ni el resto de la página.

## Flujos de interacción y foco (resumen operativo)

1. **Abrir y cerrar menús**: `[⋮]` → `menuRequested` → `windowMenuOpen = true` (cierra `moreCommandsMenuOpen`/`launcherMenuOpen`), foco al primer ítem; `Escape` o acción → cierra y foco a `[⋮]` (salvo Buscar → campo de búsqueda; Detener → diálogo con foco en `Cancelar`). `[...]` → `moreRequested` → `moreCommandsMenuOpen = true` (cierra `windowMenuOpen`/`launcherMenuOpen`), foco al primer ítem; `Escape` → cierra y foco a `[...]`; `run` → envía comando, cierra y foco a `[...]`.
2. **Búsqueda**: `Ctrl+F` (foco en la ventana, sesión activa, no minimizada, sin diálogo) o `WindowMenu > Buscar en la terminal` → `searchOpen = true`, foco al campo; escribir → `search` → `TerminalXtermArea` aplica y emite `searchStateChange` → contador `{i} de {N}`/`0 resultados`; `Enter`/`Siguiente` → `next`; `Shift+Enter`/`Anterior` → `previous`; `Escape`/`Cerrar búsqueda` → `close`, limpia resaltado y foco a `xterm`. Sin sesión: `Ctrl+F` ignorado y opción del menú deshabilitada con su tooltip.
3. **Rutas**: clic/`Enter` en un enlace de ruta confinada → `pathOpen` → `openProjectPath` valida confinamiento y presencia en `state.files` → `SelectedDocumentService.select` + `Router.navigate(['/workspace'], { queryParams: { path, returnTo: '/terminal' } })`; errores → `Solo se pueden abrir rutas del proyecto.` (fuera/escape) o `No se pudo abrir la ruta indicada.` (inexistente/fallo de navegación), sin detener la sesión.
4. **Herramientas**: `WindowMenu` → `export`/`copy`/`clear` → `TerminalXtermArea` ejecuta y emite `actionResult` → `TerminalWindow` muestra toast (`Buffer exportado como archivo .txt.`, `Selección copiada al portapapeles.`, `No hay texto seleccionado para copiar.`, `Terminal limpia. La sesión sigue activa.`) o alerta (`No se pudo exportar el buffer. La sesión continúa activa.`, `No se pudo copiar la selección. Revisa los permisos del portapapeles.`).
5. **Detener/cerrar**: menú `Detener sesión` o `[x]` con sesión → diálogo con origen y copy exactos; `Cancelar`/`Escape` → cierra sin detener y foco al disparador; confirmar → `api.stop(token)`; éxito → ventana en vacío (menú) o ventana oculta + foco a `agent-terminal-toggle` (`[x]`); fallo → diálogo abierto con `No se pudo detener la sesión. La sesión sigue activa.` y foco en el botón primario. `[x]` sin sesión → oculta de inmediato y foco a `agent-terminal-toggle`.
6. **Minimizar/maximizar/PiP**: `[-]` → barra compacta (título, chip, Gate compacto, `[^]`), foco a `[^]`, xterm/sesión intactos; `[^]` → restaura tamaño/estado y foco a `[-]`; `[#]`/`[<>]` → maximiza/restaura con `FitAddon` y foco en el botón; `[PiP]` disponible → abre/cierra ventana PiP con espejo de solo lectura (Q1 = A) y refleja `aria-pressed`/etiqueta/icono; no soportado → `aria-disabled="true"`, tooltip `Picture-in-Picture no está disponible en este navegador.` y terminal operativa.

## Integración con servicios y contratos

- **`TerminalApiClient` (U1)**: se reutilizan `stop(token)` para detener la sesión al confirmar el diálogo (éxito actualiza el estado a vacío; error se traduce en el diálogo), el pipeline `input()`/`enqueueInput` existente para enviar respuestas rápidas (U2) y comandos de Más comandos, `observe()`/`getState()` para el estado y los eventos SSE que alimentan el espejo PiP y el refresco de Gate/header, y `scheduleSlowNotice()` para el aviso de 5 s existente. No se añaden endpoints ni llamadas nuevas a `/api/agent*` ni a `/api/file`.
- **`SelectedDocumentService` + `Router`**: apertura de rutas de proyecto en `/workspace?path=...&returnTo=/terminal` (mismo contrato existente que U2 usa para artefactos); `WorkspaceViewComponent` ya acepta `/terminal` como `returnTo`, no se modifica en U3.
- **`TerminalPreferencesStore` (U1)**: `addHistoryCommand(texto)` para respuestas rápidas (U2), líneas enviadas con `Enter` (`commandSubmitted`) y comandos de Más comandos; sin acceso directo a `localStorage`, sin persistir salida ni archivos.
- **`ViewerDataService` (visor)**: solo a través de `TerminalApiClient` para SSE; no se abre una segunda conexión SSE para el PiP (el espejo consume el mismo `state`/`buffer` que ya actualiza `TerminalWindow`).
- **`AgentState.files` (U1)**: lista normalizada de archivos mencionados en la salida usada por `openProjectPath` para distinguir rutas accesibles de inexistentes; si `files` está vacío o no contiene la ruta, se muestra `No se pudo abrir la ruta indicada.` sin navegar.
- **`documentPictureInPicture`**: única API de navegador nueva; su ausencia se degrada explícitamente (F4). `navigator.clipboard` y la descarga Blob se usan dentro de `TerminalXtermArea` con captura de errores y degradación a `actionResult` (`error`/`no-selection`).
- **Contratos C1–C4 y C6**: no se redefinen. C4 (`AgentTerminalHeader`, `QuickCommandBar`, etc.) se consume con sus inputs/outputs intactos y se amplía solo con los campos de C5; los selectores C6 existentes (`agent-terminal-toggle`, `agent-terminal-panel`, `window-menu-button` name `Menú de ventana`, `more-commands-button` name `Más comandos`, `search-input` name `Buscar en la salida de la terminal`, `search-close-button` name `Cerrar búsqueda`, `stop-confirmation-dialog` role dialog name `Detener sesión`) se cumplen literalmente. `ConfirmationDialog` usa `title`/`message`/`confirmLabel`/`cancelLabel`/`errorMessage` y `confirmed`/`cancelled` según C5.

## Notas de verificación y pruebas (orientación para etapas posteriores)

- Los modelos puros nuevos de U3 (p. ej. derivación del indicador compacto de Gate, validación/normalización de rutas de proyecto, estado de habilitación de ítems de menú, copy y estados de búsqueda) deben poder probarse sin navegador, de modo que los escenarios BDD puedan importarlos sin Angular (coherente con la postura `custom` del equipo: BDD antes de implementar y prueba unitaria TDD por componente).
- Las pruebas unitarias Angular deben cubrir por componente los estados felices, de borde y de error de esta especificación (mínimo 5–8 por componente/componente extendido, con foco y ARIA comprobados en DOM) y la suite de servidor existente debe permanecer verde (U3 no modifica `server/`).
- No se añade ninguna dependencia de ejecución ni de desarrollo en esta etapa de diseño funcional; si la implementación de búsqueda requiere un addon de xterm, la decisión y su justificación corresponden a NFR Requirements/Code Generation respetando las restricciones de dependencias del proyecto.
