# Especificación funcional — Functional Design (u3-window-tools)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U3 `u3-window-tools`, kind `ui`, complejidad L; límites, componentes que posee y extensiones)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md` (US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5; orden interno de U3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (AC5.1.1–AC5.1.3, AC5.2.1–AC5.2.3, AC5.3.1–AC5.3.3, AC7.1.1–AC7.1.5, AC7.2.1–AC7.2.6, AC7.3.1–AC7.3.2, AC7.4.1–AC7.4.3, AC7.5.1–AC7.5.2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR5, FR7, NFR1–NFR6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalWindow`, `TerminalSearchBar`, `WindowMenu`, `MoreCommandsMenu`, `ConfirmationDialog`, `AgentTerminalHeader`, `QuickCommandBar`, `TerminalXtermArea`, `TerminalApiClient`, `TerminalFeedback`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C5 como contrato de esta unidad; C1–C4 y C6 como contratos consumidos)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md`, `mockups.md`, `design-system-mapping.md` y `accessibility-checklist.md` (estados, copy exacto, ARIA, foco y responsive por contenedor)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/functional-design/functional-design-questions.md` (Q1 = A: el PiP muestra una vista espejo en vivo y en solo lectura de la salida de la terminal)

## Propósito y alcance de esta unidad

Esta especificación describe el comportamiento funcional de la Unit `u3-window-tools` (kind `ui`, complejidad L): las herramientas de la terminal y la estructura completa de la ventana flotante de `/app/terminal`. U3 añade búsqueda en la salida de `xterm`, rutas de proyecto clicables en la salida, exportación del buffer, copia de selección y limpieza de terminal; el menú de ventana `[⋮]` (`WindowMenu`), el menú Más comandos `[...]` (`MoreCommandsMenu`), el flujo de detener sesión y cerrar ventana con confirmación (`ConfirmationDialog`), los controles de ventana `[-][#][PiP][x]` y la degradación explícita de Picture-in-Picture. Extiende `TerminalWindow`, `AgentTerminalHeader`, `QuickCommandBar` y `TerminalXtermArea` sobre la base de U1 y U2, sin redefinir los contratos C1–C4 ni los selectores C6 de la superficie existente.

**Historias que implementa U3:** US5.1 (búsqueda en la salida de xterm con siguiente/anterior, contador y cierre accesible), US5.2 (rutas de archivo del proyecto clicables y apertura en el visor), US5.3 (exportar buffer `.txt` desde el menú de ventana), US7.1 (header y estructura completa de la ventana, controles `[-][#][PiP][x][⋮]`, minimizar/maximizar con sesión intacta), US7.2 (menú de ventana `[⋮]` con Exportar buffer, Copiar selección, Limpiar terminal, Buscar en la terminal y Detener sesión), US7.3 (menú Más comandos `[...]` separado del menú de ventana), US7.4 (detener sesión y cerrar con confirmación, sin diálogo al cerrar sin sesión) y US7.5 (Picture-in-Picture con degradación explícita).

**Límites:**

- No se modifican `server/`, los endpoints `/api/agent*`, `/api/file`, la sesión PTY, la allowlist, los eventos SSE ni el contrato HTTP de la terminal. U3 consume `TerminalApiClient` y el estado de U1/U2 sin duplicar lógica de negocio.
- No se añaden endpoints, polling, persistencia local nueva ni despliegue. El historial de comandos y el último lanzador siguen perteneciendo a `TerminalPreferencesStore` (U1); U3 solo registra en él los comandos enviados por `MoreCommandsMenu` y conserva el registro existente de respuestas rápidas y `commandSubmitted`.
- No se construye la base E2E Playwright (US8.1, U4) ni se cambia `.github/workflows/ci.yml`.
- No se redefinen los componentes de U2 (`SystemStatusChip`, `GateChipGroup`, `ReviewArtifactButton`, `WaitingNoticeBar`) ni el contenido del header ya construido; U3 añade los controles de ventana al header existente y el botón `[...]` a la barra de comandos existente.

**Términos usados en este documento:**

- **`sessionActive`**: booleano derivado de la sesión PTY real (`info.running && info.available`), independiente de `sessionState` (contrato C3/C4, U1/U2).
- **`TerminalUiState`**: estado visual propiedad de `TerminalWindow`; U3 añade los campos de extensión de C5 (`searchOpen`, `searchQuery`, `searchResultCount`, `searchCurrentIndex`, `searchErrorMessage`, `windowMenuOpen`, `moreCommandsMenuOpen`, `confirmationDialogOpen`, `pipActive`, `pipAvailable`).
- **`documentPictureInPicture`**: API del navegador para abrir una ventana flotante Document Picture-in-Picture; su ausencia determina `pipAvailable = false`.
- **Menú abierto**: cualquiera de `launcherMenuOpen`, `windowMenuOpen` o `moreCommandsMenuOpen`; solo puede haber uno abierto a la vez.
- **Origen de confirmación**: disparador que abrió el `ConfirmationDialog` (`menu` → `Detener sesión`; `close` → `Cerrar y detener`). Es estado interno de `TerminalWindow` y decide título, mensaje, etiqueta de confirmación y destino del foco.
- **PiP espejo**: ventana Document Picture-in-Picture que muestra una vista en vivo y en solo lectura de la salida de la terminal, sin mover el `xterm` interactivo ni la sesión PTY.

## Flujos de uso

### F1 — Estructura completa de la ventana y controles (US7.1: AC7.1.1, AC7.1.5)

