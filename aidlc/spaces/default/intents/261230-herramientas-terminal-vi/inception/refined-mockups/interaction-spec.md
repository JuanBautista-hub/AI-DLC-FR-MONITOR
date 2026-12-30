# Especificación de interacción — Ventana "Terminal del agente" (`/app/terminal`)

## Fuentes y alcance

- **Requisitos**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR6).
- **Historias y criterios**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1–US8.1, ACx.y.z).
- **Bocetos y flujo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/wireframes.md` y `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/user-flow.md`.
- **Prácticas del equipo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`.
- **Decisiones**: `refined-mockups-questions.md` (Q1 = A, Q2 = B, Q3 = A, Q4 = A, Q5 = A, Q6 = A).

Este documento fija la especificación de interacción y el copy exacto en español. Los mockups visuales por pantalla y estado están en `mockups.md`; el mapeo a componentes Angulares y tokens, en `design-system-mapping.md`; la verificación de accesibilidad, en `accessibility-checklist.md`.

## Convenciones de interacción y copy

- **Idioma**: todo texto visible, tooltip, `aria-label` y mensaje de error va en español; identificadores y comandos (`Approve`, `Request Changes`, `Looks correct`, `Continue`, `Done`, `Go`, `Park`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `opencode`, `claude`, `kiro-cli`) se conservan literales.
- **Errores HTTP**: el backend responde RFC 9457 (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`). La UI muestra un mensaje claro a partir de `detail`/`title` cuando existe y es seguro; si falta o no es JSON, usa el mensaje genérico del componente. Nunca muestra JSON crudo, stack traces, tokens ni secretos (NFR2, NFR4).
- **Feedback**: errores inline en la ventana con icono + texto + botón de acción (`Elegir lanzador` en allowlist; `Reintentar` en el resto); confirmaciones breves en región `aria-live="polite"`/toast no intrusivo; acciones destructivas con `ConfirmationDialogComponent`; menús con `role="menu"`, `Escape` y retorno de foco (Q3 = A).
- **Estados**: todo componente define `default`, `hover`, `focus`, `disabled`, `loading`, `error`, `empty` y `partial` cuando aplique (Q5 = A).
- **Comportamiento responsivo por ancho de ventana**: todas las tablas `Responsive Behaviour` se evalúan por el ancho de la propia ventana flotante mediante *container queries* / medida del contenedor, **nunca** por media queries de viewport (`md:`/`lg:` de Tailwind). Rangos: **Ancho amplio** `>= 1024 px`, **Ancho medio** `768–1023 px` y **Ancho estrecho** `640–767 px` (mínimo `640 px`).
- **Controles deshabilitados con tooltip**: las respuestas rápidas, `[...]`, `[Revisar artefacto]`, `[PiP]` no soportado y los ítems deshabilitados de menú usan `aria-disabled="true"` **sin atributo `disabled` nativo**, para permanecer enfocables por teclado y exponer su explicación vía `aria-describedby`, ignorando clic/`Enter`/`Espacio`.

---

## [TerminalWindow]

| Field | Value |
|---|---|
| Component | `TerminalWindow` (contenedor de la ventana flotante) |
| Description | Ventana flotante "Terminal del agente" en `/app/terminal` que integra header, comandos, aviso, búsqueda, xterm y overlays. |
| Category | layout |

### States

| State | Description | Trigger |
|---|---|---|
| default | Ventana visible sin sesión activa (vacío) | carga de `/app/terminal` o tras detener sesión |
| loading | Cargando estado inicial | primer `GET /api/agent` en curso |
| success | Sesión activa; xterm operativo | `/api/agent/start` correcto o estado existente |
| error | Error de API/allowlist/PTY con franja inline y botón de acción (`Elegir lanzador` en allowlist; `Reintentar` en el resto) | respuesta 4xx/5xx o fallo de conexión |
| partial | Datos incompletos: Gate no detectado, CPU/RAM no disponibles, PiP no soportado, `localStorage` corrupto | fallos parciales no bloqueantes |
| minimized | Ventana minimizada a barra/chip compacto; conserva sesión PTY, sesión xterm y Gate pendiente; oculta visualmente filas 2, comandos, aviso, búsqueda y xterm; la región `aria-live="polite"` del aviso de espera permanece montada en el DOM (visualmente oculta con `sr-only`) para que el lector de pantalla anuncie el aviso (FR4.1, AC4.1.1) aunque la barra visual esté colapsada; con `sessionActive = false` el indicador compacto muestra siempre `Gate: sin gates` (sin chips) aunque `aidlc-state.md` tenga Gates pendientes en disco (FR4.2, AC4.1.2); con `sessionActive = true` y datos disponibles muestra exactamente `Gate: sin gates` con 0 Gates pendientes, `Gate: {stage}` con 1 Gate pendiente (p. ej. `Gate: rough-mockups`), `Gate: {N} pendientes` con 2 o más Gates pendientes (p. ej. `Gate: 2 pendientes`), `Gate: no detectado` en modo manual (Gate no detectado) y `Gate: error` cuando `aidlc-state.md` no se puede leer (manteniendo el detalle completo en la región `sr-only` `aria-live="polite"`), alineado con el contador del aviso `aria-live="polite"`; muestra control visible `[^]` para restaurar | botón `[-]` |
| maximized | Ventana maximizada ocupando el viewport disponible del área de trabajo; guarda tamaño/posición anterior; `[#]` pasa a glifo `[<>]` para restaurar tamaño | botón `[#]` |

**sessionActive**: `sessionActive: boolean` es independiente de `sessionState`; determina el comportamiento del header (`[AgentTerminalHeader]`), chips de Gate (`[GateChipGroup]`/`[ReviewArtifactButton]`), barra de comandos rápidos y estados minimizado/maximizado. Los estados `error` y `partial` pueden coexistir con `sessionActive = true` (sesión PTY activa, como en Pantallas 5 y 6) o `sessionActive = false`; `error`/`partial` no sobreescriben `sessionActive`.

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| sessionState | `'empty' \| 'loading' \| 'active' \| 'error' \| 'partial'` | yes | `'empty'` | Estado de la sesión/ventana (independiente de `sessionActive`) |
| sessionActive | `boolean` | no | `false` | Indica si hay sesión PTY activa; se propaga directamente a `[AgentTerminalHeader]` (y sus hijos `[GateChipGroup]` / `[ReviewArtifactButton]`); determina header, chips de Gate, comandos rápidos y estados minimizado/maximizado con independencia de que `sessionState` sea `'error'` o `'partial'` |
| intentContext | `{ intent, phase, stage } \| null` | yes | `null` | Contexto AI-DLC leído de `aidlc-state.md` |
| systemMetrics | `{ cpuPct, ramPct } \| null` | yes | `null` | CPU/RAM del ciclo de estado de `GET /api/agent` |
| gates | `GatePending[]` | yes | `[]` | Gates pendientes detectados y su artefacto asociado |
| lastLauncher | `string \| null` | no | `null` | Último lanzador permitido en `localStorage` |
| commandHistory | `string[]` | no | `[]` | Últimos 20 comandos, más reciente primero |
| minimized | `boolean` | no | `false` | Estado minimizado de la ventana (barra compacta con `[^]` Restaurar ventana) |
| maximized | `boolean` | no | `false` | Estado maximizado de la ventana; `true` ocupa el viewport del área de trabajo y `[#]` muestra glifo `[<>]`/aria-label `Restaurar tamaño` |

### Responsive Behaviour

**Medición**: todo el comportamiento responsivo de `TerminalWindow` se evalúa por el ancho de la propia ventana flotante (*container queries* / medida del contenedor), no por media queries de viewport (`md:`/`lg:` de Tailwind).

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura en fila 2; botones compactos o con scroll horizontal accesible si es necesario; chip CPU/RAM según `[SystemStatusChip]`; sin layout móvil |
| Ancho medio (768–1023 px) | Envoltura permitida en fila 2 si falta espacio; chip CPU/RAM en formato completo o compacto según `[SystemStatusChip]`; chips con wrap/scroll horizontal accesible |
| Ancho amplio (>=1024 px) | Layout completo en 2 filas sin envoltura ni truncado; aviso y búsqueda apilados |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="dialog"` con `aria-modal="false"` y `aria-labelledby` al `h2` "Terminal del agente"; en estado minimizado conserva `role="dialog"` con `aria-label="Terminal del agente minimizada"` |
| Keyboard interaction | Tab recorre `[> Iniciar]`, controles de ventana, contexto/chips, `[Revisar artefacto]`, comandos rápidos, `[...]`, búsqueda y xterm; `Enter`/`Espacio` activan botones y chips; `Escape` cierra menús/diálogo/búsqueda |
| Label / aria-label | `h2` "Terminal del agente"; `aria-label` en cada control de icono y chip de Gate |
| Contrast ratio | WCAG AA (4.5:1 texto, 3:1 componentes/iconos) |
| Screen reader | `header`/`main` como landmarks; aviso en `aria-live="polite"` (también con la ventana minimizada, donde la región permanece montada visualmente oculta con `sr-only`); errores en `role="alert"`/`aria-live`; estado de carga en `role="status"` |
| Focus management | Foco inicial en `[> Iniciar]`; al cerrar overlay vuelve al disparador; el diálogo atrapa el foco temporalmente; al minimizar con `[-]` el foco pasa inmediatamente al botón `[^]` (`Restaurar ventana`), único control visible de la barra compacta; al restaurar con `[^]` el foco vuelve a `[-]`; al reabrir la ventana cerrada desde `agent-terminal-toggle` en `/app/terminal` el foco entra en la ventana en `[> Iniciar]` (mismo foco inicial que al abrir por primera vez) |

### Usage Example

```html
<TerminalWindow
  [sessionState]="sessionState()"
  [sessionActive]="hasActiveSession()"
  [intentContext]="intentContext()"
  [systemMetrics]="metrics()"
  [gates]="gates()"
  [lastLauncher]="lastLauncher()"
  [commandHistory]="history()"
  [minimized]="minimized()"
  [maximized]="maximized()"
/>
<!-- sessionActive se propaga directamente hacia [AgentTerminalHeader] y sus hijos [GateChipGroup] / [ReviewArtifactButton] -->
```

---

## [AgentTerminalHeader]

| Field | Value |
|---|---|
| Component | `AgentTerminalHeader` (header en dos filas) |
| Description | Cabecera fija de la ventana con estado, inicio, contexto AI-DLC, Gates, revisar artefacto y controles de ventana. Sin sesión activa (`sessionActive = false`) muestra siempre `Gate: sin gates` (sin chips de Gate) y `[Revisar artefacto]` deshabilitado, aunque `aidlc-state.md` tenga Gates pendientes en disco; los chips de Gate y el aviso de espera aparecen solo al abrir la sesión (`sessionActive = true`) y detectar Gates pendientes (FR4.2, AC4.1.2). Si `aidlc-state.md` no se puede leer, la cabecera muestra `Gate: error` (sin chips seleccionables), igual que la barra compacta minimizada, y la ventana sigue operativa (AC3.2.5, NFR4). |
| Category | navigation / display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 2 filas visibles con datos disponibles | ventana abierta |
| loading | Chip `Conectando...`; contexto `Contexto AI-DLC: cargando...`; chip de Gate `Gate: ...`; valores pendientes | carga inicial del estado |
| error | Métricas/contexto con fallback y error inline; si falla la lectura de `aidlc-state.md`, indicador de Gate `Gate: error` sin chips seleccionables y ventana operativa (AC3.2.5, NFR4) | fallo de API/os/`aidlc-state.md` |
| partial | Sin intent activo / contexto no disponible / `Gate no detectado` (archivo legible sin Gate claro) | datos parciales |
| disabled | Controles sin sesión o sin Gate/artefacto | sin sesión o sin Gate asociado |
| no-session | Sin sesión activa: fila 2 muestra `Gate: sin gates` sin chips y `[Revisar artefacto]` deshabilitado aunque `aidlc-state.md` tenga Gates pendientes en disco; los chips y el aviso solo aparecen con `sessionActive = true` y Gates detectados (FR4.2, AC4.1.2) | `sessionActive = false` |
| compact | En ancho de ventana 640–767 px (ancho estrecho), chips de la fila 2 con wrap/scroll horizontal | ancho de ventana 640–767 px |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title | `string` | yes | `'Terminal del agente'` | Título visible y `h2` |
| sessionActive | `boolean` | yes | `false` | Habilita/deshabilita acciones dependientes de sesión |
| loading | `boolean` | no | `false` | Alimentada desde `sessionState() === 'loading'` en `TerminalWindow`; distingue carga inicial de vacío/sin sesión y de error de métricas (ver nota de estados) |
| metrics | `{ cpuPct?, ramPct? } \| null` | no | `null` | CPU/RAM o estado degradado |
| context | `{ intent, phase, stage } \| null` | no | `null` | Contexto AI-DLC o fallback |
| gates | `GatePending[]` | yes | `[]` | Chips de Gate pendientes; sin sesión activa se ignoran para render (se muestra `Gate: sin gates` sin chips) |
| selectedGateId | `string \| null` | no | primer Gate | Chip seleccionado |
| artifactAvailable | `boolean` | no | `false` | Habilita `[Revisar artefacto]`; siempre `false` sin sesión activa |
| maximized | `boolean` | no | `false` | Alimentada desde `TerminalWindow`; controla el glifo y `aria-label` dinámicos de `[#]`/`[<>]`: normal `fa-expand` / `Maximizar ventana`, maximizada `fa-compress` / `Restaurar tamaño` |
| pipActive | `boolean` | no | `false` | Alimentada desde `TerminalWindow`; estado activo de Picture-in-Picture; refleja `aria-pressed`, `aria-label`/`title` e icono de `[PiP]` (`fa-clone` inactivo, `fa-window-restore` activo) |
| pipAvailable | `boolean` | no | `false` | Alimentada desde `TerminalWindow`; si `false`, `[PiP]` deshabilitado con tooltip de no soportado; con `true` `[PiP]` queda operativo (inactivo/activo según `pipActive`) |

**Distinción de estados**: **Carga (`loading = true`)** → propaga `[loading]="true"` a `[SystemStatusChip]` (`Conectando...`), muestra `Contexto AI-DLC: cargando...` y `Gate: ...`. **Vacío / sin sesión (`loading = false`, `sessionActive = false`)** → muestra `Gate: sin gates` sin chips (aunque existan Gates pendientes en disco). **Error de métricas (`loading = false`, `metrics = null`)** → `[SystemStatusChip]` muestra `CPU/RAM: No disponible`.

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| startRequested | `output<void>()` / `EventEmitter<void>` | Solicita abrir el menú `[> Iniciar]` |
| gateSelected | `output<string>()` / `EventEmitter<string>` | Propaga el `id`/`stage` del chip seleccionado desde `[GateChipGroup]` |
| reviewRequested | `output<string>()` / `EventEmitter<string>` | Emite el identificador del Gate o la referencia del artefacto asociado para que `openArtifact($event)` sepa exactamente qué abrir |
| minimizeRequested | `output<void>()` / `EventEmitter<void>` | Al pulsar `[-]`; el header expone el evento hacia `TerminalWindow` (delegando en `WindowControlsComponent`) |
| toggleMaximizeRequested | `output<void>()` / `EventEmitter<void>` | Al pulsar `[#]` / `[<>]`; el header expone el evento hacia `TerminalWindow` (delegando en `WindowControlsComponent`) |
| togglePipRequested | `output<void>()` / `EventEmitter<void>` | Al pulsar `[PiP]` cuando está disponible; el header expone el evento hacia `TerminalWindow` (delegando en `PipButton`) |
| closeRequested | `output<void>()` / `EventEmitter<void>` | Al pulsar `[x]`; el header expone el evento hacia `TerminalWindow` |
| menuRequested | `output<void>()` / `EventEmitter<void>` | Al pulsar `[⋮]`; el header expone el evento hacia `TerminalWindow` (delegando en `WindowMenuButton`) |

### Responsive Behaviour

**Medición**: el header evalúa su comportamiento por el ancho de la propia ventana flotante (*container queries* / medida del contenedor), no por media queries de viewport (`md:`/`lg:` de Tailwind).

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura en fila 2; chips y controles compactos o con scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Envoltura permitida en fila 2 si falta espacio; chips con wrap/scroll horizontal accesible si no caben |
| Ancho amplio (>=1024 px) | Dos filas sin envoltura ni truncado; `px-[16px] py-[8px]`, gap `[8px]` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `<header>` landmark; título `h2` con `id="terminal-window-title"` |
| Keyboard interaction | Tab lógico por filas; chips activables con clic/`Enter`/`Espacio`; controles de ventana con `aria-label` |
| Label / aria-label | `[> Iniciar]` `aria-label="Iniciar sesión de terminal"`; `[-]` dinámico: normal `[-]`/`aria-label="Minimizar ventana"`, minimizada `[^]`/`aria-label="Restaurar ventana"`; `[#]` dinámico: normal `[#]`/`aria-label="Maximizar ventana"`, maximizada `[<>]`/`aria-label="Restaurar tamaño"`; `[PiP]` dinámico: inactivo `aria-pressed="false"`/`aria-label="Abrir en Picture-in-Picture"`/`title="Abrir en Picture-in-Picture"`/icono `fa-clone`, activo `aria-pressed="true"`/`aria-label="Cerrar Picture-in-Picture"`/`title="Cerrar Picture-in-Picture"`/icono `fa-window-restore`; no soportado: `aria-disabled="true"` sin atributo `disabled` nativo, enfocable por teclado, con explicación `Picture-in-Picture no está disponible en este navegador.` vía `aria-describedby` (ignora clic/`Enter`/`Espacio`); `[x]` "Cerrar ventana"; `[⋮]` "Menú de ventana"; chips `aria-pressed` |
| Contrast ratio | AA 4.5:1 texto, 3:1 componentes/iconos |
| Screen reader | Contexto y Gate con texto completo; chip seleccionado con `aria-pressed="true"` + icono de check |
| Focus management | Foco visible en todos los controles; selección de chip persiste al tabular a `[Revisar artefacto]`; al minimizar con `[-]` el foco pasa inmediatamente al botón `[^]` (`Restaurar ventana`), único control visible de la barra compacta; al restaurar con `[^]` el foco vuelve a `[-]`; al reabrir la ventana cerrada desde `agent-terminal-toggle` en `/app/terminal` el foco entra en la ventana en `[> Iniciar]` (mismo foco inicial que al abrir por primera vez) |

### Usage Example

```html
<AgentTerminalHeader
  [sessionActive]="sessionActive()"
  [loading]="sessionState() === 'loading'"
  [metrics]="metrics()"
  [context]="context()"
  [gates]="gates()"
  [selectedGateId]="selectedGate()"
  [artifactAvailable]="artifactAvailable()"
  [maximized]="maximized()"
  [pipActive]="pipActive()"
  [pipAvailable]="pipAvailable()"
  (startRequested)="openLauncherMenu()"
  (gateSelected)="selectedGate.set($event)"
  (reviewRequested)="openArtifact($event)"
  (minimizeRequested)="onMinimize()"
  (toggleMaximizeRequested)="onToggleMaximize()"
  (togglePipRequested)="onTogglePip()"
  (closeRequested)="requestClose()"
  (menuRequested)="openWindowMenu()"
/>
```

---

## [SystemStatusChip]

| Field | Value |
|---|---|
| Component | `SystemStatusChip` |
| Description | Chip de estado del sistema con CPU/RAM obtenidos del módulo `os` en el mismo ciclo de `GET /api/agent`. |
| Category | display / feedback |

### States

| State | Description | Trigger |
|---|---|---|
| default | `CPU 37%  RAM 62%` con icono gauge | métricas disponibles |
| loading | `Conectando...` con spinner/skeleton | carga inicial |
| error | `CPU/RAM: No disponible` | módulo `os` o endpoint falla |
| partial | Un valor disponible y el otro `n/d` (p. ej. `CPU 37%  RAM n/d`) | respuesta parcial; `n/d` solo para la métrica faltante |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| cpuPct | `number \| null` | no | `null` | Porcentaje de CPU o `null` |
| ramPct | `number \| null` | no | `null` | Porcentaje de RAM o `null` |
| loading | `boolean` | no | `false` | Muestra estado de carga |

### Responsive Behaviour

**Medición**: el chip evalúa su comportamiento por el ancho de la propia ventana flotante (*container queries* / medida del contenedor), no por media queries de viewport (`md:`/`lg:` de Tailwind).

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Permanece en fila 1. En este ancho (640–1023 px) el chip es enfocable (`tabindex="0"`) con `aria-describedby` apuntando a su tooltip en todos los estados que muestran tooltip: OK → visible `CPU {cpu}%` (p. ej. `CPU 37%`) con tooltip `CPU {cpu}% · RAM {ram}%` (p. ej. `CPU 37% · RAM 62%`); parcial (CPU o RAM `n/d`) → visible `CPU {cpu}%` (p. ej. `CPU n/d` o `CPU 37%`) con tooltip completo `CPU {cpu}% · RAM {ram}%` (p. ej. `CPU n/d · RAM 62%` o `CPU 37% · RAM n/d`); error total → mantiene `CPU/RAM: No disponible` sin acortar con tooltip `No se pudieron leer las métricas de CPU y RAM.` |
| Ancho medio (768–1023 px) | Permanece en fila 1. En este ancho (640–1023 px) el chip es enfocable (`tabindex="0"`) con `aria-describedby` apuntando a su tooltip en todos los estados que muestran tooltip: OK → visible `CPU {cpu}%` con tooltip `CPU {cpu}% · RAM {ram}%`; parcial (CPU o RAM `n/d`) → visible `CPU {cpu}%` (p. ej. `CPU n/d` o `CPU 37%`) con tooltip completo `CPU {cpu}% · RAM {ram}%` (p. ej. `CPU n/d · RAM 62%` o `CPU 37% · RAM n/d`); error total → mantiene `CPU/RAM: No disponible` sin acortar con tooltip `No se pudieron leer las métricas de CPU y RAM.` |
| Ancho amplio (>=1024 px) | Texto completo `CPU {n}%  RAM {n}%` sin truncado; en error total `CPU/RAM: No disponible`; no enfocable |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="status"` durante carga; texto normal en éxito |
| Keyboard interaction | En ancho amplio no interactivo (no enfocable); en 640–1023 px es enfocable con `tabindex="0"` y `aria-describedby` al tooltip en todos los estados que muestran tooltip (OK y parcial: `CPU {cpu}% · RAM {ram}%`; error total: `No se pudieron leer las métricas de CPU y RAM.`), visible también en foco además de hover (WCAG 2.1 AA 1.4.13) |
| Label / aria-label | `aria-label="Estado del sistema: CPU {n}%, RAM {n}%"`; en fallo `aria-label="Estado del sistema no disponible"`; en 640–1023 px `aria-describedby` apunta al tooltip del estado correspondiente (OK/parcial: `CPU {cpu}% · RAM {ram}%`; error total: `No se pudieron leer las métricas de CPU y RAM.`) |
| Contrast ratio | AA 4.5:1; borde 3:1 |
| Screen reader | Anuncia cambio de carga con `role="status"`; degradación con texto visible; en 640–1023 px anuncia el texto completo vía `aria-label`/`aria-describedby` en todos los estados que muestran tooltip |
| Focus management | No aplica en ancho amplio; en 640–1023 px el foco muestra el tooltip del estado (RAM completa en OK/parcial; mensaje de error en error total) |

### Usage Example

```html
<SystemStatusChip [cpuPct]="cpu()" [ramPct]="ram()" [loading]="loading()" />
```

---

## [GateChip] y [ReviewArtifactButton]

| Field | Value |
|---|---|
| Component | `GateChipGroup` + `ReviewArtifactButton` |
| Description | Chips de Gate pendiente con selección única y botón `[Revisar artefacto]` para abrir el artefacto asociado. Sin sesión activa (`sessionActive = false`) el header muestra siempre `Gate: sin gates` sin chips y `[Revisar artefacto]` permanece deshabilitado (`aria-disabled="true"`), incluso si `aidlc-state.md` tiene Gates pendientes en disco; los chips de Gate y el aviso de espera aparecen solo al abrir la sesión (`sessionActive = true`) y detectar Gates pendientes (FR4.2, AC4.1.2). Si `aidlc-state.md` no se puede leer, se muestra `Gate: error` sin chips seleccionables y `[Revisar artefacto]` deshabilitado. |
| Category | navigation / feedback |

### States

| State | Description | Trigger |
|---|---|---|
| no-session | Sin sesión activa: `Gate: sin gates` (sin chips) y `[Revisar artefacto]` deshabilitado aunque haya Gates pendientes en disco; los chips y el aviso solo aparecen con `sessionActive = true` y Gates detectados | `sessionActive = false` |
| empty | `Gate: sin gates` sin chips; botón deshabilitado | con `sessionActive = true`, sin Gates pendientes |
| default | Uno o más chips; primero seleccionado por defecto | Gates detectados |
| selected | `aria-pressed="true"`, icono de check y borde marcado | clic/`Enter`/`Espacio` |
| disabled (sin Gates) | Botón deshabilitado con `aria-disabled="true"` sin `disabled` nativo (enfocable, tooltip vía `aria-describedby`, ignora clic/`Enter`/`Espacio`) y tooltip `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.` | sin Gates pendientes |
| disabled (Gate sin artefacto) | Botón deshabilitado con `aria-disabled="true"` sin `disabled` nativo (enfocable, tooltip vía `aria-describedby`, ignora clic/`Enter`/`Espacio`) y tooltip `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.`; se recalcula al cambiar el chip seleccionado | Gate seleccionado sin `artifactPath` |
| partial | `Gate no detectado` y chips de respuesta en modo manual | `aidlc-state.md` legible sin Gate claro |
| error | Fallo al leer `aidlc-state.md` (distinto de `partial`/modo manual): indicador `Gate: error` sin chips seleccionables; `[Revisar artefacto]` deshabilitado con `aria-disabled="true"` sin `disabled` nativo (enfocable, tooltip vía `aria-describedby`, ignora clic/`Enter`/`Espacio`) y tooltip `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).`; ventana operativa (AC3.2.5, NFR4) | error al leer `aidlc-state.md` |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| gates | `{ id, stage, artifactPath? }[]` | yes | `[]` | Gates pendientes (en disco); solo se renderizan como chips si `sessionActive = true` |
| sessionActive | `boolean` | yes | `false` | Si `false`, el grupo no muestra chips, presenta `Gate: sin gates` y `[Revisar artefacto]` queda deshabilitado aunque `gates` contenga Gates pendientes en disco |
| selectedId | `string \| null` | no | primer `id` | Chip seleccionado; cada cambio recalcula `artifactAvailable`, `aria-label` y tooltip de `[Revisar artefacto]` |
| mode | `'normal' \| 'manual'` | no | `'normal'` | Modo manual cuando no hay Gate detectable |
| artifactAvailable | `boolean` | no | `false` | Derivado del Gate seleccionado (`artifactPath` existente) y de `sessionActive = true`; se recalcula al cambiar de chip |

### Props / Inputs — [ReviewArtifactButton]

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| disabled | `boolean` | no | `false` | Estado deshabilitado visual/ARIA; usa `aria-disabled="true"` sin `disabled` nativo (enfocable, tooltip vía `aria-describedby`, ignora clic/`Enter`/`Espacio`) |
| sessionActive | `boolean` | yes | `false` | Sin sesión activa permanece deshabilitado |
| artifactLabel | `string` | no | — | Etiqueta/referencia del artefacto asociado al Gate |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| select | `output<string>()` / `EventEmitter<string>` | Emite el identificador/`stage` del Gate seleccionado (`GateChipGroup`) |
| open | `output<void>()` / `EventEmitter<void>` | Emite al pulsar el botón habilitado `[Revisar artefacto]` para abrir el artefacto (`ReviewArtifactButton`) |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Chips con wrap/scroll horizontal en fila 2 |
| Ancho amplio (>=1024 px) | Chips en línea; botón a la derecha |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Chips `<button role="button">` con `aria-pressed`; botón `btn` con `aria-label` dinámico |
| Keyboard interaction | Clic/`Enter`/`Espacio` seleccionan chip; Tab no cambia selección; Tab a `[Revisar artefacto]` conserva selección; `Escape` en chip no pierde selección |
| Label / aria-label | Chip: `Gate: {stage}` / `Gate: sin gates` / `Gate: error` (sin corchetes; los corchetes son notación visual de los mockups ASCII, no parte del texto visible); botón habilitado: `Revisar artefacto de {stage}`; deshabilitado sin Gates o sin sesión: `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`; deshabilitado con error de lectura (`aidlc-state.md` ilegible): `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).`; deshabilitado con Gate sin artefacto: `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.`; `aria-label` y tooltip se recalculan al cambiar el chip seleccionado |
| Contrast ratio | AA; selección con icono + borde además de color |
| Screen reader | `aria-pressed="true"` en seleccionado; nombre accesible del botón nombra el artefacto o el motivo de deshabilitado y se actualiza al cambiar de chip |
| Focus management | Foco visible; selección persiste al mover foco |

### Usage Example

```html
<GateChipGroup [gates]="gates()" [sessionActive]="sessionActive()" [selectedId]="selectedGate()" (select)="onSelectGate($event)" />
<ReviewArtifactButton [disabled]="!sessionActive() || !artifactAvailable()" [sessionActive]="sessionActive()" [artifactLabel]="artifactLabel()" (open)="openArtifact()" />
```

---

## [QuickCommandBar]

| Field | Value |
|---|---|
| Component | `QuickCommandBar` |
| Description | Barra de comandos rápidos (`Approve`, `Looks correct`, `Continue` envían de inmediato; `Request Changes` inserta el prefijo `Request Changes: ` en la línea de entrada de `xterm` sin enviarlo) y botón `[...]` de Más comandos. |
| Category | action / feedback |

**Nota de trazabilidad (AC4.2.1)**: `AC4.2.1` de `stories.md` ya quedó alineado en `stories.md`: pulsar `Request Changes` inserta el prefijo `Request Changes: ` en la línea de entrada de `xterm` (modo `insert` de `quick-commands.ts`) sin enviar; el envío de la respuesta ocurre cuando el operador completa el texto en `xterm` y pulsa `Enter`. `Approve`, `Looks correct` y `Continue` mantienen el envío inmediato de AC4.2.1 y se confirman en `aria-live="polite"` con `Respuesta enviada: {comando}`; tras enviar `Request Changes` con `Enter` se confirma con `Respuesta enviada: Request Changes`.

### States

| State | Description | Trigger |
|---|---|---|
| default | Botones habilitados según sesión y Gate; `[Request Changes]` enfoca/inserta prefijo en xterm | sesión activa con Gate o modo manual |
| manual / error (aidlc-state.md) | Con sesión activa en modo manual (`Gate no detectado`) o con `aidlc-state.md` ilegible (`Gate: error`), `Approve`, `Request Changes`, `Looks correct`, `Continue` y `[...]` permanecen habilitados para mantener la ventana operativa (AC3.2.5, NFR4) | `sessionActive = true` y (`manualMode = true` o error de lectura de `aidlc-state.md`) |
| disabled (botones de respuesta) | `Approve`, `Request Changes`, `Looks correct`, `Continue` deshabilitados con `aria-disabled="true"` sin `disabled` nativo (enfocables, tooltip vía `aria-describedby`, ignoran clic/`Enter`/`Espacio`) y tooltip `Inicia una sesión para usar este control.` sin sesión activa, o `Disponible cuando haya un Gate pendiente.` sin Gate pendiente en modo normal | sin sesión activa o sin Gate pendiente en modo normal |
| disabled (botón `[...]`) | `[...]` deshabilitado únicamente sin sesión activa, con `aria-disabled="true"` sin `disabled` nativo (enfocable, tooltip vía `aria-describedby`, ignora clic/`Enter`/`Espacio`) y tooltip `Inicia una sesión para usar este control.`; con sesión activa permanece habilitado aunque no haya Gate pendiente | `sessionActive = false` |
| error | Fallo de envío con error inline `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.`; no se borra el contenido que el operador estaba redactando en la línea de entrada de `xterm` | envío fallido |
| loading | Botón pulsado muestra estado ocupado breve durante envío inmediato | envío en curso |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| sessionActive | `boolean` | yes | `false` | Si es `false`, respuestas y `[...]` quedan deshabilitados con `aria-disabled="true"` y tooltip `Inicia una sesión para usar este control.`; con `true`, `[...]` permanece habilitado siempre y las respuestas se habilitan según `gatePending` o `manualMode` |
| gatePending | `boolean` | no | `false` | Habilita respuestas con Gate o modo manual |
| manualMode | `boolean` | no | `false` | Modo manual "Gate no detectado"; también cubre `aidlc-state.md` ilegible (`Gate: error`), manteniendo respuestas y `[...]` habilitados con sesión activa (AC3.2.5, NFR4) |
| commands | `string[]` | no | `['Approve','Request Changes','Looks correct','Continue']` | Etiquetas literales; `Approve`, `Looks correct` y `Continue` envían de inmediato; `Request Changes` inserta prefijo para editar en xterm |
| requestChangesPrefix | `string` | no | `'Request Changes: '` | Prefijo que inserta `Request Changes` en la línea de entrada de `xterm` sin enviarlo |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| respond | `output<string>()` / `EventEmitter<string>` | Emite la respuesta rápida enviada (`Approve`, `Looks correct`, `Continue`) para enviarla de inmediato a la sesión |
| insertToXterm | `output<string>()` / `EventEmitter<string>` | Emite el prefijo `"Request Changes: "` para insertarlo en la línea de entrada de `xterm` sin enviar |
| moreRequested | `output<void>()` / `EventEmitter<void>` | Abre `[MoreCommandsMenu]` |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Botones con scroll horizontal si no caben; `[...]` fijo al final |
| Ancho amplio (>=1024 px) | Fila única con separación `[8px]` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Botones nativos `<button>`; separador visual del aviso |
| Keyboard interaction | Tab y `Enter`/`Espacio`; `Approve`/`Looks correct`/`Continue` envían al activar; `Request Changes` inserta `Request Changes: ` en la línea de entrada de xterm y mueve el foco a xterm para completar y pulsar `Enter`; `[...]` abre Más comandos con `aria-haspopup="menu"`; sin sesión `[...]` no abre menú |
| Label / aria-label | `[...]` `aria-label="Más comandos"`; `Request Changes` `aria-label="Insertar prefijo Request Changes en la terminal"`; botones deshabilitados con `aria-disabled="true"` y tooltip (sin sesión: `Inicia una sesión para usar este control.`; sin Gate en respuestas: `Disponible cuando haya un Gate pendiente.`) |
| Contrast ratio | AA 4.5:1 / 3:1 |
| Screen reader | El texto del aviso `aria-live` está fuera de los botones; no se mezcla |
| Focus management | Foco visible; tras enviar, el foco permanece en el botón o vuelve a xterm según flujo |

### Usage Example

```html
<QuickCommandBar
  [sessionActive]="sessionActive()"
  [gatePending]="gatePending()"
  [manualMode]="manualMode()"
  [requestChangesPrefix]="'Request Changes: '"
  (respond)="sendResponse($event)"
  (insertToXterm)="insertIntoXterm($event)"
  (moreRequested)="openMoreCommands()"
/>
```

---

## [WaitingNoticeBar]

| Field | Value |
|---|---|
| Component | `WaitingNoticeBar` |
| Description | Barra de aviso accesible "esperando tu respuesta" con `aria-live="polite"`. |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| empty | No se renderiza (sin sesión o sin Gates) | sin sesión activa |
| default | `El agente espera tu respuesta: Approve / Request Changes` | sesión activa + 1 Gate |
| multiple | `El agente espera tu respuesta: {N} Gates pendientes` | sesión activa + 2+ Gates |
| manual | `Modo manual: responde con los comandos rápidos` | Gate no detectado |
| error | `No se pudo leer el estado de Gates (aidlc-state.md).` (rol/canal: `role="status"` + `aria-live="polite"`); el header muestra `Gate: error` y los botones de respuesta y `[...]` permanecen habilitados en modo manual (AC3.2.5, NFR4) | fallo al leer `aidlc-state.md` (`error === true`) |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| visible | `boolean` | yes | `false` | Solo con sesión activa y Gate pendiente, modo manual o error de lectura. |
| gateCount | `number` | no | `0` | Número de Gates pendientes |
| options | `string[]` | no | `['Approve', 'Request Changes']` | Opciones de respuesta disponibles; el valor por defecto compone el copy exacto `El agente espera tu respuesta: Approve / Request Changes` |
| manual | `boolean` | no | `false` | Modo manual (`manual: true`) |
| error | `boolean` | no | `false` | Distingue el fallo de lectura de `aidlc-state.md` del modo manual (`manual: true`); cuando `error === true`, renderiza el texto exacto `No se pudo leer el estado de Gates (aidlc-state.md).` con `role="status"` y `aria-live="polite"` |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Texto con wrap a una línea adicional |
| Ancho amplio (>=1024 px) | Barra de una línea entre comandos y búsqueda |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `aria-live="polite"` y `role="status"` |
| Keyboard interaction | No interactivo |
| Label / aria-label | Texto visible completo; no incluye botones de respuesta |
| Contrast ratio | AA 4.5:1; fondo/borde diferenciados |
| Screen reader | Anuncia cambios de estado sin interrumpir; texto separado de los botones |
| Focus management | No aplica |

### Usage Example

```html
<!-- Caso normal/manual: [error]="false" -->
<WaitingNoticeBar
  [visible]="noticeVisible()"
  [gateCount]="gates().length"
  [options]="['Approve', 'Request Changes']"
  [manual]="manualMode()"
  [error]="gateStateError()"
/>
<!-- Omitir [options] usa el valor por defecto ['Approve', 'Request Changes'], que compone el texto exacto del aviso con 1 Gate -->
<!-- Caso error de lectura de aidlc-state.md (error = true): muestra "No se pudo leer el estado de Gates (aidlc-state.md)." con role="status" y aria-live="polite" -->
<WaitingNoticeBar [visible]="true" [error]="true" />
```

---

## [TerminalSearchBar]

| Field | Value |
|---|---|
| Component | `TerminalSearchBar` |
| Description | Búsqueda en la salida de xterm con siguiente/anterior, contador y resaltado; se abre con `Ctrl+F` o desde el menú de ventana `[⋮] > Buscar en la terminal` solo con sesión activa; sin sesión `Ctrl+F` se ignora y `Buscar en la terminal` está deshabilitado. |
| Category | input / navigation |

### States

| State | Description | Trigger |
|---|---|---|
| closed | Oculta; se abre con `Ctrl+F` o desde el menú de ventana `[⋮] > Buscar en la terminal` | `Ctrl+F` o menú de ventana `[⋮] > Buscar en la terminal` con sesión activa |
| no-session | Sin sesión activa no hay `xterm` con salida montado: `Ctrl+F` se ignora sin abrir la barra ni disparar error; `[⋮] > Buscar en la terminal` queda deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para buscar en la salida.` | `sessionActive = false` |
| default | Campo + Anterior/Siguiente + contador | búsqueda activa |
| empty | `0 resultados` cuando no hay coincidencias | término sin coincidencias |
| error | `No se pudo inicializar la búsqueda en la terminal.` (u otro `errorMessage`) en `role="status"` / `aria-live="polite"` | `errorMessage` presente / error de addon |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| open | `boolean` | no | `false` | Visibilidad de la barra |
| query | `string` | no | `''` | Término de búsqueda |
| resultCount | `number` | no | `0` | Coincidencias |
| currentIndex | `number` | no | `0` | Coincidencia actual |
| errorMessage | `string` | no | `''` | Cuando está presente, activa el estado `error` y renderiza el mensaje (por defecto `No se pudo inicializar la búsqueda en la terminal.`) en `role="status"` / `aria-live="polite"` |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| search | `output<string>()` / `EventEmitter<string>` | Emite el término de búsqueda |
| next | `output<void>()` / `EventEmitter<void>` | Avanza a la siguiente coincidencia al pulsar `Siguiente` o `Enter` |
| previous | `output<void>()` / `EventEmitter<void>` | Retrocede a la coincidencia anterior al pulsar `Anterior` o `Shift+Enter` |
| close | `output<void>()` / `EventEmitter<void>` | Cierra la barra de búsqueda |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Controles compactos con wrap |
| Ancho amplio (>=1024 px) | Una línea sobre xterm |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="search"` con `<label>` visible |
| Keyboard interaction | Con sesión activa, `Ctrl+F` o `[⋮] > Buscar en la terminal` abre/enfoca la barra; sin sesión `Ctrl+F` se ignora y `Buscar en la terminal` está deshabilitado con tooltip; `Siguiente`/`Enter` emiten `next`, `Anterior`/`Shift+Enter` emiten `previous`; `Escape` emite `close` y devuelve foco a xterm |
| Label / aria-label | Etiqueta visible `Buscar` (`<label for="terminal-search-input">`) asociada al campo; `aria-label="Buscar en la salida de la terminal"`, placeholder `Buscar en la salida...`; botón `[x]` con `aria-label="Cerrar búsqueda"` |
| Contrast ratio | AA 4.5:1 texto y borde de campo 3:1 |
| Screen reader | Contador `1 de N` con `aria-live="polite"`; `0 resultados` explícito; estado `error` (`errorMessage`) en `role="status"` / `aria-live="polite"` |
| Focus management | Foco al campo al abrir; retorno a xterm al cerrar |

### Usage Example

```html
<TerminalSearchBar [open]="searchOpen()" [query]="query()" [errorMessage]="searchError()" (search)="onSearch($event)" (next)="nextMatch()" (previous)="previousMatch()" (close)="closeSearch()" />
```

---

## [LauncherMenu] y [CommandHistoryList]

| Field | Value |
|---|---|
| Component | `LauncherMenu` + `CommandHistoryList` |
| Description | Menú de inicio con lanzadores permitidos, último lanzador destacado e historial accionable de hasta 20 comandos. Con sesión activa, `[> Iniciar]` sigue habilitado para abrir el menú y consultar el historial, pero los lanzadores quedan deshabilitados. |
| Category | navigation / action |

### States

| State | Description | Trigger |
|---|---|---|
| closed | Menú cerrado | por defecto / `Escape` |
| open | `role="menu"` con lanzadores e historial; `[> Iniciar]` habilitado | clic/`Enter`/`Espacio` en `[> Iniciar]` |
| session-active | Con sesión activa: `[> Iniciar]` sigue habilitado; lanzadores con `aria-disabled="true"` sin `disabled` nativo (enfocables, tooltip vía `aria-describedby`, ignoran clic/`Enter`/`Espacio`) y tooltip `Hay una sesión activa. Detenla para iniciar otro lanzador.`; historial accionable habilitado | sesión activa al abrir el menú |
| empty | Historial vacío: `Sin comandos recientes` | sin historial o `localStorage` no disponible |
| loading | `Cargando historial de comandos...` (rol/canal: `role="status"`) | `historyLoading = true` / lectura de `localStorage` en curso |
| partial | Historial corrupto: se ignora y se ve vacío | localStorage corrupto |
| error | Lanzador rechazado: el menú **no** renderiza `Elegir lanzador` dentro de sí mismo; el menú se cierra y el mensaje de error junto con el botón `Elegir lanzador` se delegan a `[InlineAlert]`, que vuelve a abrir `[> Iniciar]` y enfoca el primer lanzador permitido | 400 RFC 9457 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| open | `boolean` | no | `false` | Visibilidad del menú desplegable (estados `closed`/`open`) |
| launchers | `{ label, command }[]` | yes | `[opencode, claude, kiro-cli, Otro (solo terminal)]` | Solo lanzadores permitidos; deshabilitados si `sessionActive` es `true` |
| lastLauncher | `string \| null` | no | `null` | Último lanzador guardado |
| history | `string[]` | no | `[]` | Hasta 20 comandos recientes; cada entrada es accionable (inserta en xterm sin enviar) |
| historyLoading | `boolean` | no | `false` | Dispara el estado `loading` con `Cargando historial de comandos...` (`role="status"`) |
| sessionActive | `boolean` | yes | `false` | Con `true`, `[> Iniciar]` y el menú siguen disponibles para consultar historial; lanzadores deshabilitados con `aria-disabled="true"` |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| historySelect | `EventEmitter<string>` / `output<string>()` | Emite el comando seleccionado del historial para insertarlo en la línea de entrada de `xterm` sin enviarlo; cierra el menú y devuelve foco a `xterm` |
| start | `EventEmitter<string>` / `output<string>()` | Emite el ID/nombre del lanzador permitido elegido |
| close | `EventEmitter<void>` / `output<void>()` | Emite al cerrar el menú |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Menú con `max-height` y scroll interno |
| Ancho amplio (>=1024 px) | Menú bajo `[> Iniciar]` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="menu"`, `role="menuitem"`, flechas/`Enter`/`Escape`; disparador `aria-haspopup="menu"` y `aria-expanded` |
| Keyboard interaction | Flechas navegan entre lanzadores e historial; `Enter`/`Espacio` inician un lanzador habilitado o insertan una entrada del historial en xterm (sin enviar) y cierran el menú; lanzadores deshabilitados no se activan; `Escape` cierra y devuelve foco a `[> Iniciar]` |
| Label / aria-label | `aria-label="Iniciar sesión de terminal"`; último lanzador con icono de check + `(Último)`; lanzadores con sesión activa: `aria-disabled="true"` + tooltip `Hay una sesión activa. Detenla para iniciar otro lanzador.`; entrada de historial: texto del comando y `aria-label="Insertar comando en la terminal: {comando}"` |
| Contrast ratio | AA 4.5:1; selección/hover no solo color |
| Screen reader | Anuncia `Último`, estado deshabilitado de lanzadores con sesión activa, historial accionable y estado vacío |
| Focus management | Foco al primer elemento del menú al abrir; al activar historial, cierra el menú y devuelve foco a la línea de entrada de xterm; al cerrar con `Escape`, retorno a `[> Iniciar]` |

### Usage Example

```html
<LauncherMenu
  [launchers]="launchers"
  [lastLauncher]="lastLauncher()"
  [history]="history()"
  [sessionActive]="sessionActive()"
  [open]="launcherOpen()"
  (start)="startSession($event)"
  (historySelect)="insertCommandIntoXterm($event)"
  (close)="closeLauncherMenu()"
/>
```

---

## [WindowMenuButton] y [WindowMenu]

| Field | Value |
|---|---|
| Component | `WindowMenuButton` (`[⋮]`) + `WindowMenu` |
| Description | Menú de ventana con Exportar buffer, Copiar selección, Limpiar terminal, Buscar en la terminal (tooltip/atajo `Ctrl+F`) y Detener sesión. |
| Category | navigation / action |

**Cierre sin sesión (`[x]`)**: con sesión activa, `[x]` abre `ConfirmationDialogComponent`; sin sesión activa, `[x]` cierra/oculta inmediatamente la ventana flotante sin diálogo de confirmación. Este cierre inmediato sin confirmación es el **comportamiento solicitado/nuevo** para esta mejora (distinto de la implementación actual, que siempre abre el diálogo de confirmación aunque la sesión esté detenida). La ventana se reabre con el botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, cuyo `aria-expanded` pasa a `false` al cerrarse la ventana; distinto del botón `Abrir terminal`), que reabre la terminal del agente; al cerrarse/ocultarse la ventana, el foco se mueve a ese control.

