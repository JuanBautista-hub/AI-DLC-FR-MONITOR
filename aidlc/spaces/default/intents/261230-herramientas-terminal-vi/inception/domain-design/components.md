# Componentes — Domain Design (herramientas-terminal-vi)

## Fuentes y trazabilidad

Este diseño parte de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR8 y NFR1–NFR6), de las historias y criterios de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1–US8.1), del estado actual descrito en `aidlc/spaces/default/codekb/aidlc-viewer/architecture.md` y `aidlc/spaces/default/codekb/aidlc-viewer/component-inventory.md`, y de las prácticas del equipo en `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md` (Angular standalone + signals, BDD/TDD, cobertura 80 %, ESLint/Prettier y Playwright local). El mapeo de componentes de UI se alinea con `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/design-system-mapping.md` e `interaction-spec.md`.

## Catálogo de componentes

```yaml
components:
  - name: TerminalWindow
    summary: Contenedor Angular standalone de la ventana flotante `/app/terminal` que coordina estado de UI, componentes hijos y adaptadores.
    behaviour: >
      Evoluciona `AgentTerminalComponent` como contenedor dueño del estado visual y de la
      orquestación. Recibe las salidas de los componentes hijos (inicio, selección de Gate,
      revisión de artefacto, controles de ventana, respuestas, búsqueda, menús, historial),
      coordina `TerminalApiClient` y `TerminalPreferencesStore` y aplica las reglas exactas
      de `interaction-spec.md`: `sessionActive` independiente de `sessionState`, copy exacto en
      español, estados vacío/cargando/éxito/error/parcial, minimizado/maximizado, foco y
      accesibilidad WCAG 2.1 AA. Es el único consumidor directo de `TerminalPreferencesStore`
      y pasa `lastLauncher` e `history` como entradas (`input()`) a `LauncherMenu`. Atiende
      `reviewRequested` desde `AgentTerminalHeader` —que eleva el output interno `open` de
      `ReviewArtifactButton`— y `pathOpen` desde `TerminalXtermArea`, delegando la apertura en la
      integración existente del visor (`SelectedDocumentService` / Router hacia `/api/file`); el
      confinamiento final de rutas se valida en el backend, no aquí. Obtiene `projectRoot` desde la
      vista anfitriona `/app/terminal` o del estado del proyecto existente en el visor y lo
      propaga como entrada (`input()`) a `TerminalXtermArea` para filtrar las rutas presentadas
      como enlaces clicables. Si falla la apertura de
      `pathOpen` o de `reviewRequested`, traduce el error a una alerta en `TerminalFeedback`: ruta
      fuera del proyecto `Solo se pueden abrir rutas del proyecto.` (AC5.2.2) o ruta
      inexistente/fallo de lectura `No se pudo abrir la ruta indicada.` (AC5.2.3), manteniendo la
      sesión PTY activa y operativa. Al recibir `menuRequested` desde `AgentTerminalHeader`, abre o
      cierra `WindowMenu`. Al recibir `moreRequested` desde `QuickCommandBar`, abre o cierra
      `MoreCommandsMenu`. Cuando el foco está dentro de la ventana de terminal escucha el atajo
      `Ctrl+F`, y atiende el evento `search` emitido por `WindowMenu`: con `sessionActive = true`
      establece `searchOpen = true` y mueve el foco al campo de entrada de `TerminalSearchBar`;
      sin sesión activa ignora `Ctrl+F` y mantiene la opción `Buscar en la terminal` de
      `WindowMenu` deshabilitada con su tooltip. Al recibir `search`, `next`, `previous` y `close`
      desde `TerminalSearchBar`, los reenvía a `TerminalXtermArea` y mantiene el estado
      `searchOpen`/`searchQuery`. Escucha `searchStateChange` de `TerminalXtermArea`, actualiza en
      `TerminalUiState` los atributos `searchResultCount`, `searchCurrentIndex` y
      `searchErrorMessage`, y los pasa como entradas (`[resultCount]`, `[currentIndex]`,
      `[errorMessage]`) a `TerminalSearchBar` para cubrir AC5.1.1 (contador `1 de N` /
      `0 resultados`) y AC5.1.2 (error de inicialización de búsqueda sin romper la sesión); al
      recibir `export`, `copy` y `clear` desde `WindowMenu`,
      los despacha hacia `TerminalXtermArea` para su ejecución y luego traduce su resultado
      (`actionResult`) a una confirmación breve (`aria-live="polite"`) o alerta inline de error
      en `TerminalFeedback`. Atiende los eventos `retry` de `TerminalFeedback` y de
      `TerminalXtermArea` según el tipo de error: en rechazo de allowlist (`Elegir lanzador`), abre
      `LauncherMenu` y mueve el foco al primer lanzador permitido; en fallo de conexión/PTY,
      reintenta el inicio con el último lanzador válido (`lastLauncher`) y enfoca `[> Iniciar]` o
      `xterm` si la sesión abre; en fallo de carga de estado/métricas, vuelve a ejecutar
      `GET /api/agent` vía `TerminalApiClient` y mantiene el foco en `Reintentar` o lo devuelve al
      chip de estado. Al recibir `closeRequested` desde `AgentTerminalHeader`, si
      `sessionActive = true` abre `ConfirmationDialog` (`Cerrar y detener`) y solo tras confirmar
      detiene la sesión, oculta la ventana y devuelve el foco a `agent-terminal-toggle`; si
      `sessionActive = false` oculta la ventana de inmediato sin abrir `ConfirmationDialog` y
      devuelve el foco al botón `agent-terminal-toggle` de `/app/terminal`
      (`data-testid="agent-terminal-toggle"`, `aria-controls="agent-terminal-panel"` y
      `aria-expanded=false`). Al recibir `stop` desde `WindowMenu`, abre `ConfirmationDialog` con
      título `Detener sesión`; al recibir `confirmed`, detiene la sesión PTY vía
      `TerminalApiClient` y mantiene la ventana abierta en estado vacío (`sessionActive = false`);
      al recibir `cancelled` (o `Escape`), cierra el diálogo sin detener la sesión y devuelve el
      foco al disparador correspondiente. Mantiene en `TerminalUiState` los flags `windowOpen`,
      `launcherMenuOpen`, `windowMenuOpen`, `moreCommandsMenuOpen`,
      `confirmationDialogOpen` y `historyLoading`, que garantizan la regla de un solo menú
      abierto a la vez. Registra en `TerminalPreferencesStore` los comandos efectivamente
      enviados en la sesión —respuestas rápidas de `QuickCommandBar`, comandos de
      `MoreCommandsMenu` y líneas enviadas con `Enter` desde `TerminalXtermArea`
      (`commandSubmitted`)— más reciente primero y con límite de 20 entradas; no registra
      líneas vacías ni comandos insertados sin enviar (como `Request Changes: ` o selecciones
      previas del historial hasta pulsar Enter). Deriva `pipAvailable` detectando el soporte de
      `documentPictureInPicture` en el navegador y alterna Picture-in-Picture (`onTogglePip()`),
      degradando sin errores cuando no está disponible. No accede directamente a `localStorage`
      ni construye URLs de API; no contiene lógica de negocio de allowlist, lectura de Gates ni
      métricas del sistema.
    responsibilities:
      - Orquestar el estado y los eventos entre sus componentes hijos y servicios
      - Derivar `sessionActive`, estado de carga y estados de ventana desde el contrato de estado
      - Mantener el foco y las transiciones de ventana definidas en `interaction-spec.md`
      - Componer la ventana con los componentes hijos y `ConfirmationDialog`
      - Obtener `projectRoot` desde la vista anfitriona `/app/terminal` o del estado del proyecto existente en el visor y propagarlo como entrada (`input()`) a `TerminalXtermArea`
      - Atender `reviewRequested` desde `AgentTerminalHeader` (que eleva `open` de `ReviewArtifactButton`) y `pathOpen` desde `TerminalXtermArea`, y delegar la apertura en el visor existente (`SelectedDocumentService`/Router hacia `/api/file`); traducir fallos de ruta a `Solo se pueden abrir rutas del proyecto.` o `No se pudo abrir la ruta indicada.` en `TerminalFeedback` manteniendo la sesión PTY activa
      - Abrir/cerrar `WindowMenu` al recibir `menuRequested` desde `AgentTerminalHeader` y `MoreCommandsMenu` al recibir `moreRequested` desde `QuickCommandBar`
      - Escuchar `Ctrl+F` con el foco dentro de la ventana y el evento `search` de `WindowMenu`; con `sessionActive = true` abrir `TerminalSearchBar` (`searchOpen = true`) y enfocar su campo, y sin sesión activa ignorar `Ctrl+F` y mantener `Buscar en la terminal` deshabilitada con su tooltip
      - Reenviar `search`, `next`, `previous` y `close` desde `TerminalSearchBar` hacia `TerminalXtermArea` y mantener `searchOpen`/`searchQuery`
      - Escuchar `searchStateChange` de `TerminalXtermArea`, actualizar `searchResultCount`, `searchCurrentIndex` y `searchErrorMessage` en `TerminalUiState` y pasarlos como entradas (`[resultCount]`, `[currentIndex]`, `[errorMessage]`) a `TerminalSearchBar` (AC5.1.1 y AC5.1.2)
      - Despachar `export`, `copy` y `clear` recibidos de `WindowMenu` hacia `TerminalXtermArea` y traducir su `actionResult` a confirmación o alerta en `TerminalFeedback`
      - Atender `retry` de `TerminalFeedback` y `TerminalXtermArea` según el tipo de error: en allowlist, abrir `LauncherMenu` y enfocar el primer lanzador permitido; en conexión/PTY, reintentar el inicio con el último lanzador válido y enfocar `[> Iniciar]` o `xterm` si la sesión abre; en carga de estado/métricas, repetir `GET /api/agent` vía `TerminalApiClient` manteniendo el foco en `Reintentar` o en el chip de estado
      - Gestionar `closeRequested` desde `AgentTerminalHeader`: con `sessionActive = false`, ocultar la ventana de inmediato sin `ConfirmationDialog` y devolver el foco a `agent-terminal-toggle`; con `sessionActive = true`, abrir `ConfirmationDialog` (`Cerrar y detener`) y, tras confirmar, detener la sesión, ocultar la ventana y devolver el foco a `agent-terminal-toggle`
      - Gestionar `stop` desde `WindowMenu`: abrir `ConfirmationDialog` con título `Detener sesión`; al recibir `confirmed`, detener la sesión PTY vía `TerminalApiClient` y mantener la ventana abierta en estado vacío (`sessionActive = false`); al recibir `cancelled` o `Escape`, cerrar el diálogo sin detener la sesión y devolver el foco al disparador correspondiente
      - Mantener en `TerminalUiState` los flags `windowOpen`, `launcherMenuOpen`, `windowMenuOpen`, `moreCommandsMenuOpen`, `confirmationDialogOpen` y `historyLoading`, garantizando la regla de un solo menú abierto a la vez
      - Registrar en `TerminalPreferencesStore` los comandos enviados (respuestas rápidas, comandos de Más comandos y `commandSubmitted` de `TerminalXtermArea`), más reciente primero, límite 20, excluyendo líneas vacías e inserciones sin enviar
      - Leer/escribir `TerminalPreferencesStore` y pasar `lastLauncher`/`history` a `LauncherMenu`
      - Derivar `pipAvailable` desde `documentPictureInPicture` y alternar Picture-in-Picture (`onTogglePip()`) con degradación sin errores
    depends_on:
      - component: AgentTerminalHeader
        interaction: Renderiza el header y atiende sus eventos de inicio, Gate y controles de ventana
        style: sync
      - component: QuickCommandBar
        interaction: Renderiza la barra de comandos rápidos y recibe respuestas y aperturas de Más comandos
        style: sync
      - component: WaitingNoticeBar
        interaction: Renderiza el aviso accesible de espera o modo manual
        style: sync
      - component: TerminalSearchBar
        interaction: Controla la barra de búsqueda y reenvía sus eventos search/next/previous/close a TerminalXtermArea
        style: sync
      - component: LauncherMenu
        interaction: Abre el menú Iniciar y procesa inicio de lanzador, historial y cierre
        style: sync
      - component: WindowMenu
        interaction: Abre/cierra el menú desplegable al recibir menuRequested desde AgentTerminalHeader y atiende sus acciones
        style: sync
      - component: MoreCommandsMenu
        interaction: Ejecuta los comandos secundarios del menú Más comandos
        style: sync
      - component: TerminalFeedback
        interaction: Muestra alertas inline y confirmaciones breves
        style: sync
      - component: TerminalXtermArea
        interaction: Muestra xterm y los estados vacío/carga/error; recibe rutas, reintentos, acciones y eventos de búsqueda; enfoca xterm al cerrar la búsqueda
        style: sync
      - component: ConfirmationDialog
        interaction: Pide confirmación para detener sesión o cerrar con sesión activa
        style: sync
      - component: TerminalApiClient
        interaction: Solicita estado, inicio, entrada, resize y detención; recibe eventos SSE `agent` y `change` por SharedEventStream y re-consulta GET /api/agent
        style: sync
      - component: TerminalPreferencesStore
        interaction: Lee y guarda último lanzador e historial de comandos
        style: sync
    dependents: []
    external_dependencies:
      - name: SelectedDocumentService / Router del visor hacia /api/file
        kind: other
        purpose: Abrir en el visor existente el artefacto de Gate o la ruta de proyecto recibida en reviewRequested/pathOpen
    entities:
      - name: TerminalUiState
        identifier: windowId
        attributes: [sessionState, sessionActive, minimized, maximized, selectedGateId, pipActive, pipAvailable, searchOpen, searchQuery, searchResultCount, searchCurrentIndex, searchErrorMessage, alert, toast, windowOpen, launcherMenuOpen, windowMenuOpen, moreCommandsMenuOpen, confirmationDialogOpen, historyLoading]
        references:
          - entity: GatePending
            owned_by: TerminalContextProvider
            relationship: cada estado de ventana selecciona como máximo un Gate pendiente
          - entity: TerminalSessionInfo
            owned_by: TerminalSession
            relationship: el estado de ventana refleja el estado de la sesión PTY

  - name: AgentTerminalHeader
    summary: Header en dos filas con inicio, título, chip CPU/RAM, contexto AI-DLC, chips de Gate, revisar artefacto y controles de ventana.
    behaviour: >
      Implementa el header de `interaction-spec.md` y compone `SystemStatusChip`,
      `GateChipGroup` y `ReviewArtifactButton`. Impide iniciar otro lanzador con sesión activa,
      muestra `Gate: sin gates` y `Revisar artefacto` deshabilitado sin sesión aunque haya Gates
      en disco, muestra `Gate: error` si `aidlc-state.md` es ilegible, mantiene etiquetas
      dinámicas de `[#]`, `[-]`, `[PiP]`, `[x]`, `[⋮]`, foco visible y orden lógico de tabulación.
      Presenta el estado no soportado de `[PiP]` con `aria-disabled="true"` sin `disabled` nativo,
      enfocable por teclado y con `aria-describedby` apuntando al tooltip `Picture-in-Picture no
      está disponible en este navegador.`; cuando está disponible refleja `aria-pressed` y las
      etiquetas dinámicas de apertura/cierre de PiP. Es el único dueño de renderizar el botón
      `[⋮]` (con su etiqueta dinámica y `aria-expanded`) y de emitir `menuRequested` al pulsarlo.
      Recibe `open` de `ReviewArtifactButton` y lo eleva como `reviewRequested`. Emite hacia
      `TerminalWindow` los outputs `startRequested`, `gateSelected`, `reviewRequested`,
      `minimizeRequested`, `toggleMaximizeRequested`, `togglePipRequested`, `closeRequested` y
      `menuRequested`.
    responsibilities:
      - Presentar las dos filas del header y sus controles
      - Renderizar el botón `[⋮]` con `aria-label="Menú de ventana"`, etiqueta dinámica y `aria-expanded`, y emitir `menuRequested`
      - Recibir `open` de `ReviewArtifactButton` y elevar `reviewRequested` hacia `TerminalWindow`
      - Emitir hacia `TerminalWindow` los outputs `startRequested`, `gateSelected`, `reviewRequested`, `minimizeRequested`, `toggleMaximizeRequested`, `togglePipRequested`, `closeRequested` y `menuRequested`
      - Propagar `loading`, `metrics`, `context`, `gates`, `sessionActive`, `maximized` y estado de PiP
      - Presentar `[PiP]` activo/inactivo con `aria-pressed` y no soportado con `aria-disabled="true"`, `aria-describedby` y tooltip de no disponible
    depends_on:
      - component: SystemStatusChip
        interaction: Muestra el estado CPU/RAM en la fila 1
        style: sync
      - component: GateChipGroup
        interaction: Muestra los chips de Gate o el indicador de estado en la fila 2
        style: sync
      - component: ReviewArtifactButton
        interaction: Muestra y dispara la revisión del artefacto seleccionado
        style: sync
    dependents:
      - component: TerminalWindow
        interaction: Renderiza el header y atiende sus eventos de inicio, Gate y controles de ventana
        style: sync
    external_dependencies: []
    entities: []

  - name: SystemStatusChip
    summary: Chip de estado del sistema con CPU/RAM leídos del módulo `os` en el mismo ciclo de estado.
    behaviour: >
      Muestra `CPU {n}%  RAM {n}%`, `Conectando...` durante la carga, `CPU/RAM: No disponible`
      en error total y `n/d` solo en la métrica faltante en parcial. En ancho de ventana de
      640–1023 px es enfocable con `tabindex="0"` y `aria-describedby` apuntando al tooltip
      del estado en todos los estados que muestran tooltip; en ancho amplio no es interactivo.
      Usa `role="status"` en carga y no comunica estados solo por color.
    responsibilities:
      - Renderizar el chip CPU/RAM y sus estados degradados
      - Exponer el tooltip accesible del chip acortado
    depends_on: []
    dependents:
      - component: AgentTerminalHeader
        interaction: Muestra el estado CPU/RAM en la fila 1
        style: sync
    external_dependencies: []
    entities: []

  - name: GateChipGroup
    summary: Grupo de chips de Gates pendientes con selección única, estado sin sesión y estados de lectura de `aidlc-state.md`.
    behaviour: >
      Con `sessionActive = false` muestra siempre `Gate: sin gates` sin chips aunque existan
      Gates pendientes en disco. Con sesión activa renderiza un chip por Gate, selecciona el
      primero por defecto y permite cambiar selección con clic, Enter o Espacio usando
      `aria-pressed`; Tab no cambia la selección. Muestra `Gate no detectado` en modo manual,
      `Gate: error` cuando `aidlc-state.md` es ilegible y `Gate: sin gates` cuando no hay Gates.
      Emite `select` con el identificador/stage del Gate seleccionado.
    responsibilities:
      - Renderizar chips o el indicador de Gate según estado y sesión
      - Gestionar selección única y teclado
      - Emitir la selección de Gate y recalcular el estado de revisión del artefacto
    depends_on: []
    dependents:
      - component: AgentTerminalHeader
        interaction: Muestra los chips de Gate o el indicador de estado en la fila 2
        style: sync
    external_dependencies: []
    entities: []

  - name: ReviewArtifactButton
    summary: Botón presentacional para solicitar la revisión del artefacto del Gate seleccionado, con estados deshabilitados accesibles.
    behaviour: >
      Emite `open` con la ruta/identificador del artefacto asociado al Gate seleccionado cuando
      está habilitado; no abre archivos ni resuelve o confina rutas (el confinamiento de
      artefactos de Gate corresponde a `TerminalContextProvider` y la lectura confinada de
      `/api/file` al backend). Sin sesión activa, sin Gates, con `aidlc-state.md` ilegible o con
      Gate sin artefacto permanece deshabilitado con `aria-disabled="true"` sin `disabled`
      nativo, enfocable y con `aria-describedby` apuntando al tooltip exacto de su causa;
      ignora clic/Enter/Espacio. Recalcula `aria-label` y tooltip al cambiar de chip.
    responsibilities:
      - Renderizar el botón Revisar artefacto y su nombre accesible dinámico
      - Exponer el tooltip correcto en cada causa de deshabilitado
      - Emitir `open` con la ruta/identificador del artefacto seleccionado sin abrirlo
    depends_on: []
    dependents:
      - component: AgentTerminalHeader
        interaction: Muestra y dispara la revisión del artefacto seleccionado
        style: sync
    external_dependencies: []
    entities: []

  - name: QuickCommandBar
    summary: Barra de comandos rápidos de respuesta y botón de Más comandos, separada del aviso en pantalla.
    behaviour: >
      `Approve`, `Looks correct` y `Continue` se envían de inmediato a la sesión y se confirman
      en `aria-live="polite"`; `Request Changes` inserta `Request Changes: ` en la línea de
      entrada de `xterm` sin enviarlo y mueve el foco a `xterm` para completar con Enter. Es el
      único dueño de renderizar el botón `[...]` —con estado deshabilitado
      `aria-disabled="true"` y tooltip sin sesión activa— y de emitir `moreRequested` para
      abrir/cerrar `MoreCommandsMenu`; al cerrarse el menú con Escape el foco vuelve a este botón
      `[...]`. Sin sesión activa o sin Gate pendiente en modo normal, las respuestas quedan
      deshabilitadas con `aria-disabled="true"` y tooltip; con sesión activa en modo manual o
      `aidlc-state.md` ilegible, respuestas y `[...]` permanecen habilitados.
    responsibilities:
      - Renderizar los cuatro botones de respuesta y el botón `[...]` con `aria-disabled="true"` y tooltip sin sesión activa
      - Distinguir envío inmediato de inserción para edición
      - Emitir `respond`, `insertToXterm` y `moreRequested` (apertura/cierre de `MoreCommandsMenu`)
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Renderiza la barra de comandos rápidos y recibe respuestas y aperturas de Más comandos
        style: sync
    external_dependencies: []
    entities: []

  - name: WaitingNoticeBar
    summary: Barra de aviso accesible de espera de respuesta y modo manual, con soporte de error de lectura.
    behaviour: >
      Región `aria-live="polite"` con `role="status"` no interactiva. Muestra el texto exacto
      de espera con 1 Gate, contador con 2 o más Gates, mensaje de modo manual o mensaje de error
      `No se pudo leer el estado de Gates (aidlc-state.md).` cuando `error === true`. `visible`
      cubre sesión activa con Gate pendiente, modo manual o error de lectura. En ventana
      minimizada la región permanece montada en el DOM con `sr-only` para no perder el anuncio.
    responsibilities:
      - Renderizar el aviso exacto según estado
      - Mantener la región accesible oculta cuando la ventana está minimizada
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Renderiza el aviso accesible de espera o modo manual
        style: sync
    external_dependencies: []
    entities: []

  - name: TerminalSearchBar
    summary: Barra de búsqueda en la salida de xterm con siguiente/anterior, contador y cierre accesible.
    behaviour: >
      Se abre con `Ctrl+F` o desde el menú de ventana solo con sesión activa; sin sesión activa
      `Ctrl+F` se ignora y la opción del menú está deshabilitada con tooltip. Tiene etiqueta
      visible `Buscar`, placeholder y `aria-label`, contador `aria-live="polite"`, emite `search`,
      `next`, `previous` y `close`; `Escape` emite `close` para que `TerminalWindow` lo reenvíe a
      `TerminalXtermArea`, que aplica la búsqueda/resaltado y devuelve el foco a `xterm`. No toca
      la instancia de xterm directamente. Recibe como entradas `[resultCount]`, `[currentIndex]` y
      `[errorMessage]` alimentadas por `TerminalWindow` a partir del evento `searchStateChange` de
      `TerminalXtermArea`; con ellas muestra el contador `1 de N` / `0 resultados` en
      `aria-live="polite"` y `errorMessage` en `role="status"`/`aria-live="polite"` sin romper la
      sesión. No ofrece Exportar buffer.
    responsibilities:
      - Controlar la entrada de búsqueda y la navegación de coincidencias
      - Mostrar el contador y el estado de error de inicialización a partir de las entradas `resultCount`, `currentIndex` y `errorMessage`
      - Emitir `search`, `next`, `previous` y `close` para que `TerminalWindow` los reenvíe a `TerminalXtermArea`
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Controla la barra de búsqueda y sus eventos de búsqueda, navegación y cierre
        style: sync
    external_dependencies: []
    entities: []

  - name: LauncherMenu
    summary: Menú Iniciar con lanzadores permitidos, último lanzador destacado e historial accionable de comandos.
    behaviour: >
      Menú `role="menu"` con `arrow`/Enter/Escape, `aria-haspopup` y `aria-expanded`. Solo
      muestra lanzadores permitidos; con sesión activa `[> Iniciar]` sigue disponible para
      consultar historial pero los lanzadores quedan deshabilitados con `aria-disabled="true"` y
      tooltip, sin iniciar otra sesión. El historial muestra hasta 20 comandos, más reciente
      primero; activar una entrada inserta el comando en la línea de entrada de `xterm` sin
      enviarlo, cierra el menú y enfoca `xterm`. Muestra carga con `historyLoading`, vacío
      `Sin comandos recientes` y degradación si `localStorage` falla. El rechazo de lanzador se
      delega a `TerminalFeedback`; este menú no renderiza `Elegir lanzador` dentro de sí mismo.
    responsibilities:
      - Renderizar los lanzadores permitidos y el historial
      - Gestionar apertura/cierre, navegación por teclado y foco inicial
      - Emitir `start`, `historySelect` y `close`
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Abre el menú Iniciar y procesa inicio de lanzador, historial y cierre
        style: sync
    external_dependencies: []
    entities: []

  - name: WindowMenu
    summary: Menú desplegable de ventana (`role="menu"`) con Exportar buffer, Copiar selección, Limpiar terminal, Buscar en la terminal y Detener sesión.
    behaviour: >
      Menú `role="menu"` hijo directo de `TerminalWindow`, separado de Más comandos;
      `aria-label="Menú de ventana"`. `TerminalWindow` lo abre y cierra al recibir
      `menuRequested` desde `AgentTerminalHeader`; este componente no renderiza el botón `[⋮]`
      ni emite `toggle`. Sin sesión activa las acciones que la requieren quedan deshabilitadas
      con `aria-disabled="true"` y tooltip, y `Buscar en la terminal` deshabilitado con su tooltip
      propio. Emite `search`, `export`, `copy`, `clear` y `stop`; Escape cierra y devuelve foco
      al botón `[⋮]` del header. Las confirmaciones breves se anuncian en `TerminalFeedback`;
      los fallos de detención se gestionan solo en `ConfirmationDialog`.
    responsibilities:
      - Renderizar el menú desplegable `role="menu"` y sus acciones
      - Gestionar disponibilidad por sesión y teclado
      - Emitir las acciones del menú de ventana (`search`, `export`, `copy`, `clear`, `stop`)
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Atiende las acciones del menú de ventana
        style: sync
    external_dependencies: []
    entities: []

  - name: MoreCommandsMenu
    summary: Menú desplegable Más comandos (`role="menu"`) con comandos secundarios y atajos, separado del menú de ventana.
    behaviour: >
      Menú `role="menu"` hijo directo de `TerminalWindow`, separado del menú de ventana. No
      renderiza el botón `[...]` ni emite su apertura: `QuickCommandBar` es el único dueño de
      ese botón y de `moreRequested`, y `TerminalWindow` abre o cierra este menú al recibirlo.
      Contiene `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version` y `Park`.
      Activar un ítem envía el comando de inmediato a la sesión activa y cierra el menú. Un solo
      menú abierto a la vez; `Escape` cierra y devuelve foco al botón `[...]` de `QuickCommandBar`.
      Emite `run` y `close`.
    responsibilities:
      - Renderizar el menú desplegable `role="menu"` y los comandos secundarios
      - Emitir `run` con el comando seleccionado y `close` al cerrar
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Ejecuta los comandos secundarios del menú Más comandos
        style: sync
    external_dependencies: []
    entities: []

  - name: TerminalFeedback
    summary: Alertas inline accionables y región aria-live para confirmaciones breves.
    behaviour: >
      Agrupa el patrón `InlineAlert` + `FeedbackRegion`: errores inline con `role="alert"` y
      botón de acción (`Elegir lanzador` en allowlist; `Reintentar` en el resto) según el tipo de
      error definido en `interaction-spec.md`; confirmaciones breves en `aria-live="polite"`;
      textos exactos en español, sin JSON crudo ni secretos. Emite `retry` al pulsar la acción
      para que `TerminalWindow` ejecute el flujo correspondiente y gestione el foco; no mueve el
      foco a componentes ajenos ni mezcla el aviso con los botones de respuesta.
    responsibilities:
      - Renderizar errores inline y confirmaciones breves
      - Renderizar el botón de acción (`Elegir lanzador` o `Reintentar`) y emitir `retry` al pulsarlo, sin gestionar el foco de componentes ajenos
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Muestra alertas inline y confirmaciones breves
        style: sync
    external_dependencies: []
    entities: []

  - name: TerminalXtermArea
    summary: Área de terminal xterm con estados vacío/carga/activo/error, búsqueda, detección de enlaces de rutas y soporte de exportación/copia/limpieza.
    behaviour: >
      `<main>` con xterm y `FitAddon`; `state` distingue `idle`, `loading`, `active` y `error`.
      En error muestra sesión no disponible con botón `Reintentar` y emite `retry`; en `idle`
      muestra el mensaje de dos líneas; en `loading` el texto de carga accesible. Recibe la entrada
      `projectRoot` para filtrar qué rutas detectadas se presentan como enlaces clicables en
      `xterm`, y emite `pathOpen` con la ruta detectada; no abre archivos ni valida el
      confinamiento final (esa validación corresponde a la lectura confinada existente del backend
      para `/api/file`, y a `TerminalContextProvider` para artefactos de Gate). Ejecuta sobre la
      instancia de `xterm` las acciones que despacha `TerminalWindow`:
      **Exportar buffer (FR5.3)** serializando el contenido actual del buffer de `xterm` y
      disparando su descarga como archivo; **Copiar selección** obteniendo el texto seleccionado
      en `xterm` y copiándolo al portapapeles; **Limpiar terminal (FR7.2)** borra la vista visible
      y el scrollback de `xterm` manteniendo la sesión PTY activa. Emite `commandSubmitted` con el
      texto de la línea cuando el usuario pulsa `Enter` en `xterm`, para que `TerminalWindow` lo
      registre en el historial; no emite líneas vacías ni texto insertado sin enviar. Emite
      `actionResult` con el resultado de cada acción despachada desde `WindowMenu`: `export`
      (éxito o error de descarga), `copy` (éxito, `sin selección` o error de portapapeles) y
      `clear` (éxito al borrar la vista visible y el scrollback de `xterm` manteniendo la sesión
      PTY activa). Recibe de `TerminalWindow` los eventos `search`, `next`,
      `previous` y `close` procedentes de `TerminalSearchBar`: aplica búsqueda y resaltado en
      `xterm`, navega entre coincidencias, limpia el resaltado al cerrar y devuelve el foco a
      `xterm`. Emite `searchStateChange` con `{ resultCount, currentIndex, errorMessage? }` cada
      vez que ejecuta una búsqueda, navega a la siguiente/anterior coincidencia o falla la
      inicialización del addon de búsqueda en `xterm`. La sesión PTY no se detiene al desmontar;
      mantiene búsqueda y selección sin persistir salida ni archivos.
    responsibilities:
      - Renderizar xterm y los estados de la salida
      - Recibir `projectRoot` y filtrar las rutas presentadas como enlaces clicables en `xterm`
      - Detectar enlaces de rutas y emitir `pathOpen` con la ruta detectada
      - Recibir `search`/`next`/`previous`/`close` de la búsqueda, aplicar búsqueda/resaltado y navegación en `xterm`, limpiar el resaltado y enfocar `xterm` al cerrar
      - Emitir `searchStateChange` con `{ resultCount, currentIndex, errorMessage? }` tras cada búsqueda, navegación next/previous o fallo de inicialización del addon de búsqueda
      - Ajustar dimensiones con `FitAddon`
      - Emitir `commandSubmitted` al pulsar `Enter` en `xterm` (solo líneas no vacías efectivamente enviadas)
      - Ejecutar Exportar buffer: serializar el buffer actual de `xterm` y disparar su descarga como archivo
      - Ejecutar Copiar selección: obtener el texto seleccionado en `xterm` y copiarlo al portapapeles
      - Ejecutar Limpiar terminal: borrar la vista visible y el scrollback de `xterm` manteniendo la sesión PTY activa
      - Emitir `actionResult` con éxito, sin selección o error de `export`/`copy`/`clear` (en `clear`, éxito al borrar la vista visible y el scrollback de `xterm` manteniendo la sesión PTY activa) para que `TerminalWindow` lo traduzca a confirmación o alerta
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Muestra xterm y los estados vacío/carga/error; recibe rutas y reintentos
        style: sync
    external_dependencies:
      - name: "@xterm/xterm y addons"
        kind: other
        purpose: Renderizar la terminal, ajustar dimensiones y soportar búsqueda/enlaces
    entities: []

  - name: ConfirmationDialog
    summary: Diálogo modal reutilizable para detener sesión y cerrar ventana, con error y foco accesibles.
    behaviour: >
      Reutiliza `ConfirmationDialogComponent` con `title`, `message`, `confirmLabel`,
      `cancelLabel` y `errorMessage`; `role="dialog"`, `aria-modal="true"` y
      `aria-describedby`. El foco inicial queda en `Cancelar`; Escape/Cancelar cierran sin
      detener y devuelven foco al disparador. Al fallar la detención muestra el error en
      `role="alert"` y mueve el foco al botón principal de confirmación, que permanece habilitado
      para reintentar. Confirmar `Detener sesión` mantiene la ventana abierta en vacío; confirmar
      `Cerrar y detener` cierra/oculta la ventana y el foco pasa al botón `agent-terminal-toggle`
      de `/app/terminal`. Emite `confirmed` y `cancelled`.
    responsibilities:
      - Presentar la confirmación modal y sus estados de error
      - Gestionar foco atrapado, Escape/Cancelar y retorno de foco
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Pide confirmación para detener sesión o cerrar con sesión activa
        style: sync
    external_dependencies: []
    entities: []

  - name: TerminalApiClient
    summary: Servicio Angular de acceso HTTP/SSE al contrato de terminal, refresco de estado y normalización de errores RFC 9457.
    behaviour: >
      Encapsula `GET /api/agent`, `GET /api/agent/files` y `POST /api/agent/start|input|resize|stop`
      mediante `HttpClient`, y consume eventos SSE `agent` y `change` por la conexión compartida
      de `ViewerDataService`. Cuando el watcher publica `change` (por cambios en `aidlc-state.md`
      o artefactos) o un evento `agent` cambia el estado de sesión, re-consulta `GET /api/agent`
      para refrescar CPU/RAM y contexto/Gates en el mismo ciclo de estado. Normaliza errores
      `application/problem+json` a mensajes claros en español sin exponer cuerpos crudos ni
      secretos; serializa la entrada y aplica el tratamiento de estados/carga/error esperado por
      `TerminalWindow`. No persiste preferencias ni decide reglas de presentación.
    responsibilities:
      - Exponer el contrato HTTP de terminal a la UI
      - Suscribirse a eventos `agent` y `change` sin abrir conexiones SSE duplicadas y re-consultar `GET /api/agent`
      - Traducir errores RFC 9457 y timeouts a resultados de dominio
    depends_on:
      - component: TerminalHttpApi
        interaction: Invoca únicamente los endpoints HTTP `/api/agent*` de TerminalHttpApi; la señal SSE (`agent` y `change`) llega exclusivamente por `SharedEventStream` (store SSE y watcher del proyecto), no producida por TerminalHttpApi
        style: sync
    dependents:
      - component: TerminalWindow
        interaction: Solicita estado, inicio, entrada, resize y detención; recibe eventos SSE `agent` y `change` por SharedEventStream y re-consulta GET /api/agent
        style: sync
    external_dependencies:
      - name: SharedEventStream (ViewerDataService)
        kind: other
        purpose: Reutilizar la conexión SSE compartida del visor para eventos `agent` y `change` que disparan la re-consulta de estado
    entities: []

  - name: TerminalPreferencesStore
    summary: Adaptador Angular hoja para último lanzador e historial de comandos en `localStorage`.
    behaviour: >
      Persiste únicamente el último lanzador permitido y el historial de hasta 20 comandos, más
      reciente primero, bajo claves namespaced por proyecto/space; nunca guarda salida de
      terminal ni archivos. Tolera `localStorage` no disponible, JSON corrupto o cuota agotada
      devolviendo estado vacío sin bloquear el inicio ni borrar el último lanzador válido.
      Mantiene modelos/funciones puras probables sin navegador y no accede al DOM.
    responsibilities:
      - Leer y escribir último lanzador e historial con límite
      - Aislar datos por proyecto/space y degradar de forma explícita
    depends_on: []
    dependents:
      - component: TerminalWindow
        interaction: Lee y guarda último lanzador e historial de comandos
        style: sync
    external_dependencies:
      - name: localStorage
        kind: other
        purpose: Persistir preferencias e historial por proyecto/space
    entities:
      - name: LauncherPreference
        identifier: projectKey
        attributes: [lastLauncher, updatedAt]
      - name: CommandHistoryEntry
        identifier: sequence
        attributes: [command, createdAt]

  - name: TerminalHttpApi
    summary: Manejador HTTP backend de `/api/agent*`, único compositor del estado extendido, que autoriza escrituras y aplica RFC 9457.
    behaviour: >
      Expone `GET /api/agent`, `GET /api/agent/files` y `POST /api/agent/start|input|resize|stop`.
      Exige `sameOrigin` en lecturas y `trustedLocal` o `sameOrigin` + `x-viewer-token` en
      escrituras. Es el único dueño de componer el estado extendido (`sesión + CPU/RAM +
      contexto AI-DLC/Gates`) en `GET /api/agent`, combinando `TerminalSession`,
      `SystemMetricsProvider` y `TerminalContextProvider` en el mismo ciclo de estado; no
      publica payloads extendidos por SSE. En `start` valida la allowlist con
      `TerminalLauncherPolicy` y, si se rechaza, responde `400` `application/problem+json` con
      `type`, `title`, `status`, `detail` e `instance` sin abrir ni modificar la sesión PTY; no
      filtra secretos ni detalles internos en 5xx.
    responsibilities:
      - Atender y autorizar las rutas HTTP de terminal
      - Componer el estado extendido con sesión, CPU/RAM y contexto/Gates en `GET /api/agent`
      - Traducir rechazos y fallos a RFC 9457 en español
    depends_on:
      - component: TerminalSession
        interaction: Consulta información/buffer/archivos y ejecuta start/input/resize/stop
        style: sync
      - component: TerminalLauncherPolicy
        interaction: Valida el lanzador antes de iniciar la sesión
        style: sync
      - component: TerminalContextProvider
        interaction: Obtiene contexto AI-DLC, Gates pendientes y artefacto asociado
        style: sync
      - component: SystemMetricsProvider
        interaction: Obtiene la muestra CPU/RAM del ciclo de estado
        style: sync
    dependents:
      - component: TerminalApiClient
        interaction: Invoca únicamente los endpoints HTTP `/api/agent*` de TerminalHttpApi; la señal SSE (`agent` y `change`) llega exclusivamente por `SharedEventStream` (store SSE y watcher del proyecto), no producida por TerminalHttpApi
        style: sync
    external_dependencies: []
    entities: []

  - name: TerminalSession
    summary: Servicio de sesión PTY única con buffer, eventos SSE de sesión y detección de archivos mencionados.
    behaviour: >
      Posee el ciclo de vida de la sesión PTY única: `start`, `input`, `resize`, `stop`,
      buffer circular acotado, agrupación de salida por throttle, publicación de eventos `agent`
      de salida/estado de sesión por el store SSE y detección de archivos mencionados. No
      depende de `SystemMetricsProvider` ni de `TerminalContextProvider` y no incluye CPU/RAM ni
      contexto/Gates en sus eventos. Revalida la allowlist con `TerminalLauncherPolicy` antes de
      inyectar el comando como defensa en profundidad; un lanzador no permitido no abre ni
      modifica la sesión previa. Si `node-pty` no está disponible degrada con `available: false`
      sin romper el servidor. Mantiene la sesión aunque la UI se desmonte y no detiene el PTY
      salvo petición explícita.
    responsibilities:
      - Gestionar la sesión PTY, el buffer y los eventos `agent` de salida/estado de sesión
      - Validar la allowlist antes de inyectar el comando
      - Informar el estado de sesión y los archivos mencionados
    depends_on:
      - component: TerminalLauncherPolicy
        interaction: Revalida el lanzador antes de abrir o inyectar en el PTY
        style: sync
    dependents:
      - component: TerminalHttpApi
        interaction: Consulta información/buffer/archivos y ejecuta start/input/resize/stop
        style: sync
    external_dependencies:
      - name: node-pty / PTY del sistema
        kind: other
        purpose: Abrir y comunicar la sesión de shell del agente
      - name: store SSE (server/services/store.ts)
        kind: other
        purpose: Publicar eventos `agent` de salida y estado
    entities:
      - name: TerminalSessionInfo
        identifier: sessionId
        attributes: [available, running, cwd, pid, cols, rows, startedAt, command, exitCode, error]
        references: []
      - name: TerminalOutputSnapshot
        identifier: snapshotId
        attributes: [content, files, updatedAt]

  - name: TerminalLauncherPolicy
    summary: Política única de allowlist de lanzadores permitidos para `/api/agent/start`.
    behaviour: >
      Define como permitidos `opencode`, `claude`, `kiro-cli` y cadena vacía (solo shell);
      rechaza cualquier otro valor, incluidas variantes con mayúsculas distintas o caracteres
      adicionales. No ejecuta procesos ni toca el PTY; devuelve una decisión de validación que
      `TerminalHttpApi` y `TerminalSession` usan para rechazar con `400` RFC 9457. No confunde
      esta allowlist con el catálogo de runners `/aidlc` de `command-catalog.ts`.
    responsibilities:
      - Ser la fuente única de lanzadores permitidos
      - Validar el comando recibido y devolver la decisión de política
    depends_on: []
    dependents:
      - component: TerminalHttpApi
        interaction: Valida el lanzador antes de iniciar la sesión
        style: sync
      - component: TerminalSession
        interaction: Revalida el lanzador antes de abrir o inyectar en el PTY
        style: sync
    external_dependencies: []
    entities:
      - name: AllowedLauncher
        identifier: command
        attributes: [label]

  - name: TerminalContextProvider
    summary: Lector backend del contexto AI-DLC, Gates pendientes y artefacto asociado, única capa de confinamiento de artefactos de Gate.
    behaviour: >
      Lee `aidlc-state.md` y el árbol del intent activo para derivar `AidlcContext` (intent,
      fase, stage) y los `GatePending` con su `artifactPath` confinado al proyecto. Es la única
      capa responsable del confinamiento de rutas de artefactos de Gate; la validación de
      lectura confinada existente del backend para `/api/file` sigue siendo la única capa para
      rutas de proyecto. Distingue `Gate no detectado` de `Gate: error` (lectura fallida),
      `Contexto no disponible` de `Sin intent activo`, y `Gate: sin gates` cuando no hay Gates.
      Expone el estado de lectura para que header, chips y avisos muestren textos exactos; no
      modifica archivos del intent ni abre artefactos.
    responsibilities:
      - Leer el estado AI-DLC y derivar contexto, Gates y rutas de artefacto confinadas al proyecto
      - Exponer el estado de lectura y fallbacks exactos
    depends_on: []
    dependents:
      - component: TerminalHttpApi
        interaction: Obtiene contexto AI-DLC, Gates pendientes y artefacto asociado
        style: sync
    external_dependencies:
      - name: Árbol AI-DLC del proyecto (aidlc-state.md y artefactos)
        kind: other
        purpose: Leer contexto del intent, Gates pendientes y rutas de artefactos
    entities:
      - name: AidlcContext
        identifier: intent
        attributes: [phase, stage, status, contextState]
      - name: GatePending
        identifier: id
        attributes: [stage, artifactPath, artifactExists]
        references:
          - entity: AidlcContext
            owned_by: TerminalContextProvider
            relationship: cada GatePending pertenece al contexto del intent activo

  - name: SystemMetricsProvider
    summary: Lector backend de CPU/RAM del sistema usando el módulo `os`, consultado por TerminalHttpApi en el ciclo de estado.
    behaviour: >
      Obtiene CPU y RAM mediante `os` y los devuelve como `SystemMetricSample` a
      `TerminalHttpApi`, que compone el estado extendido en `GET /api/agent`, sin endpoint ni
      polling separado y sin publicar eventos SSE propios. Si la lectura falla o una métrica no
      está disponible, devuelve la muestra con `available` falso y/o el campo faltante nulo para
      que la UI degrade a `CPU/RAM: No disponible` o `n/d` sin bloquear la terminal.
    responsibilities:
      - Muestrear CPU/RAM del sistema para TerminalHttpApi
      - Señalar disponibilidad parcial o total de las métricas
    depends_on: []
    dependents:
      - component: TerminalHttpApi
        interaction: Obtiene la muestra CPU/RAM del ciclo de estado
        style: sync
    external_dependencies:
      - name: Node.js módulo os
        kind: other
        purpose: Leer métricas de CPU y memoria del sistema local
    entities:
      - name: SystemMetricSample
        identifier: sampleId
        attributes: [cpuPct, ramPct, collectedAt, available]
```

## Diagrama de componentes

```mermaid
flowchart LR
    TW[TerminalWindow] -->|"renderiza header y eventos"| AH[AgentTerminalHeader]
    TW -->|"barra de comandos y eventos"| QC[QuickCommandBar]
    TW -->|"aviso accesible de espera"| WN[WaitingNoticeBar]
    TW -->|"búsqueda y reenvío de eventos a xterm"| TS[TerminalSearchBar]
    TW -->|"menú Iniciar e historial"| LM[LauncherMenu]
    TW -->|"abre/cierra el menú al recibir menuRequested y atiende sus acciones"| WM[WindowMenu]
    TW -->|"abre/cierra el menú al recibir moreRequested y ejecuta comandos secundarios"| MM[MoreCommandsMenu]
    TW -->|"alertas y confirmaciones"| TF[TerminalFeedback]
    TW -->|"xterm, estados, rutas, búsqueda y reintento"| TX[TerminalXtermArea]
    TW -->|"confirmación detener/cerrar"| CD[ConfirmationDialog]
    TW -->|"solicita estado y acciones; eventos SSE agent/change"| AC[TerminalApiClient]
    TW -->|"lee y guarda último lanzador e historial"| PS[TerminalPreferencesStore]
    AH -->|"muestra estado CPU/RAM"| SS[SystemStatusChip]
    AH -->|"muestra chips o indicador de Gate"| GC[GateChipGroup]
    AH -->|"muestra y dispara revisión"| RA[ReviewArtifactButton]
    AC -->|"solo endpoints HTTP /api/agent*; SSE agent/change por SharedEventStream"| TH[TerminalHttpApi]
    TH -->|"info, buffer, archivos y acciones"| TSES[TerminalSession]
    TH -->|"valida lanzador"| LP[TerminalLauncherPolicy]
    TH -->|"contexto, Gates y artefacto"| CP[TerminalContextProvider]
    TH -->|"muestra CPU/RAM"| SM[SystemMetricsProvider]
    TSES -->|"revalida allowlist antes del PTY"| LP
```

<!-- Respaldo textual: TerminalWindow compone el header, la barra de comandos, el aviso, la búsqueda, los menús, las alertas, el área xterm, el diálogo y los adaptadores de API y preferencias. AgentTerminalHeader compone el chip CPU/RAM, los chips de Gate y el botón de revisar artefacto. TerminalApiClient llama a TerminalHttpApi, único compositor del estado extendido desde TerminalSession, TerminalLauncherPolicy, TerminalContextProvider y SystemMetricsProvider; TerminalSession revalida la allowlist con TerminalLauncherPolicy y publica solo eventos agent de sesión. -->

## Resumen de componentes

| Componente | Propósito | Depende de | Dependientes | Entidades que posee |
|---|---|---|---|---|
| `TerminalWindow` | Contenedor Angular de la ventana flotante y orquestador de estado UI | AgentTerminalHeader, QuickCommandBar, WaitingNoticeBar, TerminalSearchBar, LauncherMenu, WindowMenu, MoreCommandsMenu, TerminalFeedback, TerminalXtermArea, ConfirmationDialog, TerminalApiClient, TerminalPreferencesStore | — | `TerminalUiState` |
| `AgentTerminalHeader` | Header en dos filas y controles de ventana | SystemStatusChip, GateChipGroup, ReviewArtifactButton | TerminalWindow | — |
| `SystemStatusChip` | Chip CPU/RAM con estados de carga, error y parcial | — | AgentTerminalHeader | — |
| `GateChipGroup` | Chips de Gate y estados sin sesión/manual/error | — | AgentTerminalHeader | — |
| `ReviewArtifactButton` | Botón Revisar artefacto con estados deshabilitados y tooltip | — | AgentTerminalHeader | — |
| `QuickCommandBar` | Comandos rápidos y botón `[...]` | — | TerminalWindow | — |
| `WaitingNoticeBar` | Aviso accesible de espera, modo manual o error | — | TerminalWindow | — |
| `TerminalSearchBar` | Búsqueda en salida xterm con navegación y cierre | — | TerminalWindow | — |
| `LauncherMenu` | Menú Iniciar con lanzadores permitidos e historial | — | TerminalWindow | — |
| `WindowMenu` | Menú desplegable de ventana (`role="menu"`) con acciones | - | TerminalWindow | - |
| `MoreCommandsMenu` | Menú desplegable Más comandos (`role="menu"`) independiente; el botón `[...]` pertenece a `QuickCommandBar` | - | TerminalWindow | - |
| `TerminalFeedback` | Alertas inline accionables y confirmaciones aria-live | — | TerminalWindow | — |
| `TerminalXtermArea` | Área xterm, estados de salida y enlaces de rutas | — | TerminalWindow | — |
| `ConfirmationDialog` | Diálogo modal reutilizable con error y foco accesibles | — | TerminalWindow | — |
| `TerminalApiClient` | Adaptador Angular HTTP/SSE y normalización RFC 9457 | TerminalHttpApi | TerminalWindow | — |
| `TerminalPreferencesStore` | Adaptador Angular de último lanzador e historial en localStorage | — | TerminalWindow | `LauncherPreference`, `CommandHistoryEntry` |
| `TerminalHttpApi` | Manejador HTTP backend `/api/agent*` y composición de estado | TerminalSession, TerminalLauncherPolicy, TerminalContextProvider, SystemMetricsProvider | TerminalApiClient | — |
| `TerminalSession` | Sesión PTY única, buffer, SSE y detección de archivos | TerminalLauncherPolicy | TerminalHttpApi | `TerminalSessionInfo`, `TerminalOutputSnapshot` |
| `TerminalLauncherPolicy` | Política única de allowlist de lanzadores | — | TerminalHttpApi, TerminalSession | `AllowedLauncher` |
| `TerminalContextProvider` | Lector backend de contexto AI-DLC, Gates y artefactos | — | TerminalHttpApi | `AidlcContext`, `GatePending` |
| `SystemMetricsProvider` | Lector backend de CPU/RAM con módulo `os` | — | TerminalHttpApi | `SystemMetricSample` |

## Propiedad de entidades

| Entidad | Componente propietario | Identificador | Atributos | Referencias |
|---|---|---|---|---|
| `TerminalUiState` | `TerminalWindow` | `windowId` | `sessionState`, `sessionActive`, `minimized`, `maximized`, `selectedGateId`, `pipActive`, `pipAvailable`, `searchOpen`, `searchQuery`, `searchResultCount`, `searchCurrentIndex`, `searchErrorMessage`, `alert`, `toast`, `windowOpen`, `launcherMenuOpen`, `windowMenuOpen`, `moreCommandsMenuOpen`, `confirmationDialogOpen`, `historyLoading` | `GatePending` (TerminalContextProvider): cada estado de ventana selecciona como máximo un Gate pendiente; `TerminalSessionInfo` (TerminalSession): el estado de ventana refleja el estado de la sesión PTY |
| `TerminalSessionInfo` | `TerminalSession` | `sessionId` | `available`, `running`, `cwd`, `pid`, `cols`, `rows`, `startedAt`, `command`, `exitCode`, `error` | — |
| `TerminalOutputSnapshot` | `TerminalSession` | `snapshotId` | `content`, `files`, `updatedAt` | — |
| `AllowedLauncher` | `TerminalLauncherPolicy` | `command` | `label` | — |
| `AidlcContext` | `TerminalContextProvider` | `intent` | `phase`, `stage`, `status`, `contextState` | — |
| `GatePending` | `TerminalContextProvider` | `id` | `stage`, `artifactPath`, `artifactExists` | `AidlcContext` (TerminalContextProvider): cada GatePending pertenece al contexto del intent activo |
| `SystemMetricSample` | `SystemMetricsProvider` | `sampleId` | `cpuPct`, `ramPct`, `collectedAt`, `available` | — |
| `LauncherPreference` | `TerminalPreferencesStore` | `projectKey` | `lastLauncher`, `updatedAt` | — |
| `CommandHistoryEntry` | `TerminalPreferencesStore` | `sequence` | `command`, `createdAt` | — |

## Dependencias externas

| Componente | Dependencia | Tipo | Propósito |
|---|---|---|---|
| `TerminalWindow` | `SelectedDocumentService` / Router del visor hacia `/api/file` | other | Abrir en el visor existente el artefacto de Gate o la ruta de proyecto recibida en `reviewRequested`/`pathOpen` |
| `TerminalXtermArea` | `@xterm/xterm` y addons | other | Renderizar terminal, ajustar dimensiones y soportar búsqueda/enlaces |
| `TerminalApiClient` | `SharedEventStream` (`ViewerDataService`) | other | Reutilizar conexión SSE compartida para eventos `agent` y `change` |
| `TerminalPreferencesStore` | `localStorage` | other | Persistir último lanzador e historial por proyecto/space |
| `TerminalSession` | `node-pty` / PTY del sistema | other | Abrir y comunicar la sesión de shell |
| `TerminalSession` | `store` SSE (`server/services/store.ts`) | other | Publicar eventos `agent` de salida y estado |
| `TerminalContextProvider` | Árbol AI-DLC (`aidlc-state.md` y artefactos) | other | Leer contexto del intent, Gates pendientes y rutas de artefactos |
| `SystemMetricsProvider` | `os` de Node.js | other | Leer métricas de CPU y memoria del sistema local |

## Rationale

| Componente | Por qué es un bloque separado |
|---|---|
| `TerminalWindow` | Coordina la ventana y su estado visual; separa la orquestación de los detalles presentacionales y de los adaptadores, y reemplaza el crecimiento de `AgentTerminalComponent` |
| `AgentTerminalHeader` | Agrupa la cabecera de dos filas y compone sus subcomponentes; tiene un ciclo de vida visual propio y no conoce detalles de PTY ni persistencia |
| `SystemStatusChip` | Encapsula la presentación y accesibilidad del estado CPU/RAM, con estados y responsive propios |
| `GateChipGroup` | Aísla la selección única de Gates, los estados de lectura de `aidlc-state.md` y la regla `sessionActive` |
| `ReviewArtifactButton` | Encapsula la emisión de `open` del artefacto seleccionado y los tooltips exactos por causa de deshabilitado; la apertura queda en `TerminalWindow` y el confinamiento en `TerminalContextProvider` |
| `QuickCommandBar` | Separa la semántica de envío inmediato frente a inserción para editar y el acceso a Más comandos |
| `WaitingNoticeBar` | Es la única región aria-live del aviso de espera y concentra sus estados textuales y su permanencia en DOM al minimizar |
| `TerminalSearchBar` | Aísla la búsqueda en xterm, su navegación, error y accesibilidad como bloque de entrada independiente |
| `LauncherMenu` | Concentra la elección de lanzador permitido, el historial accionable y su degradación sin mezclarse con el menú de ventana |
| `WindowMenu` | Encapsula el menú desplegable de acciones de la ventana y su disponibilidad por sesión; el botón `[⋮]` pertenece a `AgentTerminalHeader` y es distinto de Más comandos por requisito FR7.2/FR7.3 |
| `MoreCommandsMenu` | Mantiene separado el menú desplegable de comandos secundarios y atajos con su propio ciclo de apertura y envío; el botón `[...]` pertenece a `QuickCommandBar` |
| `TerminalFeedback` | Unifica errores inline y confirmaciones breves bajo un mismo patrón accesible sin mezclarlos con la barra de comandos |
| `TerminalXtermArea` | Aísla xterm, sus estados de sesión, la detección de enlaces de rutas y el ajuste de terminal, que tienen dependencias de terceros propias; no abre ni confina archivos |
| `ConfirmationDialog` | Componente compartido existente; se reutiliza y amplía con `cancelLabel`/`errorMessage` sin duplicar diálogos modales |
| `TerminalApiClient` | Adaptador ACL del frontend que aísla HTTP/SSE y la traducción de errores RFC 9457 del estado de UI |
| `TerminalPreferencesStore` | Aísla la persistencia local, su namespacing y su degradación; mantiene lógica pura testeable sin navegador |
| `TerminalHttpApi` | Frontera HTTP/seguridad del backend; compone el estado y aplica authorización y RFC 9457 en un solo punto |
| `TerminalSession` | Posee el recurso PTY único, el buffer y los eventos; su ciclo de vida es distinto del de la UI y sobrevive a su desmontaje |
| `TerminalLauncherPolicy` | Fuente única de la allowlist, reutilizada por ruta y servicio; separa la política de seguridad de la ejecución del PTY |
| `TerminalContextProvider` | Aísla la lectura del árbol AI-DLC, la detección de Gates y el confinamiento de rutas de artefactos de Gate (única capa para esa validación) |
| `SystemMetricsProvider` | Aísla la lectura de CPU/RAM con `os` y su degradación, sin acoplarla al ciclo de vida del PTY ni a la publicación SSE |

## Alternativas de descomposición consideradas

El equipo confirmó en la entrevista de diseño la opción A para las seis decisiones (componentes standalone hijos, política de allowlist en dos capas, contrato de estado único extendido, propiedad de estado en cuatro bloques, contenedor con outputs y adaptador de `localStorage`). Las alternativas B/C/D de cada pregunta quedaron rechazadas y se detallan en `decisions.md` (ADR-001 a ADR-006).

## Entregables de pruebas (no-runtime)

`TerminalE2ETestBase` no forma parte del catálogo YAML de componentes de runtime ni del grafo de dependencias de software; se mantiene aquí como entregable de pruebas para conservar la trazabilidad con FR8 y US8.1 sin que Units Generation lo trate como componente desplegable.

| Entregable | Responsabilidad | Dependencia externa | Trazabilidad |
|---|---|---|---|
| `TerminalE2ETestBase` | Añadir `@playwright/test` como devDependency y una suite E2E local que abre `/app/terminal`, inicia con un lanzador permitido, comprueba la sesión visible en la terminal, el aviso de espera/Gate y la respuesta o revisión de artefacto; ejecutable en local sin servicios externos ni navegador no disponible, sin modificar el workflow de CI actual y con fallos que indiquen claramente la causa. No forma parte del bundle de la aplicación. | `@playwright/test` | FR8.1–FR8.3, US8.1, AC8.1.1–AC8.1.4 |