1. La ventana flotante conserva el `role="dialog"` con `aria-modal="false"` y `aria-labelledby="agent-terminal-heading"` apuntando al único `h2` visible `Terminal del agente` (id `agent-terminal-heading`). Mantiene los landmarks `header` (cabecera) y `main` (`aria-label="Salida de la terminal"` en el área xterm). El orden vertical es: header (2 filas) → `LauncherMenu` (solo si está abierto) → `TerminalFeedback` → `QuickCommandBar` → `WaitingNoticeBar` (solo visible) → `TerminalSearchBar` (solo si `searchOpen`) → `TerminalXtermArea`; los menús `WindowMenu`/`MoreCommandsMenu` y el `ConfirmationDialog` se superponen sin desplazar el layout.
2. La **fila 1 del header** contiene, en este orden lógico: `[> Iniciar]` (`aria-label="Iniciar sesión de terminal"`, comportamiento de U1/U2 intacto), el título `h2` `Terminal del agente`, el chip CPU/RAM de U2 y los controles de ventana `[-]`, `[#]`, `[PiP]`, `[x]`, `[⋮]` en el extremo derecho. Los controles viven en el header real (no dentro de un contenedor `aria-hidden`), son botones nativos enfocables y tienen foco visible; sus etiquetas y glifos exactos están en la tabla de copy de este documento.
3. La **fila 2 del header** conserva el contenido de U2 (contexto AI-DLC, chips de Gate o indicador de estado y `[Revisar artefacto]`) sin cambios de contrato. `[⋮]` es el único botón que abre el menú de ventana: pertenece a `AgentTerminalHeader`, que expone `menuRequested` hacia `TerminalWindow`; su `aria-expanded` refleja `windowMenuOpen`.
4. Los controles de ventana emiten sus eventos al `TerminalWindow` a través de las salidas de extensión de C5: `minimizeRequested`, `toggleMaximizeRequested`, `togglePipRequested`, `closeRequested` y `menuRequested`. Los controles permanecen disponibles con o sin sesión activa, salvo la degradación de PiP no soportado (F4) y el estado minimizado (F2, donde solo se muestra `[^]`).
5. La ventana mantiene su comportamiento responsivo por el ancho de la propia ventana (`ResizeObserver` de U2 y clase `widthClass` `compact`/`wide`), nunca por media queries de viewport. En ancho compacto (640–1023 px) los controles y barras pueden envolver o usar scroll horizontal accesible sin ocultar información; xterm recalcula filas/columnas con `FitAddon` y el scroll queda dentro del área `main`. Al redimensionar o cambiar entre normal/maximizado/minimizado, la estructura sigue siendo usable y xterm se ajusta sin solaparse (AC7.1.2).
6. Todos los textos visibles, etiquetas y mensajes cumplen contraste AA (4.5:1 texto, 3:1 componentes/iconos), el foco es visible en todos los controles y ningún estado se comunica solo por color (AC7.1.5): los controles deshabilitados usan `aria-disabled="true"` sin atributo `disabled` nativo, permanecen enfocables y exponen su explicación vía `aria-describedby` a un tooltip visible también con foco.

### F2 — Minimizar y restaurar (US7.1: AC7.1.2, AC7.1.3)

1. Con la ventana en estado normal o maximizado, pulsar `[-]` (`aria-label="Minimizar ventana"`, `title="Minimizar ventana"`, icono `fa-chevron-down`) minimiza la ventana (`minimized = true`): se colapsa a una **barra compacta** visible en la que solo se muestran el icono de robot, el título `Terminal del agente`, el chip CPU/RAM (con sus estados de U2) y un indicador compacto de Gate, más el control `[^]` (`aria-label="Restaurar ventana"`, `title="Restaurar ventana"`, icono `fa-chevron-up`).
2. La minimización **no destruye** la sesión PTY, el `xterm`, la búsqueda abierta, la selección ni el estado: la fila 2 del header, la barra de comandos rápidos, la barra de aviso visual, la barra de búsqueda y el área xterm se ocultan visualmente (no se desmontan ni se reinicia xterm); la sesión sigue activa e intacta y el buffer se conserva. La región `aria-live="polite"` de `WaitingNoticeBar` permanece montada en el DOM con `sr-only` cuando `visible = true` para conservar el anuncio del lector de pantalla.
3. El **indicador compacto de Gate** muestra exactamente, sin corchetes:
   - con `sessionActive = false` (y durante la carga inicial sin sesión): siempre `Gate: sin gates`, aunque `aidlc-state.md` tenga Gates pendientes en disco;
   - con `sessionActive = true` y `gateState = 'ok'`: 0 Gates → `Gate: sin gates`; 1 Gate → `Gate: {stage}` (p. ej. `Gate: rough-mockups`); 2 o más Gates → `Gate: {N} pendientes` (p. ej. `Gate: 2 pendientes`);
   - con `sessionActive = true` y `gateState = 'manual'`: `Gate: no detectado`;
   - con `sessionActive = true` y `gateState = 'unreadable'`: `Gate: error`.
   El indicador está alineado con el contador del aviso `aria-live="polite"` y no añade chips interactivos en la barra compacta.
4. El contenedor de la ventana en estado minimizado conserva `role="dialog"` pero usa `aria-label="Terminal del agente minimizada"` (sin `aria-labelledby`) como único rol de la barra compacta, con el `h2` único en la barra si está visible; el foco visible está en `[^]`.
5. **Al minimizar con `[-]`**, el foco pasa inmediatamente al botón `[^]` (`Restaurar ventana`), único control visible de la barra compacta.
6. **Al restaurar con `[^]`** (clic, `Enter` o `Espacio`), la ventana vuelve a su estado y tamaño previos —incluido si estaba maximizada, la sesión y la búsqueda abierta si la había—, la sesión y el `xterm` siguen intactos y el foco vuelve a `[-]`. La restauración anuncia el estado recuperado mediante las regiones accesibles ya existentes (`role="status"`/`aria-live`).

### F3 — Maximizar y restaurar tamaño (US7.1: AC7.1.2, AC7.1.4)

1. Con la ventana visible y no minimizada, pulsar `[#]` alterna `maximized`: en estado normal el botón muestra `aria-label="Maximizar ventana"`, `title="Maximizar ventana"` e icono `fa-expand`; al maximizar pasa a `aria-label="Restaurar tamaño"`, `title="Restaurar tamaño"` e icono `fa-compress` (glifo visual `[<>]`).
2. Al maximizar, la ventana ocupa el 100 % del ancho y alto disponible del área de trabajo de `/app/terminal` (el viewport disponible de la página, conservando los márgenes de la página), manteniendo header en 2 filas, barras, aviso, búsqueda y xterm dentro del viewport. El rectángulo previo (tamaño y posición) se guarda en memoria (sin persistencia) y se restaura al pulsar de nuevo `[#]`/`[<>]`.
3. El cambio de tamaño recalcula el `xterm` con `FitAddon`, que emite `resized` para propagar `POST /api/agent/resize` cuando hay sesión activa (contrato U1), sin perder foco, contenido ni sesión. El control conserva el foco en `[#]`/`[<>]` al alternar; los menús y el diálogo se mantienen dentro del viewport maximizado y con scroll interno si hace falta.
4. Minimizar desde maximizado guarda `maximized = true` y reduce a la barra compacta; restaurar con `[^]` vuelve al estado maximizado con el mismo tamaño y foco en `[-]`, desde donde `[#]`/`[<>]` restaura el rectángulo normal previo.

### F4 — Picture-in-Picture y degradación (US7.5: AC7.5.1, AC7.5.2)