### States

| State | Description | Trigger |
|---|---|---|
| closed | Menú cerrado | por defecto / `Escape` |
| open | `role="menu"` visible con Buscar en la terminal (tooltip/atajo `Ctrl+F`) y el resto de acciones | clic/`Enter`/`Espacio` en `[⋮]` |
| disabled/partial | Sin sesión activa: `Exportar buffer`, `Copiar selección`, `Limpiar terminal` y `Detener sesión` deshabilitados con `aria-disabled="true"` sin `disabled` nativo (enfocables, tooltip vía `aria-describedby`, ignoran clic/`Enter`/`Espacio`) y tooltip `Inicia una sesión para usar este control.`; `Buscar en la terminal` deshabilitado con `aria-disabled="true"` sin `disabled` nativo y tooltip `Inicia una sesión para buscar en la salida.` | sin sesión activa |
| error | Fallo de exportación o copia con mensaje claro; los fallos al detener la sesión se gestionan exclusivamente en el estado de error de `[ConfirmationDialog]` | error de navegador o backend |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| sessionActive | `boolean` | yes | `false` | Habilita acciones que requieren sesión |
| hasSelection | `boolean` | no | `false` | Estado para Copiar selección |
| open | `boolean` | no | `false` | Visibilidad |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| toggle | `EventEmitter<void>` / `output<void>()` | Abre/cierra el menú `[⋮]` (disparado por `WindowMenuButton`) |
| search | `EventEmitter<void>` / `output<void>()` | Acción `Buscar en la terminal`: abre la barra de búsqueda `[TerminalSearchBar]` (mismo efecto que `Ctrl+F`) |
| export | `EventEmitter<void>` / `output<void>()` | Exporta el buffer de la terminal |
| copy | `EventEmitter<void>` / `output<void>()` | Copia la selección actual |
| clear | `EventEmitter<void>` / `output<void>()` | Limpia la salida visible de `xterm` |
| stop | `EventEmitter<void>` / `output<void>()` | Abre la confirmación para detener la sesión |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Menú con scroll si excede alto de ventana |
| Ancho amplio (>=1024 px) | Menú anclado a `[⋮]` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="menu"`/`menuitem`; `[⋮]` `aria-label="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded` |
| Keyboard interaction | Flechas, `Enter`/`Espacio`, `Escape` cierra y devuelve foco a `[⋮]` |
| Label / aria-label | Textos exactos de la tabla de copy; iconos decorativos `aria-hidden="true"` |
| Contrast ratio | AA 4.5:1 / 3:1 |
| Screen reader | Anuncia acción y confirmación breve en `aria-live`; errores en `role="alert"` |
| Focus management | Foco al primer ítem al abrir; retorno a `[⋮]` al cerrar |