1. **Disponibilidad**: al montar la ventana y en cada cambio relevante, `pipAvailable = true` solo si el entorno expone la API Document Picture-in-Picture (`documentPictureInPicture` con `requestWindow` como función en `window`). Si no está disponible, el botón `[PiP]` se muestra deshabilitado con `aria-disabled="true"` **sin** atributo `disabled` nativo, permanece enfocable por teclado y expone su explicación `Picture-in-Picture no está disponible en este navegador.` vía `aria-describedby` a un tooltip visible también con foco; ignora clic, `Enter` y `Espacio`; la terminal y el resto de la ventana siguen operativas (AC7.5.2).
2. **Estado inactivo** (`pipAvailable = true`, `pipActive = false`): `[PiP]` tiene `aria-pressed="false"`, `aria-label` y `title` `Abrir en Picture-in-Picture`, icono `fa-clone`.
3. **Abrir PiP** (clic/`Enter`/`Espacio` en `[PiP]` con `pipAvailable = true` e inactivo): `TerminalWindow` solicita la ventana `documentPictureInPicture.requestWindow({ width, height })` (tamaño inicial razonable, p. ej. 480×320) y `pipActive = true`; el botón pasa a `aria-pressed="true"`, `aria-label` y `title` `Cerrar Picture-in-Picture`, icono `fa-window-restore`. La ventana principal permanece intacta: el `xterm` interactivo, la sesión PTY, los controles y las barras no se mueven ni se destruyen.
4. **Contenido del PiP (Q1 = A)**: el PiP muestra una **vista espejo en vivo y en solo lectura** de la salida de la terminal: el mismo contenido del buffer de la sesión en un área de texto/terminal de solo lectura con el tema oscuro del xterm, actualizado con el estado y los eventos SSE `agent` (mismos datos que alimentan `xterm`); no acepta entrada ni modifica la sesión. Si no hay sesión activa, muestra el mensaje de estado vacío de dos líneas (`No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.` / `La sesión se abrirá en esta terminal.`). El título visible de la ventana PiP es `Terminal del agente`. El espejo no persiste la salida ni archivos y no se alimenta de `localStorage`.
5. **Cerrar PiP**: pulsar `[PiP]` activo, o cerrar la ventana PiP desde su propio control, cierra la ventana PiP y deja `pipActive = false`; el botón vuelve a `aria-pressed="false"`, `aria-label`/`title` `Abrir en Picture-in-Picture`, icono `fa-clone`; la ventana principal y la sesión siguen operativas. El evento `pagehide`/cierre de la ventana PiP también sincroniza `pipActive = false` y limpia el espejo.
6. **Fallo al abrir PiP**: si la petición de ventana falla o es rechazada, `pipActive` permanece `false`, no se lanza error no capturado, la sesión y la ventana principal siguen operativas y se muestra en `TerminalFeedback` la alerta inline `Ocurrió un error inesperado. Inténtalo de nuevo.` (`role="alert"`). Un fallo de PiP nunca detiene la sesión ni cierra archivos ni la ventana.
7. El PiP es independiente de la minimización: minimizar la ventana principal no cierra el PiP; abrir/cerrar PiP no cambia `minimized`/`maximized`. Si se cierra la ventana principal (F9), se cierra también la ventana PiP si estaba abierta y `pipActive` pasa a `false`.

### F5 — Búsqueda en la salida de xterm (US5.1: AC5.1.1, AC5.1.2, AC5.1.3)

1. **Disparadores**:
   - `Ctrl+F` (o `Cmd+F` en macOS) cuando el foco está dentro de la ventana de terminal, hay sesión activa (`sessionActive = true`), la ventana no está minimizada y el diálogo de confirmación no está abierto: se evita el comportamiento por defecto del navegador, se abre la barra de búsqueda (`searchOpen = true`) y se enfoca el campo (si ya estaba abierta, solo se enfoca el campo sin perder el término). En estado minimizado o con el diálogo abierto se ignora.
   - `WindowMenu` → `Buscar en la terminal` con `sessionActive = true`: mismo efecto (abre la barra y enfoca el campo); el menú se cierra.
   - Sin sesión activa (`sessionActive = false`): `Ctrl+F` se ignora sin abrir la barra ni disparar error; `Buscar en la terminal` en `WindowMenu` está deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para buscar en la salida.` y no abre nada. Si la sesión termina estando la barra abierta, la búsqueda se cierra con `searchOpen = false`, se limpian resaltado/contador y el foco no queda atrapado en la barra.
2. **Barra (`TerminalSearchBar`)**: se muestra encima del área xterm y debajo de la barra de aviso, con `role="search"`, etiqueta visible `Buscar` asociada con `for`/`id` al campo (`id="terminal-search-input"`), campo de texto con `aria-label="Buscar en la salida de la terminal"` y placeholder `Buscar en la salida...`; botones visibles `Anterior` (`aria-label="Coincidencia anterior"`) y `Siguiente` (`aria-label="Coincidencia siguiente"`); botón de cierre con icono `fa-xmark` y `aria-label="Cerrar búsqueda"`; contador en región `aria-live="polite"`. La barra nunca ofrece `Exportar buffer` (AC5.3.3). Al abrirse, el foco entra en el campo de búsqueda.
3. **Búsqueda**: al escribir, el campo emite `search(termino)` hacia `TerminalWindow`, que lo reenvía a `TerminalXtermArea`; la búsqueda recorre la salida actual de `xterm` (viewport y scrollback), es literal (sin expresiones regulares) y no distingue mayúsculas de minúsculas. Con término vacío no hay coincidencias ni resaltado y no se muestra contador. Con término no vacío, `TerminalXtermArea` resalta todas las coincidencias y marca la coincidencia activa, y emite `searchStateChange` con `resultCount` (entero ≥ 0), `currentIndex` (1-based si hay resultados, `null` si no hay) y `errorMessage` (`null` si no hubo error). La barra muestra `{i} de {N}` cuando hay resultados (p. ej. `1 de 3`) o `0 resultados` cuando no hay coincidencias; el cambio de término reinicia la coincidencia activa en la primera.
4. **Navegación**: `Siguiente` o `Enter` en el campo emiten `next`; `Anterior` o `Shift+Enter` emiten `previous`. `TerminalXtermArea` avanza/retrocede de coincidencia con salto circular (después de la última vuelve a la primera y viceversa), actualiza el resaltado activo y el scroll para que la coincidencia sea visible, y emite `searchStateChange` con el contador actualizado (AC5.1.1).
5. **Sin coincidencias**: con un término sin coincidencias, la barra muestra `0 resultados`, `TerminalXtermArea` no resalta nada, no se cierra la sesión ni se bloquea la terminal y la salida sigue operativa (AC5.1.2).
6. **Cierre**: `Escape` dentro de la barra/campo o el botón `Cerrar búsqueda` emiten `close`; `TerminalWindow` pone `searchOpen = false`, reenvía el cierre a `TerminalXtermArea` para limpiar resaltado y estado de búsqueda, y devuelve el foco a `xterm`. El campo conserva la etiqueta visible y accesible durante toda la interacción por teclado (AC5.1.3).
7. **Error de búsqueda**: si la búsqueda no puede inicializarse o falla en `TerminalXtermArea` (p. ej. addon no disponible o excepción), se emite `searchStateChange` con `resultCount: 0`, `currentIndex: null` y `errorMessage: 'No se pudo inicializar la búsqueda en la terminal.'`; la barra muestra el mensaje en `role="status"` + `aria-live="polite"` sin cerrar la sesión ni bloquear la terminal. La búsqueda es un estado visual de la ventana (`searchOpen`, `searchQuery`, `searchResultCount`, `searchCurrentIndex`, `searchErrorMessage`) y no toca la sesión PTY ni persiste nada.

### F6 — Rutas de archivo clicables en la salida (US5.2: AC5.2.1, AC5.2.2, AC5.2.3)

1. `TerminalXtermArea` recibe `projectRoot` (ya provisto por `TerminalViewComponent` → `AgentTerminalComponent` → `TerminalWindow` → `TerminalXtermArea` en U1/U2) y detecta en las líneas de la salida candidatos a ruta de archivo (relativa al proyecto o absoluta dentro del proyecto). Solo presenta como enlaces enfocables/clicables los candidatos que quedan confinados al proyecto: se normalizan separadores (`\` → `/`), se rechazan rutas absolutas fuera de `projectRoot`, escapes de raíz (`..`) y esquemas/URLs externas. Los candidatos fuera del proyecto o con escape de raíz **no** se presentan como enlace activable, no se abre nada y la terminal sigue operativa (AC5.2.2).
2. Los enlaces de ruta son enfocables por teclado y accesibles (texto visible de la ruta, foco visible, activación con clic o `Enter`/`Espacio`), con contraste AA. Al activarlos, `TerminalXtermArea` emite `pathOpen` con la ruta normalizada relativa al proyecto (p. ej. `src/app/foo.ts`, separadores `/`) — nunca abre archivos por sí mismo ni valida el confinamiento final.
3. `TerminalWindow.openProjectPath(path)` aplica defensa en profundidad: normaliza la ruta y comprueba que es una ruta segura y confinada a `projectRoot` cuando este existe; si no lo es (ruta fuera del proyecto, escape de raíz o ruta no permitida), no navega, no abre nada y muestra en `TerminalFeedback` la alerta inline `Solo se pueden abrir rutas del proyecto.` (`role="alert"`), manteniendo la sesión PTY activa.
4. **Ruta existente y accesible**: si la ruta normalizada figura en la lista de archivos de la sesión (`AgentState.files`, que U1 calcula a partir de la salida; comparación normalizada) se considera accesible: `TerminalWindow` registra la ruta con `SelectedDocumentService.select(path)` y navega con Router a `/workspace` con `queryParams: { path, returnTo: '/terminal' }` (mismo patrón del visor ya usado por U2 para artefactos; la allowlist de `returnTo` de `WorkspaceViewComponent` ya acepta `/terminal`). El visor del workspace lee el archivo por su contrato existente `GET /api/file` (dueño: visor, sin cambios); la sesión PTY no se detiene ni se cierra y el botón «Volver» del visor regresa a `/app/terminal` (AC5.2.1).
5. **Ruta inexistente o no accesible**: si la ruta no figura en `AgentState.files` normalizada (no existe o no es accesible para la sesión) o la navegación del Router falla/devuelve `false`, no se abre el visor; `TerminalWindow` muestra `No se pudo abrir la ruta indicada.` sin romper la sesión: como aviso en `TerminalFeedback` (`aria-live="polite"` para inexistente; `role="alert"` para fallo de navegación) y la terminal sigue operativa (AC5.2.3). Si el visor no puede leer el archivo pese a haber navegado, el propio visor muestra su error y la sesión PTY continúa activa en segundo plano.
6. La activación de un enlace de ruta no modifica la selección de Gate, el aviso de espera, la sesión ni el historial de comandos.

### F7 — Menú de ventana y acciones de xterm (US5.3, US7.2: AC5.3.1–AC5.3.3, AC7.2.1–AC7.2.6)

1. **Botón `[⋮]`** (`AgentTerminalHeader`): icono `fa-ellipsis-vertical`, `aria-label="Menú de ventana"`, `title="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded` igual a `windowMenuOpen`. Al pulsarlo (clic/`Enter`/`Espacio`) emite `menuRequested`; `TerminalWindow` alterna `windowMenuOpen`, cierra cualquier otro menú abierto (`launcherMenuOpen`, `moreCommandsMenuOpen`) y, al abrir, enfoca el primer ítem del menú. `WindowMenu` es un `role="menu"` con `aria-label="Menú de ventana"` y sus ítems `role="menuitem"` en este orden: `Exportar buffer`, `Copiar selección`, `Limpiar terminal`, `Buscar en la terminal` (con tooltip/atajo `Ctrl+F`) y `Detener sesión` (AC7.2.1).
2. **Habilitación por sesión**: con `sessionActive = false`, `Exportar buffer`, `Copiar selección`, `Limpiar terminal` y `Detener sesión` están deshabilitados con `aria-disabled="true"` **sin** `disabled` nativo, son enfocables, exponen el tooltip `Inicia una sesión para usar este control.` vía `aria-describedby` (visible también con foco) e ignoran clic/`Enter`/`Espacio`; `Buscar en la terminal` está deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para buscar en la salida.` y tampoco se activa. Con `sessionActive = true`, las cinco acciones están habilitadas (AC7.2.1).
3. **Teclado y foco del menú**: al abrir, el foco va al primer ítem; `ArrowDown`/`ArrowUp` recorren los ítems con salto circular; `Enter`/`Espacio` activan un ítem habilitado (ignoran deshabilitados); `Escape` cierra el menú y devuelve el foco a `[⋮]`. Al seleccionar una acción, el menú se cierra y el foco vuelve a `[⋮]`, salvo `Buscar en la terminal`, que abre la barra de búsqueda y enfoca su campo (F5), y `Detener sesión`, que abre el diálogo con foco inicial en `Cancelar` (F9; al cancelar, foco a `[⋮]`). Seleccionar una acción nunca deja el menú abierto (AC7.2.2).
4. **Exportar buffer (AC5.3.1, AC5.3.2, AC5.3.3)**: `WindowMenu` emite `export`; `TerminalWindow` cierra el menú y despacha `export` a `TerminalXtermArea`, que serializa el contenido actual del buffer de `xterm` (texto plano con saltos de línea, incluido el scrollback) y dispara la descarga de un archivo `.txt` (nombre único con marca de tiempo, p. ej. `terminal-buffer-<timestamp>.txt`, sin persistir nada en el servidor ni en `localStorage`). En éxito, `TerminalXtermArea` emite `actionResult` `{ kind: 'export', status: 'success' }` y `TerminalWindow` muestra en `TerminalFeedback` la confirmación `Buffer exportado como archivo .txt.` (`aria-live="polite"`/toast). Si el navegador bloquea o falla la descarga, emite `actionResult` `{ kind: 'export', status: 'error' }` y muestra la alerta inline `No se pudo exportar el buffer. La sesión continúa activa.` (`role="alert"`), sin detener la sesión ni cerrar la ventana. `Exportar buffer` no aparece en la barra de búsqueda (AC5.3.3).
5. **Copiar selección (AC7.2.3, AC7.2.5, AC7.2.6)**: `WindowMenu` emite `copy`; `TerminalWindow` cierra el menú y despacha `copy` a `TerminalXtermArea`, que obtiene la selección actual de `xterm` (`getSelection()`):
   - Sin texto seleccionado (vacío o solo espacios): `actionResult` `{ kind: 'copy', status: 'no-selection' }`; `TerminalFeedback` muestra `No hay texto seleccionado para copiar.` en `aria-live="polite"`; la sesión sigue activa (AC7.2.3).
   - Con texto y `navigator.clipboard.writeText` disponible y resuelto: `actionResult` `{ kind: 'copy', status: 'success' }`; `TerminalFeedback` muestra `Selección copiada al portapapeles.` en `aria-live="polite"` (AC7.2.5).
   - Si `navigator.clipboard` no está disponible o falla/rechaza: `actionResult` `{ kind: 'copy', status: 'error' }`; `TerminalFeedback` muestra la alerta inline `No se pudo copiar la selección. Revisa los permisos del portapapeles.` (`role="alert"`) sin cerrar la sesión ni romper la terminal (AC7.2.6).
6. **Limpiar terminal (AC7.2.4)**: `WindowMenu` emite `clear`; `TerminalWindow` cierra el menú y despacha `clear` a `TerminalXtermArea`, que borra la vista visible y el scrollback de `xterm` manteniendo la sesión PTY activa e intacta; el buffer de estado de la sesión se conserva para que los datos nuevos sigan llegando y no se vuelva a pintar lo limpiado. Emite `actionResult` `{ kind: 'clear', status: 'success' }` y `TerminalFeedback` muestra `Terminal limpia. La sesión sigue activa.` en `aria-live="polite"`. La sesión no se detiene, no se reinicia ni cambia `sessionActive`.
7. La búsqueda abierta (F5) puede convivir con las acciones del menú; ejecutar `export`/`copy`/`clear` no cierra la búsqueda ni cambia su contador salvo que el contenido de xterm cambie por `clear` (en cuyo caso la búsqueda se recalcula o se limpia el resaltado sin cerrar la sesión).
8. El resultado de `export`/`copy`/`clear` se traduce exclusivamente en `TerminalFeedback` (confirmación `aria-live="polite"` o alerta `role="alert"`); no se mezcla con el aviso de espera ni con los botones de respuesta.

### F8 — Menú Más comandos `[...]` (US7.3: AC7.3.1, AC7.3.2)

1. **Botón `[...]`**: lo posee `QuickCommandBar` (extensión C5) al final de la barra de comandos rápidos, como botón nativo enfocable; `aria-label="Más comandos"`, `title="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded` igual a `moreMenuOpen`, icono `fa-ellipsis`. No está dentro de un contenedor `aria-hidden`.
2. **Habilitación**: con `sessionActive = false`, `[...]` está deshabilitado con `aria-disabled="true"` **sin** `disabled` nativo, es enfocable, expone el tooltip `Inicia una sesión para usar este control.` vía `aria-describedby` y, al activarse, no emite `moreRequested` ni abre menú. Con `sessionActive = true`, `[...]` está siempre habilitado, aunque no haya Gate pendiente; al pulsarlo (clic/`Enter`/`Espacio`) emite `moreRequested` y `TerminalWindow` alterna `moreCommandsMenuOpen`, cerrando `windowMenuOpen`/`launcherMenuOpen` si estaban abiertos.
3. **Menú (`MoreCommandsMenu`)**: `role="menu"` con `aria-label="Más comandos"`, separado del menú de ventana; contiene exactamente los comandos/atajos `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version` y `Park`, cada uno `role="menuitem"` con texto visible literal y `aria-label="Enviar comando a la terminal: {comando}"` (AC7.3.1). Al abrirse, el foco va al primer ítem; `ArrowDown`/`ArrowUp` recorren los ítems con salto circular; `Enter`/`Espacio` activan el ítem enfocado; `Escape` cierra el menú y devuelve el foco a `[...]` (F1 de `QuickCommandBar`).
4. **Ejecución**: activar un ítem emite `run` con el texto ejecutable del comando (`quick-commands.ts`: `Done` → `done`, `Go` → `go`, `aidlc --doctor` → `aidlc --doctor`, `/aidlc --status` → `/aidlc --status`, `/aidlc --version` → `/aidlc --version`, `Park` → `/aidlc park`); `TerminalWindow` cierra el menú, devuelve el foco a `[...]`, envía el comando de inmediato a la sesión activa por el mismo pipeline FIFO de entrada de U1 (`POST /api/agent/input` con `\r`), lo registra en el historial de `TerminalPreferencesStore` (más reciente primero, límite 20, sin duplicar si el envío falla) y no inserta nada en la línea de edición de xterm. Si el envío falla, no registra historial y muestra en `TerminalFeedback` la alerta inline `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.` (`role="alert"`) o, si no aplica la línea de edición, `Ocurrió un error inesperado. Inténtalo de nuevo.`; la sesión sigue operativa. El envío correcto no añade copy de confirmación nueva distinta de las existentes.
5. **Un solo menú abierto a la vez** (AC7.3.2): abrir Más comandos cierra el menú de ventana (y el menú Iniciar si estuviera abierto) y viceversa; `Escape` cierra solo el menú abierto y devuelve el foco a su botón disparador (`[⋮]` o `[...]`). Alternar `[⋮]` y `[...]` nunca deja ambos menús abiertos ni abre el menú equivocado. El botón `[...]` nunca abre `WindowMenu` y `[⋮]` nunca abre `MoreCommandsMenu`.