### Usage Example

```html
<WindowMenuButton [open]="windowMenuOpen()" (toggle)="toggleWindowMenu()" />
<WindowMenu [open]="windowMenuOpen()" [sessionActive]="sessionActive()" (export)="exportBuffer()" (copy)="copySelection()" (clear)="clearTerminal()" (search)="openSearchBar()" (stop)="requestStop()" />
```

---

## [MoreCommandsMenu]

| Field | Value |
|---|---|
| Component | `MoreCommandsMenu` (`[...]`) |
| Description | Menú Más comandos con comandos secundarios y atajos, separado del menú de ventana. Activar un ítem (`Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park`) envía el comando de inmediato a la sesión (siguiendo `quick-commands.ts`). |
| Category | navigation / action |

### States

| State | Description | Trigger |
|---|---|---|
| closed | Menú cerrado | por defecto / `Escape` |
| open | `role="menu"` visible con Done, Go, aidlc --doctor, /aidlc --status, /aidlc --version, Park; activar un ítem envía el comando de inmediato a la sesión y cierra el menú | clic/`Enter`/`Espacio` en `[...]` con sesión activa |
| disabled | Sin sesión activa: botón `[...]` deshabilitado con `aria-disabled="true"` sin `disabled` nativo (enfocable, tooltip vía `aria-describedby`, ignora clic/`Enter`/`Espacio`) y tooltip `Inicia una sesión para usar este control.`; el menú no se abre y los comandos no se lanzan | `sessionActive = false` |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| open | `boolean` | no | `false` | Visibilidad |
| commands | `string[]` | no | ver tabla de copy | Comandos y atajos; cada ítem se envía de inmediato a la sesión al activarse |
| sessionActive | `boolean` | yes | `false` | Habilita `[...]` y el menú; si es `false`, botón deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para usar este control.` |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| run | `output<string>()` / `EventEmitter<string>` | Emite el comando seleccionado para ejecutarlo de inmediato en la sesión activa (sin insertarlo para edición) y cierra el menú |
| close | `output<void>()` / `EventEmitter<void>` | Emite al cerrar el menú |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Menú con scroll interno si hace falta |
| Ancho amplio (>=1024 px) | Anclado a `[...]` |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="menu"`/`menuitem`; `[...]` `aria-label="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded`; sin sesión `aria-disabled="true"` |
| Keyboard interaction | Flechas, `Enter`/`Espacio` activan el ítem y envían el comando de inmediato a la sesión; `Escape` cierra y devuelve foco a `[...]`; solo un menú abierto a la vez; sin sesión `[...]` no se activa ni abre menú |
| Label / aria-label | `aria-label="Más comandos"`; textos literales de comandos; ítems con `aria-label="Enviar comando a la terminal: {comando}"`; deshabilitado sin sesión: tooltip `Inicia una sesión para usar este control.` |
| Contrast ratio | AA 4.5:1 / 3:1 |
| Screen reader | Anuncia apertura/cierre y comandos |
| Focus management | Foco al primer ítem; retorno a `[...]` |