### F9 — Detener sesión, cerrar ventana y confirmación (US7.4: AC7.4.1, AC7.4.2, AC7.4.3)

1. **Diálogo (`ConfirmationDialogComponent` reutilizado)**: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` al título, `aria-describedby` al mensaje, foco atrapado en el diálogo, `Escape`/`Cancelar` cierran sin detener la sesión y devuelven el foco al disparador correspondiente (`[⋮]` o `[x]`). `Enter` activa el botón enfocado. El foco inicial queda en el botón `Cancelar`.
2. **Detener sesión desde el menú**: `WindowMenu` → `Detener sesión` cierra el menú y abre el diálogo con origen `menu`: título `Detener sesión`, mensaje `¿Detener la sesión activa? Se cerrará el proceso de terminal.`, confirmación `Detener sesión`, cancelación `Cancelar`. Al confirmar, `TerminalWindow` llama a `TerminalApiClient.stop(token)` (`POST /api/agent/stop`); en éxito cierra el diálogo, actualiza el estado a sesión detenida (`sessionActive = false`, `sessionState = 'idle'`), **mantiene la ventana flotante abierta** en estado vacío (`No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.` / `La sesión se abrirá en esta terminal.`), oculta los chips/avisos que dependen de sesión, cierra la búsqueda si estaba abierta y devuelve el foco a `[⋮]` (AC7.4.1). No se pierde la ventana ni se oculta.
3. **Cerrar con `[x]` y sesión activa**: pulsar `[x]` (`aria-label="Cerrar ventana"`, icono `fa-xmark`) con `sessionActive = true` abre el diálogo con origen `close`: título `Cerrar ventana`, mensaje `Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?`, confirmación `Cerrar y detener`, cancelación `Cancelar`; solo detiene la sesión si el operador confirma; `Escape` o `Cancelar` cierran el diálogo sin detener la sesión, la mantienen activa y devuelven el foco a `[x]` (AC7.4.2; ver F9.4 para `[x]` sin sesión).
4. **Cerrar con `[x]` sin sesión activa**: `[x]` cierra/oculta inmediatamente la ventana flotante **sin** abrir diálogo de confirmación; emite `closeRequested`, `TerminalViewComponent` oculta la ventana (`showAgentTerminal = false`), el botón `agent-terminal-toggle` pasa a `aria-expanded="false"` y recibe el foco, y la ventana se reabre con ese botón (al reabrir, el foco entra en `[> Iniciar]`). Este es el comportamiento solicitado/nuevo (distinto del comportamiento previo que siempre confirmaba).
5. **Confirmar `Cerrar y detener`**: con `sessionActive = true`, confirmar el diálogo llama a `TerminalApiClient.stop(token)`; en éxito cierra el diálogo, detiene la sesión, oculta/cierra la ventana flotante (`closeRequested`), `agent-terminal-toggle` queda `aria-expanded="false"` y recibe el foco, y la ventana se reabre con ese botón. Si había PiP abierto, se cierra y `pipActive = false`.
6. **Fallo al detener (AC7.4.3)**: si `POST /api/agent/stop` falla o devuelve error (cualquier 4xx/5xx/red), el diálogo **permanece abierto** y muestra dentro el error `No se pudo detener la sesión. La sesión sigue activa.` en `role="alert"`; el foco se coloca en el mismo botón principal de confirmación (`Detener sesión` o `Cerrar y detener`, según el origen), que permanece habilitado y pulsable para reintentar; `Escape` y `Cancelar` siguen disponibles y cierran sin detener. La ventana y la sesión no se cierran/ocultan/alteran por el fallo, y el error no se muestra también inline fuera del diálogo (el diálogo es el único canal para el fallo de detención).
7. **Mientras el diálogo está abierto**: no se puede abrir ningún menú ni interactuar con el fondo (modal nativo); al cerrarse el diálogo por éxito o cancelación se restaura el foco según lo indicado (menú: `[⋮]`; `[x]`: `[x]` si cancela, `agent-terminal-toggle` si cierra la ventana).
8. **Cancelar/`Escape`** en cualquiera de los dos orígenes no llama a `/api/agent/stop`, no modifica `sessionActive`, `pipActive` ni la ventana y solo cierra el diálogo devolviendo el foco al disparador.

## Máquinas de estado

### Ventana, diálogo y PiP

```mermaid
stateDiagram-v2
    [*] --> Normal
    Normal --> Minimizada: minimizarRequested
    Minimizada --> Normal: restore a estado previo Normal
    Minimizada --> Maximizada: restore a estado previo Maximizada
    Normal --> Maximizada: toggleMaximizeRequested
    Maximizada --> Normal: toggleMaximizeRequested
    Maximizada --> Minimizada: minimizarRequested con maximized=true
    PiPInactivo --> PiPActivo: togglePipRequested con pipAvailable=true
    PiPActivo --> PiPInactivo: togglePipRequested o cierre de ventana PiP
    DialogoCerrado --> DetenerAbierto: menu Detener sesion
    DialogoCerrado --> CerrarAbierto: boton x con sessionActive=true
    DetenerAbierto --> DialogoCerrado: cancelar o Escape
    CerrarAbierto --> DialogoCerrado: cancelar o Escape
    DetenerAbierto --> DetenerError: stop falla
    DetenerError --> DetenerAbierto: reintentar stop
    DetenerError --> DialogoCerrado: cancelar o Escape
    CerrarAbierto --> CerrarError: stop falla
    CerrarError --> CerrarAbierto: reintentar stop
    CerrarError --> DialogoCerrado: cancelar o Escape
    DetenerAbierto --> DialogoCerrado: confirmar stop OK con ventana en vacio
    CerrarAbierto --> DialogoCerrado: confirmar stop OK con ventana oculta
```

<!-- Respaldo textual: la ventana alterna Normal, Minimizada y Maximizada; desde Normal o Maximizada, [-] pasa a Minimizada y [^] restaura el estado previo (Normal o Maximizada) manteniendo sesión y xterm intactos; [#] alterna Normal/Maximizada. PiP es ortogonal: inactivo pasa a activo al pulsar [PiP] si pipAvailable es true y vuelve a inactivo al pulsar [PiP] o cerrarse la ventana PiP. El diálogo se abre desde el menú (Detener sesión) o desde [x] con sessionActive=true; cancelar/Escape lo cierra devolviendo foco al disparador sin detener la sesión; confirmar con éxito detiene la sesión (la ventana sigue abierta en vacío si el origen es el menú, o se oculta y enfoca agent-terminal-toggle si el origen es [x]); si el stop falla, el diálogo permanece abierto con el error en role=alert, foco en el botón principal de confirmación y permite reintentar o cancelar. -->

### Menús exclusivos

```mermaid
stateDiagram-v2
    [*] --> TodosCerrados
    TodosCerrados --> LauncherAbierto: startRequested
    TodosCerrados --> VentanaAbierto: menuRequested con sessionActive=true
    TodosCerrados --> MasComandosAbierto: moreRequested con sessionActive=true
    LauncherAbierto --> VentanaAbierto: menuRequested
    LauncherAbierto --> MasComandosAbierto: moreRequested con sessionActive=true
    VentanaAbierto --> MasComandosAbierto: moreRequested con sessionActive=true
    MasComandosAbierto --> VentanaAbierto: menuRequested
    VentanaAbierto --> TodosCerrados: Escape o accion seleccionada
    MasComandosAbierto --> TodosCerrados: Escape o run
    LauncherAbierto --> TodosCerrados: Escape o start o historySelect o close
```

<!-- Respaldo textual: solo un menú puede estar abierto a la vez entre LauncherMenu, WindowMenu y MoreCommandsMenu; abrir uno cierra los otros; Escape o seleccionar una acción cierra el menú y devuelve foco a su disparador (salvo Buscar, que enfoca el campo de búsqueda, y Detener sesión, que abre el diálogo). -->

### Búsqueda

```mermaid
stateDiagram-v2
    [*] --> BusquedaCerrada
    BusquedaCerrada --> BusquedaAbierta: Ctrl+F o WindowMenu Buscar con sessionActive=true
    BusquedaAbierta --> BusquedaAbierta: search o next o previous o errorMessage
    BusquedaAbierta --> BusquedaCerrada: Escape o Cerrar busqueda o sessionActive=false