### Usage Example

```html
<!-- runCommand envía el comando de inmediato a la sesión (quick-commands.ts) -->
<MoreCommandsMenu [open]="moreOpen()" [sessionActive]="sessionActive()" (run)="runCommand($event)" (close)="closeMoreMenu()" />
```

---

## [ConfirmationDialog]

| Field | Value |
|---|---|
| Component | `ConfirmationDialogComponent` (reutilizado) |
| Description | Diálogo modal de confirmación para Detener sesión y cerrar `[x]` con sesión activa; `[x]` sin sesión activa no abre este diálogo y cierra/oculta la ventana flotante inmediatamente. Confirmar `Detener sesión` deja la ventana abierta en estado vacío; confirmar `Cerrar y detener` cierra/oculta la ventana flotante. |
| Category | feedback / dialog |

### States

| State | Description | Trigger |
|---|---|---|
| closed | Sin diálogo | por defecto |
| open | `role="dialog"` con `aria-modal="true"` | clic en Detener sesión o `[x]` con sesión activa |
| confirmed (Detener sesión) | Detiene la sesión PTY y mantiene la ventana flotante abierta en estado vacío | confirmar `Detener sesión` en el diálogo abierto desde `[⋮] > Detener sesión` |
| confirmed (Cerrar y detener) | Detiene la sesión PTY y cierra/oculta la ventana flotante; mismo punto de reapertura en `/app/terminal` que `[x]` sin sesión (botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, cuyo `aria-expanded` pasa a `false` al cerrarse la ventana; distinto del botón `Abrir terminal`), que reabre la terminal del agente, que recibe el foco) | confirmar `Cerrar y detener` en el diálogo abierto desde `[x]` con sesión activa |
| closed (sin sesión) | `[x]` sin sesión activa cierra/oculta inmediatamente la ventana flotante sin mostrar diálogo de confirmación (comportamiento solicitado/nuevo para esta mejora, distinto de la implementación actual que siempre abre confirmación); se reabre con el botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, cuyo `aria-expanded` pasa a `false` al cerrarse la ventana; distinto del botón `Abrir terminal`), que reabre la terminal del agente, que recibe el foco | clic en `[x]` con `sessionActive = false` |
| error | Fallo al detener: el diálogo modal muestra `No se pudo detener la sesión. La sesión sigue activa.` en `role="alert"`; el foco se coloca en el mismo botón principal de confirmación (`Detener sesión` o `Cerrar y detener`, según el origen), que permanece habilitado y pulsable para reintentar, y se puede cancelar con `Escape` o `Cancelar`; la ventana y la sesión no se cierran/ocultan por el fallo | error del backend |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title | `string` | yes | `'Detener sesión'` / `'Cerrar ventana'` | Título del diálogo |
| message | `string` | yes | ver tabla de copy | Explica consecuencias |
| confirmLabel | `string` | yes | `'Detener sesión'` / `'Cerrar y detener'` | Acción primaria |
| cancelLabel | `string` | no | `'Cancelar'` | Acción secundaria |
| errorMessage | `string` | no | `''` | Cuando está presente, se renderiza dentro del diálogo con `role="alert"` (p. ej. `No se pudo detener la sesión. La sesión sigue activa.`) |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| confirmed | `output<void>()` / `EventEmitter<void>` | Emite al confirmar `Detener sesión` o `Cerrar y detener` |
| cancelled | `output<void>()` / `EventEmitter<void>` | Emite al pulsar `Cancelar` o `Escape` |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | `max-width` con margen `[16px]` y scroll interno si hace falta |
| Ancho amplio (>=1024 px) | Centrado sobre la ventana |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`/`aria-describedby` |
| Keyboard interaction | Foco atrapado en el diálogo; `Escape`/Cancelar cierran sin detener sesión; `Enter` activa el botón enfocado |
| Label / aria-label | Título y mensaje visibles; botones con texto completo |
| Contrast ratio | AA 4.5:1 / 3:1 |
| Screen reader | Anuncia título y mensaje al abrir |
| Focus management | Foco inicial en el botón `Cancelar`; al cancelar (`Cancelar` o `Escape`) el foco vuelve al disparador (`[⋮]` o `[x]`); al cerrar/ocultar la ventana (`Cerrar y detener` confirmado o `[x]` sin sesión) el disparador `[x]` deja de existir y el foco se mueve al botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, cuyo `aria-expanded` pasa a `false` al cerrarse la ventana; distinto del botón `Abrir terminal`), que reabre la terminal del agente; tras un fallo al detener el foco pasa al botón principal de confirmación (`Detener sesión` o `Cerrar y detener`, según el origen), que permanece habilitado y pulsable para reintentar, y `Escape`/`Cancelar` siguen disponibles |

### Usage Example

```html
<ConfirmationDialogComponent
  [title]="confirmTitle()"
  [message]="confirmMessage()"
  [confirmLabel]="confirmLabel()"
  [cancelLabel]="'Cancelar'"
  [errorMessage]="dialogError()"
  (confirmed)="confirmStop()"
  (cancelled)="cancelStop()"
/>
```

---

## [InlineAlert] y [FeedbackRegion]

| Field | Value |
|---|---|
| Component | `InlineAlert` + `FeedbackRegion` |
| Description | Franja inline para errores de API/allowlist/PTY y región `aria-live`/toast no intrusivo para confirmaciones breves. |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| hidden | Sin alerta ni aviso | estado normal |
| error | Icono de alerta + texto claro + acción (`Elegir lanzador` en lanzador no permitido; `Reintentar` en el resto); la falla al detener sesión se muestra en el diálogo modal, no inline | error de API/allowlist/PTY/export/copy |
| success | Confirmación breve en `aria-live="polite"` | copiar/exportar/limpiar/responder |
| loading | Mensaje de carga (`Conectando...`) | carga inicial |
| partial | Aviso no bloqueante (PiP no disponible, `Gate no detectado`, historial vacío) | degradación |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| kind | `'error' \| 'success' \| 'info' \| 'warning'` | yes | `'info'` | Tipo de mensaje |
| message | `string` | yes | — | Texto exacto de la tabla de copy |
| retryLabel | `string \| null` | no | `'Reintentar'` | Acción de reintento si aplica |
| live | `'polite' \| 'assertive'` | no | `'polite'` | Región aria-live |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| retry | `output<void>()` / `EventEmitter<void>` | Emite al pulsar la acción `Reintentar` o `Elegir lanzador` |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Texto con wrap; botón debajo si no cabe |
| Ancho amplio (>=1024 px) | Franja horizontal sobre comandos/terminal |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Error `role="alert"`; confirmación `aria-live="polite"`; carga `role="status"` |
| Keyboard interaction | `Reintentar` y acciones enfocables; `Escape` no descarta errores críticos |
| Label / aria-label | Texto visible y accesible; iconos decorativos `aria-hidden` |
| Contrast ratio | AA 4.5:1 / 3:1; icono + texto además de color |
| Screen reader | Anuncia sin mover el foco inesperadamente |
| Retry action | Acción del botón por tipo de error: **lanzador rechazado (RFC 9457/allowlist)** → el botón se etiqueta `Elegir lanzador` (no `Reintentar`); no reenvía la misma petición rechazada; abre el menú `[> Iniciar]` y enfoca el primer lanzador permitido. **Fallo de conexión/PTY** → botón `Reintentar`; reintenta iniciar la sesión con el último lanzador permitido y enfoca `[> Iniciar]` (o `xterm` si la sesión abre correctamente). **Fallo al cargar estado/métricas** → botón `Reintentar`; repite la consulta de estado y mantiene el foco en `Reintentar` (o lo devuelve al chip de estado si la alerta se cierra). |
| Focus management | Tras `Elegir lanzador`/`Reintentar`, el foco sigue la regla de `Retry action` por tipo de error: primer lanzador permitido en `[> Iniciar]` (allowlist), `[> Iniciar]` o `xterm` (conexión/PTY), o `Reintentar`/chip de estado (carga de estado/métricas) |

### Usage Example

```html
<InlineAlert [kind]="alertKind()" [message]="alertMessage()" (retry)="retryLastAction()" />
<FeedbackRegion [message]="toastMessage()" [live]="'polite'" />
```

---

## [TerminalXtermArea]

| Field | Value |
|---|---|
| Component | `TerminalXtermArea` (parte de `AgentTerminalComponent`) |
| Description | Área xterm con sesión PTY, enlaces de rutas del proyecto, búsqueda, selección y exportación/copia/limpieza. |
| Category | display / input |

### States

| State | Description | Trigger |
|---|---|---|
| empty | Mensaje en dos líneas: `No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.` / `La sesión se abrirá en esta terminal.` | `state = 'idle'` |
| loading | `Cargando estado de la terminal...` | `state = 'loading'` |
| active | Sesión PTY visible con salida | `state = 'active'` (`/api/agent/start` OK o sesión existente) |
| error | Sesión no disponible con mensaje y `Reintentar` | `state = 'error'` (fallo de PTY/API) |
| partial | Rutas fuera del proyecto no abren enlace; PiP no soportado | estado degradado |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| sessionActive | `boolean` | yes | `false` | Booleano de sesión; el estado visible se determina con `state` (`idle`/`loading`/`active`/`error`) |
| state | `'idle' \| 'loading' \| 'active' \| 'error'` | no | `'idle'` | Distingue inequívocamente estado vacío (`idle`), carga (`Cargando estado de la terminal...`), sesión activa (`active`) y error (`Sesión no disponible` con botón `Reintentar`) |
| buffer | `string` | no | `''` | Buffer de salida |
| projectRoot | `string \| null` | no | `null` | Confina rutas clicables al proyecto |

### Outputs / Events

| Output | Type | Description |
|---|---|---|
| pathOpen | `output<string>()` / `EventEmitter<string>` | Emite la ruta/enlace detectado al hacer clic |
| retry | `output<void>()` / `EventEmitter<void>` | Emite al pulsar `Reintentar` en el estado `error` |

### Responsive Behaviour

| Ancho de ventana | Behaviour |
|---|---|
| Ancho estrecho (640–767 px, mínimo 640 px) | Envoltura y controles compactos o scroll horizontal accesible si hace falta; sin layout móvil |
| Ancho medio (768–1023 px) | Ajuste `FitAddon`; scroll interno |
| Ancho amplio (>=1024 px) | Ocupa el resto de la ventana bajo barras |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `<main>` con `aria-label="Salida de la terminal"` |
| Keyboard interaction | Tab entra en xterm; atajo de búsqueda; enlaces de rutas enfocables; `Escape` sale de búsqueda |
| Label / aria-label | `aria-label="Salida de la terminal"`; enlaces con texto visible de la ruta |
| Contrast ratio | Colores del tema xterm con contraste AA; foco visible en enlaces |
| Screen reader | Enlaces enfocables con ruta visible; estado vacío/carga/error en regiones accesibles |
| Focus management | Foco al área al abrir sesión; retorno tras cerrar búsqueda/menús |

### Usage Example

```html
<TerminalXtermArea [sessionActive]="sessionActive()" [state]="xtermState()" [buffer]="buffer()" [projectRoot]="projectRoot()" (pathOpen)="openProjectFile($event)" (retry)="retryStart()" />
```

---

## Tabla de copy exacto (español)

> **Notación de corchetes**: los corchetes `[...]` que aparecen en los mockups ASCII son únicamente notación visual de los wireframes/mockups; **no** forman parte del texto visible real. El texto visible del chip de Gate y del indicador compacto se escribe sin corchetes: `Gate: sin gates`, `Gate: {stage}`, `Gate: {N} pendientes`, `Gate: no detectado`, `Gate: error`.

### Etiquetas, títulos y controles

| Elemento | Texto visible | aria-label / tooltip |
|---|---|---|
| Título ventana | `Terminal del agente` | `h2` referenciado por `aria-labelledby` |
| Botón iniciar | `Iniciar` (icono `fa-play`) | `Iniciar sesión de terminal`; permanece habilitado con sesión activa para abrir el menú y consultar el historial |
| Menú inicio | — (sin título visible; el menú no renderiza texto `Iniciar (abierto)`) | `aria-label="Menú de lanzadores"` |
| Último lanzador | `(Último)` | `Último lanzador usado: {launcher}` |
| Lanzadores | `opencode`, `claude`, `kiro-cli`, `Otro (solo terminal)` | `Iniciar con {launcher}`; con sesión activa: `aria-disabled="true"` y tooltip `Hay una sesión activa. Detenla para iniciar otro lanzador.` |
| Historial | `Historial de comandos` | `Historial de comandos recientes, más reciente primero; activa una entrada para insertarla en la terminal` |
| Entrada de historial | `{comando}` | `Insertar comando en la terminal: {comando}`; clic/`Enter`/`Espacio` inserta en `xterm` sin enviar, cierra menú y enfoca xterm |
| Historial vacío | `Sin comandos recientes` | — |
| Chip CPU/RAM | `CPU {n}%  RAM {n}%` | `Estado del sistema: CPU {n}%, RAM {n}%` |
| Chip CPU/RAM acortado (ancho 640–1023 px) | OK: `CPU {cpu}%` (p. ej. `CPU 37%`); Parcial: `CPU {cpu}%` (p. ej. `CPU n/d` o `CPU 37%`); Error total: `CPU/RAM: No disponible` sin acortar | OK/Parcial: tooltip `CPU {cpu}% · RAM {ram}%` (p. ej. `CPU 37% · RAM 62%`, `CPU n/d · RAM 62%` o `CPU 37% · RAM n/d`); Error total: tooltip `No se pudieron leer las métricas de CPU y RAM.`; en todos los estados que muestran tooltip (OK, parcial y error total) es enfocable con `tabindex="0"` y `aria-describedby` apuntando a su tooltip |
| Chip carga | `Conectando...` | `Conectando con el servidor local` |
| Chip caído | `CPU/RAM: No disponible` | `Estado del sistema no disponible` |
| Chip parcial | `CPU {n}%  RAM n/d` o `CPU n/d  RAM {n}%` | `n/d` solo para la métrica parcial faltante; `Estado del sistema: CPU {n}%, RAM no disponible` / `Estado del sistema: CPU no disponible, RAM {n}%` |
| Contexto | `Contexto AI-DLC: intent {intent}` / `Fase: {phase}  Etapa: {stage}` | `Contexto AI-DLC del intent activo` |
| Contexto (carga inicial) | `Contexto AI-DLC: cargando...` | — |
| Contexto sin intent | `Sin intent activo` | — |
| Contexto ilegible | `Contexto no disponible` | — |
| Chip de Gate (carga inicial) | `Gate: ...` | — |
| Gate chip | `Gate: {stage}` | `Gate pendiente: {stage}` |
| Sin gates | `Gate: sin gates` | `Sin Gates pendientes`; también sin sesión activa aunque haya Gates pendientes en disco |
| Indicador de Gate compacto (ventana minimizada) | Sin sesión activa (`sessionActive = false`): siempre `Gate: sin gates` (sin chips) aunque haya Gates pendientes en disco (`FR4.2`/`AC4.1.2`). Solo con `sessionActive = true`: 0 Gates pendientes `Gate: sin gates`; 1 Gate pendiente `Gate: {stage}` (p. ej. `Gate: rough-mockups`); 2 o más Gates pendientes `Gate: {N} pendientes` (p. ej. `Gate: 2 pendientes`); modo manual / Gate no detectado `Gate: no detectado`; error de lectura (`aidlc-state.md` ilegible) `Gate: error` (detalle completo en la región `sr-only` `aria-live="polite"`) | Alineado con el contador del aviso `aria-live="polite"` para no desbordar la barra compacta |
| Gate no detectado | `Gate no detectado` | `No se pudo detectar un Gate claro; modo manual` |
| Gate error (`aidlc-state.md` ilegible) | `Gate: error` | `No se pudo leer el estado de Gates (aidlc-state.md).` (región `role="status"` + `aria-live="polite"`); `Revisar artefacto` deshabilitado; respuestas y `[...]` habilitados con sesión activa (modo manual) |
| Revisar artefacto | `Revisar artefacto` | Habilitado: `Revisar artefacto de {stage}`; deshabilitado sin Gates o sin sesión: `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`; deshabilitado con error de lectura (`aidlc-state.md` ilegible): `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).`; deshabilitado con Gate seleccionado sin artefacto: `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.`; `aria-label` y tooltip se recalculan al cambiar el chip seleccionado |
| Botón PiP | `PiP` (icono `fa-clone` / `fa-window-restore`) | Inactivo: `aria-pressed="false"`, `aria-label`/`title` `Abrir en Picture-in-Picture`, icono `fa-clone`; activo: `aria-pressed="true"`, `aria-label`/`title` `Cerrar Picture-in-Picture`, icono `fa-window-restore`; no soportado: `aria-disabled="true"` sin `disabled` nativo, enfocable, con explicación `Picture-in-Picture no está disponible en este navegador.` vía `aria-describedby` (ignora clic/`Enter`/`Espacio`) |
| Minimizar / restaurar ventana | Iconos `fa-chevron-down` / `fa-chevron-up` (Minimizar / restaurar ventana) | Normal: `Minimizar ventana`; minimizada: `Restaurar ventana`; glifo/icono dinámico `[-]`/`[^]` (`fa-chevron-down`/`fa-chevron-up`) |
| Maximizar / restaurar tamaño | Iconos `fa-expand` / `fa-compress` (Maximizar / restaurar tamaño) | Normal: `Maximizar ventana`; maximizada: `Restaurar tamaño`; glifo/icono dinámico `[#]`/`[<>]` (`fa-expand`/`fa-compress`) |
| Cerrar | Icono `fa-xmark` (Cerrar ventana) | `Cerrar ventana` |
| Menú ventana | Icono `fa-ellipsis-vertical` (Menú de ventana) | `Menú de ventana` |
| Más comandos | Icono `fa-ellipsis` (Más comandos) | `Más comandos`; sin sesión `aria-disabled="true"` y tooltip `Inicia una sesión para usar este control.` |
| Comandos rápidos (envío inmediato) | `Approve`, `Looks correct`, `Continue` | `Responder: {comando}`; envían la respuesta al activarse |
| Comando rápido (inserción para editar) | `Request Changes` | `Insertar prefijo Request Changes en la terminal`; inserta `Request Changes: ` en la línea de entrada de `xterm` sin enviarlo, mueve el foco a xterm para completar y enviar con `Enter` |
| Estado vacío (2 líneas) | `No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.` / `La sesión se abrirá en esta terminal.` | Región `main` vacía; sin barra de aviso |
| Estado de carga | `Cargando estado de la terminal...` | `role="status"` / `aria-live="polite"` |
| Aviso de espera | `El agente espera tu respuesta: Approve / Request Changes` / `El agente espera tu respuesta: {N} Gates pendientes` | región `aria-live="polite"` |
| Modo manual aviso | `Modo manual: responde con los comandos rápidos` | región `aria-live="polite"` |
| Búsqueda etiqueta visible | `Buscar` (`<label for="terminal-search-input">`) | — |
| Búsqueda placeholder | `Buscar en la salida...` | `Buscar en la salida de la terminal` |
| Búsqueda botones | `Anterior`, `Siguiente` | `Coincidencia anterior`, `Coincidencia siguiente` |
| Búsqueda cerrar | Icono `fa-xmark` (Cerrar búsqueda) | `Cerrar búsqueda` |
| Búsqueda contador | `{i} de {N}` / `0 resultados` | `aria-live="polite"` |
| Menú ventana ítems | `Exportar buffer`, `Copiar selección`, `Limpiar terminal`, `Buscar en la terminal`, `Detener sesión` | `Buscar en la terminal` con tooltip/atajo `Ctrl+F`; abre la barra de búsqueda con sesión activa; sin sesión deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para buscar en la salida.` |
| Más comandos ítems | `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park` | `aria-label="Enviar comando a la terminal: {comando}"`; activar un ítem envía el comando de inmediato a la sesión (siguiendo `quick-commands.ts`) y cierra el menú |
| Diálogo detener sesión | Título `Detener sesión`; mensaje `¿Detener la sesión activa? Se cerrará el proceso de terminal.`; botones `Detener sesión` / `Cancelar` | `aria-describedby` al mensaje; confirmar detiene PTY y mantiene la ventana abierta en estado vacío |
| Diálogo cerrar ventana | Título `Cerrar ventana`; mensaje `Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?`; botones `Cerrar y detener` / `Cancelar` | `aria-describedby` al mensaje; confirmar `Cerrar y detener` detiene PTY y cierra/oculta la ventana flotante; se reabre con el control existente para volver a abrir la terminal del agente en `/app/terminal` |

### Mensajes de error, avisos y confirmaciones

| Situación | Texto exacto | Rol / canal |
|---|---|---|
| Lanzador no permitido (400 RFC 9457) | `No se puede iniciar la sesión: el lanzador seleccionado no está permitido.` | inline `role="alert"` + botón `Elegir lanzador` (abre `[> Iniciar]` y enfoca el primer lanzador permitido) |
| Error de conexión/API | `No se pudo conectar con el servidor local. Revisa que el visor siga funcionando y vuelve a intentarlo.` | inline `role="alert"` + `Reintentar` |
| PTY no disponible | `La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.` | inline `role="alert"` + `Reintentar` |
| Carga de estado fallida | `No se pudo cargar el estado de la terminal.` | inline `role="alert"` + `Reintentar` |
| Error de carga tras 5 s | `La conexión está tardando más de lo esperado.` | `role="status"` + `Reintentar` |
| Error al leer estado de Gates (`WaitingNoticeBar`) | `No se pudo leer el estado de Gates (aidlc-state.md).` | `role="status"` + `aria-live="polite"` |
| Error de búsqueda en terminal (`TerminalSearchBar`) | `No se pudo inicializar la búsqueda en la terminal.` | `role="status"` + `aria-live="polite"` |
| Carga de historial (`LauncherMenu`) | `Cargando historial de comandos...` | `role="status"` |
| Falla al responder | `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.` | inline `role="alert"`; el contenido redactado en la línea de entrada de `xterm` no se borra |
| Respuesta enviada (envío inmediato) | `Respuesta enviada: {comando}` (`Approve`, `Looks correct`, `Continue`) | `aria-live="polite"` |
| Respuesta enviada (Request Changes tras Enter) | `Respuesta enviada: Request Changes` | `aria-live="polite"` |
| Error al copiar (sin selección) | `No hay texto seleccionado para copiar.` | `aria-live="polite"` / tooltip |
| Error al copiar (portapapeles) | `No se pudo copiar la selección. Revisa los permisos del portapapeles.` | inline `role="alert"` |
| Copiar selección OK | `Selección copiada al portapapeles.` | `aria-live="polite"` |
| Exportar buffer OK | `Buffer exportado como archivo .txt.` | `aria-live="polite"` |
| Exportar buffer falla | `No se pudo exportar el buffer. La sesión continúa activa.` | inline `role="alert"` |
| Limpiar terminal OK | `Terminal limpia. La sesión sigue activa.` | `aria-live="polite"` |
| Ruta fuera del proyecto | `Solo se pueden abrir rutas del proyecto.` | tooltip / inline `role="alert"` |
| Ruta inexistente | `No se pudo abrir la ruta indicada.` | `aria-live="polite"` / inline |
| Error al detener sesión (único, en diálogo modal) | `No se pudo detener la sesión. La sesión sigue activa.` | `role="alert"` dentro del diálogo modal; el control para reintentar es el mismo botón principal de confirmación (`Detener sesión` o `Cerrar y detener`, según el origen), que permanece habilitado y pulsable; el foco se coloca en ese botón principal tras mostrar el mensaje; se puede cancelar con `Escape`/`Cancelar` |
| Error desconocido | `Ocurrió un error inesperado. Inténtalo de nuevo.` | inline `role="alert"` |
| Deshabilitado sin sesión | `Inicia una sesión para usar este control.` | tooltip / `aria-describedby`; aplica explícitamente a: Botón `[...]` (Más comandos), botones de respuesta rápida (`Approve`, `Request Changes`, `Looks correct`, `Continue`) e ítems de `[WindowMenu]` `Exportar buffer`, `Copiar selección`, `Limpiar terminal` y `Detener sesión` (manteniendo para `Buscar en la terminal` su tooltip específico `Inicia una sesión para buscar en la salida.`) |
| Lanzador con sesión activa | `Hay una sesión activa. Detenla para iniciar otro lanzador.` | tooltip / `aria-describedby`; lanzadores con `aria-disabled="true"` |
| Deshabilitado sin Gate | `Disponible cuando haya un Gate pendiente.` | tooltip / `aria-describedby` |
| Buscar en la terminal deshabilitado sin sesión | `Inicia una sesión para buscar en la salida.` | tooltip / `aria-describedby`; opción `aria-disabled="true"` |
| Revisar artefacto deshabilitado sin Gates | `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.` | tooltip / `aria-describedby` |
| Revisar artefacto deshabilitado por error de lectura | `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).` | tooltip / `aria-describedby`; botón `aria-disabled="true"` sin `disabled` nativo, enfocable |
| Revisar artefacto deshabilitado con Gate sin artefacto | `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.` | tooltip / `aria-describedby`; se recalcula al cambiar chip |

## Flujos de interacción

### 1. Iniciar sesión con lanzador permitido (US1.1, US1.2, US2.1, US6.1)

1. Operador abre `/app/terminal`; ventana en estado vacío/cargando; foco en `[> Iniciar]`.
2. Pulsa `[> Iniciar]` → menú con lanzadores permitidos, último lanzador destacado e historial accionable (hasta 20, más reciente primero). Si ya hay sesión activa, `[> Iniciar]` sigue habilitado para abrir el menú y consultar el historial; los lanzadores se muestran con `aria-disabled="true"` y tooltip `Hay una sesión activa. Detenla para iniciar otro lanzador.` y no inician una nueva sesión.
3. Elige `opencode` (con sesión inactiva) → `POST /api/agent/start` con `{ command: "opencode" }`; botón/acción en estado ocupado.
4. Si la allowlist acepta y PTY abre: xterm muestra la sesión; último lanzador se guarda en `localStorage`; comandos/historial se actualizan.
5. Si el backend responde 400 RFC 9457 (lanzador rechazado) o falla la conexión/PTY: error inline; no se abre sesión falsa; se conserva cualquier sesión previa. En lanzador rechazado el botón se etiqueta `Elegir lanzador` (no `Reintentar`) y no reenvía la misma petición: abre `[> Iniciar]` y enfoca el primer lanzador permitido. En fallo de conexión/PTY el botón se etiqueta `Reintentar`: reintenta iniciar con el último lanzador permitido y enfoca `[> Iniciar]` (o `xterm` si la sesión abre correctamente).
6. En el menú de inicio, activar una entrada del historial con clic o `Enter`/`Espacio` inserta el comando en la línea de entrada de `xterm` sin enviarlo automáticamente, cierra el menú y devuelve el foco a la terminal para que el operador lo edite o pulse `Enter`.

### 2. Responder a un Gate y revisar artefacto (US3.2, US3.3, US4.1, US4.2)

1. Con sesión activa y Gate detectado, la fila 2 muestra chips de Gate y `[Revisar artefacto]`; se selecciona el primer chip por defecto.
2. La barra de aviso `aria-live="polite"` aparece debajo de comandos y encima de búsqueda; anuncia opciones o número de Gates.
3. Operador cambia selección con clic/`Enter`/`Espacio`; la selección persiste al tabular a `[Revisar artefacto]`. Cada cambio de chip recalcula `artifactAvailable`, `aria-label` y tooltip de `[Revisar artefacto]`: si el Gate seleccionado no tiene artefacto, el botón queda deshabilitado con tooltip `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.`; si no hay Gates, tooltip `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`.
4. Si el Gate seleccionado tiene artefacto y el botón está habilitado, `[Revisar artefacto]` abre el artefacto en el visor (ruta segura); si está deshabilitado no abre nada.
5. Operador pulsa `Approve`, `Looks correct` o `Continue` → la respuesta se envía de inmediato a la sesión; se muestra la confirmación breve `Respuesta enviada: {comando}` en `aria-live="polite"`; el aviso no se mezcla con botones.
6. Operador pulsa `Request Changes` → se inserta el prefijo `Request Changes: ` en la línea de entrada de `xterm` sin enviarlo; el foco pasa a xterm para que el operador complete el texto y pulse `Enter` para enviar. Al enviar con `Enter` se muestra `Respuesta enviada: Request Changes` en `aria-live="polite"`. Si el envío falla, se muestra `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.` y no se borra lo redactado en la línea de entrada de xterm.
7. Si `aidlc-state.md` no permite detectar Gate: `Gate no detectado`, modo manual, chips de respuesta habilitados; no se abre artefacto inventado.

### 3. Búsqueda, enlaces, copiar, exportar y limpiar (US5.1–US5.3, US7.2)

1. Operador abre la búsqueda con `Ctrl+F` o desde el menú de ventana `[⋮] > Buscar en la terminal` → barra visible con etiqueta visible `Buscar` y campo asociado; escribe término → resaltado y contador; `Anterior`/`Siguiente` navegan; `0 resultados` si no hay coincidencias; `Escape` cierra y devuelve foco a xterm. Sin sesión activa `Ctrl+F` se ignora sin abrir la barra ni disparar error y `Buscar en la terminal` está deshabilitado con tooltip `Inicia una sesión para buscar en la salida.`.
2. En la salida, ruta del proyecto enfocable/clickable → abre archivo en el visor; ruta fuera del proyecto o escape de raíz → no se abre, mensaje claro.
3. Menú de ventana `[⋮]` → `Copiar selección`: si hay selección, copia al portapapeles y anuncia `Selección copiada al portapapeles.`; si no hay selección → `No hay texto seleccionado para copiar.`; si `navigator.clipboard` falla → error inline claro sin romper la sesión.
4. `Exportar buffer`: descarga `.txt` con el buffer y anuncia `Buffer exportado como archivo .txt.`; si falla, error claro y sesión continúa. No se ofrece en la barra de búsqueda.
5. `Limpiar terminal`: borra vista y scrollback de xterm manteniendo la sesión PTY activa e intacta; anuncia `Terminal limpia. La sesión sigue activa.`

### 4. Detener sesión o cerrar ventana (US7.4, US7.5)

1. Menú de ventana → `Detener sesión`, o `[x]` con sesión activa → abre `ConfirmationDialogComponent` con título/mensaje exactos.
2. `Escape` o `Cancelar` cierra el diálogo sin detener la sesión y devuelve foco al disparador.
3. Confirmar el diálogo detiene la sesión PTY: si se abrió desde `[⋮] > Detener sesión`, confirmar `Detener sesión` mantiene la ventana flotante abierta en estado vacío; si se abrió desde `[x]` con sesión activa, confirmar `Cerrar y detener` cierra/oculta la ventana flotante y el foco se mueve al botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, cuyo `aria-expanded` pasa a `false` al cerrarse la ventana; distinto del botón `Abrir terminal`), que reabre la terminal del agente (mismo punto de reapertura que `[x]` sin sesión). Si falla, el diálogo modal muestra `No se pudo detener la sesión. La sesión sigue activa.` en `role="alert"`, coloca el foco en el mismo botón principal de confirmación (`Detener sesión` o `Cerrar y detener`, según el origen), que permanece habilitado y pulsable para reintentar (o cancelar con `Escape`/`Cancelar`), sin ocultar la sesión ni la ventana.
4. `[PiP]` disponible: entra/sale de PiP; no disponible: `aria-disabled="true"` sin `disabled` nativo, enfocable, con explicación `Picture-in-Picture no está disponible en este navegador.` vía `aria-describedby` (ignora clic/`Enter`/`Espacio`) y terminal operativa.
5. Sin sesión activa, `[x]` cierra/oculta inmediatamente la ventana flotante sin mostrar diálogo de confirmación: es el comportamiento solicitado/nuevo para esta mejora (distinto de la implementación actual, que siempre abre confirmación aunque la sesión esté detenida); el foco se mueve al botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, cuyo `aria-expanded` pasa a `false` al cerrarse la ventana; distinto del botón `Abrir terminal`), que reabre la terminal del agente, con el que se vuelve a abrir la ventana.

### 5. Degradaciones y estados parciales (US3.1, US3.2, US4.1, US6.2, US7.5)

- `GET /api/agent` sin CPU/RAM → error total `CPU/RAM: No disponible`; si solo falta una métrica se muestra `n/d` solo en esa métrica (p. ej. `CPU 37%  RAM n/d`); ventana y sesión siguen operativas.
- `localStorage` no disponible/corrupto → menú operativo, historial `Sin comandos recientes`, no bloquea inicio; no se borra el último lanzador válido.
- `aidlc-state.md` ilegible o sin intent → `Sin intent activo` / `Contexto no disponible`; ventana operativa.
- `Gate no detectado` → modo manual; `[Revisar artefacto]` deshabilitado si no hay artefacto asociado.
- Carga inicial > 5 s o fallo al cargar estado/métricas → mensaje de espera/error y `Reintentar`; `Reintentar` repite la consulta de estado y mantiene el foco en `Reintentar` (o lo devuelve al chip de estado si la alerta se cierra); no se habilitan controles prematuros.
- Cualquier error de API/allowlist/PTY → mensaje claro en español, sin JSON crudo ni secretos; acción y foco por tipo de error definidos en `[InlineAlert]`: lanzador rechazado → botón `Elegir lanzador` (no `Reintentar`), no reenvía la petición, abre `[> Iniciar]` y enfoca el primer lanzador permitido; conexión/PTY → botón `Reintentar`, reintenta iniciar con el último lanzador permitido y enfoca `[> Iniciar]` (o `xterm` si abre); carga de estado/métricas → botón `Reintentar`, repite la consulta y mantiene el foco en `Reintentar` (o chip de estado).

## Atajos y teclado

| Contexto | Tecla | Acción |
|---|---|---|
| Ventana | `Tab` / `Shift+Tab` | Navegación lógica por controles y regiones |
| Menús (`role="menu"`) | Flechas arriba/abajo | Mover foco entre ítems |
| Menús | `Enter` / `Espacio` | Activar ítem |
| Menús / diálogo / búsqueda | `Escape` | Cerrar y devolver foco al disparador |
| Chips de Gate | Clic / `Enter` / `Espacio` | Seleccionar chip; Tab no cambia selección |
| Diálogo modal | `Escape` / `Cancelar` | Cerrar sin detener sesión |
| Búsqueda xterm | `Ctrl+F` | Abrir barra de búsqueda con sesión activa; sin sesión se ignora sin abrir la barra ni disparar error |
| Menú de ventana | `[⋮] > Buscar en la terminal` | Abrir barra de búsqueda con sesión activa; sin sesión opción deshabilitada con tooltip `Inicia una sesión para buscar en la salida.` |
| Búsqueda xterm | `Enter` / `Shift+Enter` | Siguiente / anterior coincidencia |
| Xterm | Selección + copiar | Permite Copiar selección del menú de ventana |