```

<!-- Respaldo textual: la búsqueda está Cerrada o Abierta: se abre con Ctrl+F o WindowMenu > Buscar en la terminal solo con sessionActive=true, permanece Abierta durante search/next/previous/errorMessage, y se cierra con Escape, botón Cerrar búsqueda o cuando sessionActive pasa a false. -->

### Campos de estado de ventana de U3

| Campo | Tipo | Default | Descripción |
|---|---|---|---|
| `searchOpen` | `boolean` | `false` | Barra de búsqueda visible; solo puede ser `true` con `sessionActive=true`. |
| `searchQuery` | `string` | `''` | Término actual de búsqueda. |
| `searchResultCount` | `number` | `0` | Número de coincidencias (≥ 0). |
| `searchCurrentIndex` | `number \| null` | `null` | Coincidencia activa (1-based) o `null` si no hay resultados/error. |
| `searchErrorMessage` | `string \| null` | `null` | Mensaje de error de inicialización de búsqueda (`No se pudo inicializar la búsqueda en la terminal.`) o `null`. |
| `windowMenuOpen` | `boolean` | `false` | Menú de ventana visible; excluyente con `moreCommandsMenuOpen` y `launcherMenuOpen`. |
| `moreCommandsMenuOpen` | `boolean` | `false` | Menú Más comandos visible; excluyente con `windowMenuOpen` y `launcherMenuOpen`. |
| `confirmationDialogOpen` | `boolean` | `false` | Diálogo de confirmación de detener/cerrar visible. |
| `pipActive` | `boolean` | `false` | Ventana Picture-in-Picture abierta y sincronizada. |
| `pipAvailable` | `boolean` | derivado de `documentPictureInPicture` | Soporte del navegador para Document Picture-in-Picture. |

## Degradaciones y estados de error

| Situación | Comportamiento |
|---|---|
| Picture-in-Picture no soportado | `[PiP]` deshabilitado con `aria-disabled="true"` sin `disabled` nativo, enfocable, tooltip `Picture-in-Picture no está disponible en este navegador.` vía `aria-describedby`; el resto de controles, sesión y xterm siguen operativos (AC7.5.2). |
| Apertura de PiP rechazada/fallida | `pipActive` permanece `false`; alerta inline `Ocurrió un error inesperado. Inténtalo de nuevo.`; sesión y ventana operativas. |
| Sin sesión activa | `[⋮]` sigue disponible para abrir el menú, pero sus acciones que requieren sesión están deshabilitadas con tooltips; `[...]` deshabilitado con tooltip; `Ctrl+F` ignorado; `[x]` cierra la ventana de inmediato sin diálogo; `[> Iniciar]`, título y chip CPU/RAM siguen operativos. |
| Error de búsqueda / addon no disponible | `errorMessage` `No se pudo inicializar la búsqueda en la terminal.` en `role="status"` + `aria-live="polite"`; sesión y xterm operativos. |
| Búsqueda sin coincidencias | Contador `0 resultados`; sin resaltado; sesión y xterm operativos (AC5.1.2). |
| Ruta fuera del proyecto o escape de raíz | No se presenta como enlace activable / no se abre; si llega a `openProjectPath` se muestra la alerta `Solo se pueden abrir rutas del proyecto.`; la sesión sigue activa (AC5.2.2). |
| Ruta inexistente o navegación fallida | Aviso `No se pudo abrir la ruta indicada.`; la terminal sigue operativa y la sesión PTY no se detiene (AC5.2.3). |
| Copiar sin selección | Aviso `No hay texto seleccionado para copiar.` en `aria-live="polite"`; no se cierra la sesión (AC7.2.3). |
| Portapapeles no disponible o falla | Alerta `No se pudo copiar la selección. Revisa los permisos del portapapeles.` en `role="alert"`; sesión operativa (AC7.2.6). |
| Exportar buffer falla o descarga bloqueada | Alerta `No se pudo exportar el buffer. La sesión continúa activa.` en `role="alert"`; sesión operativa (AC5.3.2). |
| `localStorage` no disponible/corrupto | El historial de `TerminalPreferencesStore` (U1) degrada a vacío; los menús y la terminal siguen operativos; U3 no accede directamente a `localStorage`. |
| Fallo de detención (`POST /api/agent/stop`) | Diálogo abierto con `No se pudo detener la sesión. La sesión sigue activa.` en `role="alert"`, foco en el botón principal de confirmación, reintentable o cancelable; ventana y sesión siguen activas (AC7.4.3). |
| Minimizado con aviso visible | Fila 2, comandos, aviso visual, búsqueda y xterm ocultos visualmente sin desmontar xterm; región `aria-live="polite"` de `WaitingNoticeBar` permanece montada con `sr-only`; barra compacta con título, chip CPU/RAM, indicador de Gate exacto y `[^]`. |

## Copy exacto de U3 (español; tokens entre backticks preservados literalmente)

### Controles de ventana y menús

| Elemento | Texto visible / glifo | `aria-label` / `title` / tooltip |
|---|---|---|
| Minimizar | icono `fa-chevron-down` (`[-]` en mockups, no texto visible) | `Minimizar ventana` |
| Restaurar ventana (minimizada) | icono `fa-chevron-up` (`[^]` en mockups) | `Restaurar ventana` |
| Maximizar | icono `fa-expand` (`[#]` en mockups) | `Maximizar ventana` |
| Restaurar tamaño (maximizada) | icono `fa-compress` (`[<>]` en mockups) | `Restaurar tamaño` |
| Botón PiP inactivo | icono `fa-clone` | `aria-pressed="false"`, `aria-label`/`title` `Abrir en Picture-in-Picture` |
| Botón PiP activo | icono `fa-window-restore` | `aria-pressed="true"`, `aria-label`/`title` `Cerrar Picture-in-Picture` |
| Botón PiP no soportado | icono `fa-clone` | `aria-disabled="true"` sin `disabled` nativo, enfocable; explicación `Picture-in-Picture no está disponible en este navegador.` vía `aria-describedby` |
| Cerrar ventana | icono `fa-xmark` (`[x]` en mockups) | `Cerrar ventana` |
| Menú de ventana | icono `fa-ellipsis-vertical` (`[⋮]` en mockups) | `aria-label` `Menú de ventana`, `aria-haspopup="menu"`, `aria-expanded` |
| Ventana minimizada (contenedor) | — | `role="dialog"`, `aria-label="Terminal del agente minimizada"` |
| Indicador compacto de Gate | `Gate: sin gates` / `Gate: {stage}` / `Gate: {N} pendientes` / `Gate: no detectado` / `Gate: error` | Mismos textos que el header completo; sin chips interactivos en la barra compacta |
| Menú de ventana (menú) | `Exportar buffer`, `Copiar selección`, `Limpiar terminal`, `Buscar en la terminal`, `Detener sesión` | `role="menu"` con `aria-label="Menú de ventana"`; `Buscar en la terminal` con tooltip/atajo `Ctrl+F` |
| Deshabilitado sin sesión (acciones del menú de ventana) | — | `Inicia una sesión para usar este control.` vía `aria-describedby` |
| Deshabilitado sin sesión (Buscar en la terminal) | — | `Inicia una sesión para buscar en la salida.` vía `aria-describedby` |
| Botón Más comandos | icono `fa-ellipsis` (`[...]` en mockups) | `aria-label` `Más comandos`, `title` `Más comandos`, `aria-haspopup="menu"`, `aria-expanded` |
| Más comandos ítems | `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park` | `role="menuitem"` con `aria-label="Enviar comando a la terminal: {comando}"`; menú `role="menu"` con `aria-label="Más comandos"` |
| Deshabilitado sin sesión (Más comandos) | — | `Inicia una sesión para usar este control.` vía `aria-describedby` |

### Búsqueda

| Elemento | Texto visible | `aria-label` / tooltip / rol |
|---|---|---|
| Etiqueta visible | `Buscar` | `<label for="terminal-search-input">`; contenedor `role="search"` |
| Campo de búsqueda | placeholder `Buscar en la salida...` | `aria-label="Buscar en la salida de la terminal"` |
| Botón anterior | `Anterior` | `aria-label="Coincidencia anterior"` |
| Botón siguiente | `Siguiente` | `aria-label="Coincidencia siguiente"` |
| Botón cerrar | icono `fa-xmark` | `aria-label="Cerrar búsqueda"` |
| Contador | `{i} de {N}` / `0 resultados` | `aria-live="polite"` |
| Error de búsqueda | `No se pudo inicializar la búsqueda en la terminal.` (u otro `errorMessage`) | `role="status"` + `aria-live="polite"` |

### Diálogos, avisos y confirmaciones

| Situación | Texto exacto | Rol / canal |
|---|---|---|
| Diálogo Detener sesión (título / mensaje / botones) | Título `Detener sesión`; mensaje `¿Detener la sesión activa? Se cerrará el proceso de terminal.`; botones `Detener sesión` / `Cancelar` | `role="dialog"` + `aria-modal="true"` + `aria-labelledby`/`aria-describedby`; foco inicial en `Cancelar` |
| Diálogo Cerrar ventana (título / mensaje / botones) | Título `Cerrar ventana`; mensaje `Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?`; botones `Cerrar y detener` / `Cancelar` | `role="dialog"` + `aria-modal="true"` + `aria-labelledby`/`aria-describedby`; foco inicial en `Cancelar` |
| Error al detener sesión | `No se pudo detener la sesión. La sesión sigue activa.` | `role="alert"` dentro del diálogo modal; foco al botón principal de confirmación |
| Copiar sin selección | `No hay texto seleccionado para copiar.` | `aria-live="polite"` / tooltip |
| Copiar selección OK | `Selección copiada al portapapeles.` | `aria-live="polite"` |
| Error al copiar (portapapeles) | `No se pudo copiar la selección. Revisa los permisos del portapapeles.` | inline `role="alert"` |
| Exportar buffer OK | `Buffer exportado como archivo .txt.` | `aria-live="polite"` |
| Exportar buffer falla | `No se pudo exportar el buffer. La sesión continúa activa.` | inline `role="alert"` |
| Limpiar terminal OK | `Terminal limpia. La sesión sigue activa.` | `aria-live="polite"` |
| Ruta fuera del proyecto | `Solo se pueden abrir rutas del proyecto.` | tooltip / inline `role="alert"` |
| Ruta inexistente | `No se pudo abrir la ruta indicada.` | `aria-live="polite"` / inline |
| Error desconocido | `Ocurrió un error inesperado. Inténtalo de nuevo.` | inline `role="alert"` |

## Decisiones de diseño funcional

- **Q1 = A (PiP)**: el PiP es una vista espejo en vivo y en solo lectura de la salida de la terminal; no mueve el xterm interactivo ni la sesión. Se documenta como decisión de producto confirmada por la persona en `functional-design-questions.md`.
- **Apertura de rutas de proyecto**: reutiliza el patrón ya establecido para el visor en U2 (`SelectedDocumentService.select` + Router a `/workspace` con `returnTo=/terminal`), y usa `AgentState.files` (lista de archivos mencionados que U1 calcula) como comprobación de existencia/accesibilidad para distinguir la ruta existente de la inexistente sin crear endpoints nuevos.
- **Búsqueda literal**: la búsqueda es de subcadena literal, sin expresiones regulares y sin distinguir mayúsculas/minúsculas, sobre el buffer visible y el scrollback; la tecnología concreta del addon o del algoritmo pertenece a las etapas de NFR/Code Generation.
- **Teclado y foco**: se conservan las convenciones de U1/U2 (botones nativos, `aria-disabled` sin `disabled` nativo para deshabilitados con tooltip, `aria-describedby` a tooltips visibles con foco, foco visible, `Escape` cierra y devuelve foco al disparador, `aria-live="polite"` para confirmaciones). El cierre con `[x]` sin sesión no abre diálogo y devuelve el foco a `agent-terminal-toggle`; el cierre con sesión confirmado también devuelve el foco a `agent-terminal-toggle`; al reabrir la ventana desde ese botón el foco entra en `[> Iniciar]`.
- **Sin persistencia nueva**: U3 no escribe en `localStorage` ni en el servidor; el historial de comandos enviados desde Más comandos se registra con `TerminalPreferencesStore.addHistoryCommand` (U1), y la salida/archivos nunca se persisten.
- **Accesibilidad de los slots de U2**: los controles de ventana de U3 y el botón `[...]` se renderizan como controles reales en el header/barra (fuera de contenedores `aria-hidden`), de modo que los lectores de pantalla y el teclado los alcanzan.

## Assumptions & Open Questions

- Se asume que `AgentState.files` (U1) contiene las rutas mencionadas en la salida con separadores `/` o normalizables; si una ruta válida no figura en esa lista, U3 la trata como no accesible y muestra `No se pudo abrir la ruta indicada.` (comportamiento seguro, sin abrir rutas no verificadas).
- Se asume que el navegador local (Chrome/Edge) expone `documentPictureInPicture` cuando soporta Document Picture-in-Picture; si no la expone, aplica la degradación de `[PiP]` (AC7.5.2) sin afectar a la terminal.
- La tecnología concreta de búsqueda/resaltado en xterm y la forma de los enlaces de ruta (addon oficial, API de buffer o proveedor de enlaces de xterm) se decidirán en NFR Requirements / Code Generation dentro de estas reglas funcionales, sin cambiar el comportamiento aquí especificado.
