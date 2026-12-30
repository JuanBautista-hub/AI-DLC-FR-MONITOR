# Contratos — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-dependency.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/decisions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md`

El sistema es una aplicación local Angular 20 + Node/Express en un solo repositorio y sin API pública externa nueva. Este documento fija los contratos internos entre U1, U2, U3 y U4, con proveedor, consumidor, mecanismo, dueño y especificación inline.

## Tabla de contratos

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 (`TerminalHttpApi`) | U2/U3 (`TerminalApiClient`) | HTTP REST/JSON síncrono (`/api/agent*`) | U1 |
| C2 | U1 (`TerminalSession`/store SSE y `edit-observer`) + watcher existente para `change` | U2/U3 (`TerminalApiClient` vía `SharedEventStream`) | SSE asíncrono (`/api/events`) como señal de refresco | U1 (eventos de terminal y `edited`; `change` del watcher existente) |
| C3 | U1 (`TerminalWindow` base, `TerminalApiClient`, `TerminalPreferencesStore`) | U2/U3 | Angular `input()`/`output()` + shared-schema | U1 |
| C4 | U2 (`AgentTerminalHeader`, `GateChipGroup`, `ReviewArtifactButton`, `QuickCommandBar`, `WaitingNoticeBar`) | U3 y `TerminalWindow` final | Angular `input()`/`output()` + shared-schema | U2 |
| C5 | U3 (`TerminalSearchBar`, `WindowMenu`, `MoreCommandsMenu`, `ConfirmationDialog`, extensiones de `TerminalXtermArea`/`AgentTerminalHeader`/`QuickCommandBar`/`TerminalWindow`) | U1/U2 (`TerminalWindow` final) | Angular `input()`/`output()` + shared-schema | U3 |
| C6 | U1/U2 (UI runtime: `/app/terminal`, header, aviso, respuestas y revisión) | U4 (`TerminalE2ETestBase`) | DOM/ARIA + Playwright local | U1/U2 (U4 consume) |

> Contrato existente no redefinido: la apertura de artefactos y rutas en el visor existente (`SelectedDocumentService`/Router hacia `/api/file`) conserva su contrato actual y su dueño es el visor; U1/U3 solo lo consumen. Este documento no introduce cambios en `/api/file`.

## C1 — API HTTP interna `/api/agent*` (OpenAPI)

```yaml
openapi: 3.0.3
info:
  title: API interna de terminal del visor
  version: 1.0.0
  description: >
    Contrato entre U1 (TerminalHttpApi) y U2/U3 (TerminalApiClient). Los errores usan
    RFC 9457 application/problem+json. Las lecturas exigen sameOrigin; las escrituras
    exigen trustedLocal o sameOrigin + x-viewer-token.
servers:
  - url: http://127.0.0.1:5600
paths:
  /api/agent:
    get:
      summary: Estado extendido de la terminal
      responses:
        '200':
          description: Sesión, buffer, archivos, métricas y contexto AI-DLC/Gates en un solo ciclo.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AgentState'
        '403':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /api/agent/files:
    get:
      summary: Archivos mencionados en la salida de la sesión
      responses:
        '200':
          description: Lista de archivos abribles detectados.
          content:
            application/json:
              schema:
                type: object
                required: [files]
                properties:
                  files:
                    type: array
                    items:
                      $ref: '#/components/schemas/TerminalFile'
        '403':
          $ref: '#/components/responses/Problem'
  /api/agent/start:
    post:
      summary: Inicia una nueva sesión PTY con un lanzador permitido; si hay una sesión activa, detiene la previa y abre una nueva
      requestBody:
        required: false
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StartSessionRequest'
      responses:
        '200':
          description: Sesión nueva iniciada; la sesión previa se detuvo si existía (comportamiento actual de server/services/agent.ts).
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/StartSessionResponse'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
        '501':
          description: PTY no disponible en este entorno; la UI degrada con available=false.
          content:
            application/problem+json:
              schema:
                $ref: '#/components/schemas/Problem'
  /api/agent/input:
    post:
      summary: Envía entrada de teclado a la sesión PTY
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [data]
              properties:
                data:
                  type: string
      responses:
        '200':
          description: Entrada enviada.
          content:
            application/json:
              schema:
                type: object
                required: [ok]
                properties:
                  ok:
                    type: boolean
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '409':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /api/agent/resize:
    post:
      summary: Ajusta dimensiones de la sesión PTY
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [cols, rows]
              properties:
                cols:
                  type: integer
                  minimum: 2
                  maximum: 500
                rows:
                  type: integer
                  minimum: 1
                  maximum: 300
      responses:
        '200':
          description: Dimensiones aplicadas.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ResizeResponse'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /api/agent/stop:
    post:
      summary: Detiene la sesión PTY
      responses:
        '200':
          description: Sesión detenida.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/StopSessionResponse'
        '403':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
components:
  responses:
    Problem:
      description: Error RFC 9457.
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/Problem'
  schemas:
    AgentState:
      type: object
      required: [info, buffer, files, metrics, context, gates, gateState]
      properties:
        info:
          $ref: '#/components/schemas/TerminalSessionInfo'
        buffer:
          type: string
        files:
          type: array
          items:
            $ref: '#/components/schemas/TerminalFile'
        metrics:
          oneOf:
            - $ref: '#/components/schemas/SystemMetricSample'
            - type: 'null'
        context:
          $ref: '#/components/schemas/AidlcContext'
          description: >
            Objeto siempre presente; contextState distingue ok, no-intent (Sin intent activo) y
            unreadable (Contexto no disponible) sin usar null.
        gates:
          type: array
          items:
            $ref: '#/components/schemas/GatePending'
        gateState:
          type: string
          enum: [ok, manual, unreadable]
          description: >
            Derivado de aidlc-state.md: ok cuando es legible y se detecta un Gate o ausencia
            explícita de Gates; manual cuando es legible pero no hay un Gate claro (Gate no
            detectado); unreadable cuando falla la lectura (Gate: error).
    StartSessionRequest:
      type: object
      additionalProperties: false
      properties:
        command:
          type: string
          enum: ['', opencode, claude, kiro-cli]
          description: Allowlist exacta; cualquier otro valor devuelve 400 RFC 9457 sin tocar la sesión.
        cwd:
          type: string
        cols:
          type: integer
          minimum: 2
          maximum: 500
        rows:
          type: integer
          minimum: 1
          maximum: 300
    StartSessionResponse:
      type: object
      required: [ok, info]
      properties:
        ok:
          type: boolean
        info:
          $ref: '#/components/schemas/TerminalSessionInfo'
    ResizeResponse:
      type: object
      required: [info]
      properties:
        info:
          $ref: '#/components/schemas/TerminalSessionInfo'
    StopSessionResponse:
      type: object
      required: [ok, info]
      properties:
        ok:
          type: boolean
        info:
          $ref: '#/components/schemas/TerminalSessionInfo'
    TerminalSessionInfo:
      type: object
      required: [available, running, cwd, cols, rows, command]
      properties:
        available:
          type: boolean
        running:
          type: boolean
        cwd:
          type: string
        pid:
          type: integer
          nullable: true
        cols:
          type: integer
        rows:
          type: integer
        startedAt:
          type: string
          format: date-time
          nullable: true
        command:
          type: string
        exitCode:
          type: integer
          nullable: true
        error:
          type: string
          nullable: true
        ptyError:
          type: string
          nullable: true
    TerminalFile:
      type: object
      required: [path, name]
      properties:
        path:
          type: string
          description: Ruta relativa confinada al proyecto.
        name:
          type: string
    SystemMetricSample:
      type: object
      required: [cpuPct, ramPct, collectedAt, available]
      properties:
        cpuPct:
          type: number
          nullable: true
          minimum: 0
          maximum: 100
        ramPct:
          type: number
          nullable: true
          minimum: 0
          maximum: 100
        collectedAt:
          type: string
          format: date-time
        available:
          type: boolean
    AidlcContext:
      type: object
      required: [intent, phase, stage, status, contextState]
      properties:
        intent:
          type: string
          nullable: true
          description: null solo cuando contextState es no-intent; en unreadable usar cadena vacía.
        phase:
          type: string
          nullable: true
        stage:
          type: string
          nullable: true
        status:
          type: string
          nullable: true
        contextState:
          type: string
          enum: [ok, no-intent, unreadable]
          description: >
            ok = contexto legible; no-intent = Sin intent activo; unreadable = Contexto no
            disponible por fallo de lectura.
    GatePending:
      type: object
      required: [id, stage, artifactPath, artifactExists]
      properties:
        id:
          type: string
        stage:
          type: string
        artifactPath:
          type: string
          nullable: true
        artifactExists:
          type: boolean
    Problem:
      type: object
      required: [type, title, status, detail, instance]
      properties:
        type:
          type: string
        title:
          type: string
        status:
          type: integer
        detail:
          type: string
          description: Mensaje claro en español; siempre presente en respuestas de TerminalHttpApi.
        instance:
          type: string
          description: url.pathname de la petición; TerminalHttpApi lo envía siempre vía sendProblem sin cambiar problemBody() para otros endpoints.
```

## C2 — Eventos SSE `agent`/`change` (AsyncAPI)

```yaml
asyncapi: 2.6.0
info:
  title: Flujo SSE compartido del visor para terminal
  version: 1.0.0
  description: >
    Canal SSE /api/events existente. Los eventos son señales sin replay ni payload extendido:
    TerminalApiClient re-consulta GET /api/agent ante agent (data/state/files/edited) o change,
    deduplicando y agrupando re-consultas. edit-observer publica agent:edited en el mismo canal.
servers:
  local:
    url: 127.0.0.1:5600
    protocol: sse
channels:
  /api/events:
    subscribe:
      summary: Suscripción SSE compartida; el espacio se selecciona con ?space=<space>.
      message:
        oneOf:
          - $ref: '#/components/messages/AgentEvent'
          - $ref: '#/components/messages/ChangeEvent'
components:
  messages:
    AgentEvent:
      name: agent
      title: Evento de sesión PTY o de edición observada
      payload:
        oneOf:
          - $ref: '#/components/schemas/AgentDataEvent'
          - $ref: '#/components/schemas/AgentStateEvent'
          - $ref: '#/components/schemas/AgentFilesEvent'
          - $ref: '#/components/schemas/AgentEditedEvent'
    ChangeEvent:
      name: change
      title: Cambio en el árbol del proyecto
      payload:
        type: object
        required: [type]
        properties:
          type:
            type: string
            enum: [change]
          path:
            type: string
          space:
            type: string
  schemas:
    AgentDataEvent:
      type: object
      required: [type, event, data]
      properties:
        type: { type: string, enum: [agent] }
        event: { type: string, enum: [data] }
        data: { type: string, description: Salida incremental del PTY. }
    AgentStateEvent:
      type: object
      required: [type, event, info]
      properties:
        type: { type: string, enum: [agent] }
        event: { type: string, enum: [state] }
        info:
          $ref: '#/components/schemas/TerminalSessionInfo'
    AgentFilesEvent:
      type: object
      required: [type, event, files]
      properties:
        type: { type: string, enum: [agent] }
        event: { type: string, enum: [files] }
        files:
          type: array
          items:
            $ref: '#/components/schemas/TerminalFile'
    AgentEditedEvent:
      type: object
      required: [type, event, project, context, files]
      properties:
        type: { type: string, enum: [agent] }
        event: { type: string, enum: [edited] }
        project: { type: string }
        context:
          type: string
          description: 'Serialización [space, intent activo] de editContext().'
        files:
          type: array
          items:
            type: object
            additionalProperties: true
            description: Entradas de edición devueltas por session-edits.
    TerminalSessionInfo:
      type: object
      properties:
        available: { type: boolean }
        running: { type: boolean }
        cwd: { type: string }
        pid: { type: integer, nullable: true }
        cols: { type: integer }
        rows: { type: integer }
        startedAt: { type: string, format: date-time, nullable: true }
        command: { type: string }
        exitCode: { type: integer, nullable: true }
        error: { type: string, nullable: true }
    TerminalFile:
      type: object
      required: [path, name]
      properties:
        path: { type: string }
        name: { type: string }
```

## C3 — Contrato compartido de estado base y preferencias (shared-schema)

```yaml
shared-schema: terminal-ui-base
version: 1.0.0
owner: U1
consumers: [U2, U3]
notes: >
  TerminalWindow es el dueño único de TerminalUiState; los hijos son presentacionales y emiten
  outputs. TerminalPreferencesStore es el único acceso a localStorage. Los campos aditivos
  futuros son opcionales y los consumidores deben ignorar claves desconocidas.
state:
  TerminalUiState:
    windowId: string
    sessionState: { enum: [idle, loading, active, error] }
    sessionActive: boolean
    minimized: boolean
    maximized: boolean
    selectedGateId: { type: string, nullable: true }
    alert: { type: object, nullable: true }
    toast: { type: string, nullable: true }
    windowOpen: boolean
    launcherMenuOpen: boolean
    historyLoading: boolean
  extension-owner-note: >
    Los campos pipActive, pipAvailable, searchOpen, searchQuery, searchResultCount,
    searchCurrentIndex, searchErrorMessage, windowMenuOpen, moreCommandsMenuOpen y
    confirmationDialogOpen son propiedad exclusiva de U3 y se definen en C5 (TerminalWindow.extension-state).
preferences:
  storageKeyPattern: "aidlc-viewer:terminal:<space>:<projectKey>"
  maxHistory: 20
  ordering: newest-first
  degradedWhenUnavailable: true
  entities:
    LauncherPreference:
      identifier: projectKey
      fields: [lastLauncher, updatedAt]
    CommandHistoryEntry:
      identifier: sequence
      fields: [command, createdAt]
  forbiddenPersistedData: [terminal-output, files, secrets]
base-events:
  LauncherMenu:
    outputs: [start, historySelect, close]
  TerminalFeedback:
    outputs: [retry]
  TerminalWindow:
    base-inputs: [lastLauncher, history, projectRoot]
    base-outputs: [startRequested, retry, closeRequested]
```

## C4 — Contrato de extensión de header, contexto, feedback y comandos rápidos (shared-schema)

```yaml
shared-schema: terminal-header-feedback-extension
version: 1.0.0
owner: U2
provider: U2
consumer: [U3, TerminalWindow final]
component-contracts:
  AgentTerminalHeader:
    inputs: [loading, metrics, context, gates, sessionActive, gateState, manualMode]
    outputs: [startRequested, gateSelected, reviewRequested]
    elevation:
      source: ReviewArtifactButton.open
      target: reviewRequested
      note: open es el output interno de ReviewArtifactButton hacia AgentTerminalHeader.
  SystemStatusChip:
    inputs: [loading, metrics]
    outputs: []
  GateChipGroup:
    inputs: [gates, sessionActive, contextState, gateState, manualMode, selectedGateId]
    outputs: [select]
  ReviewArtifactButton:
    inputs: [gate, sessionActive, contextState, gateState]
    outputs: [open]
  WaitingNoticeBar:
    inputs: [visible, text, error, mode, gateCount, gateState, manualMode]
    outputs: []
  QuickCommandBar:
    inputs: [sessionActive, gatePending, gateState, manualMode, stateError]
    outputs: [respond, insertToXterm]
    responses:
      immediate: [Approve, Looks correct, Continue]
      edit-in-xterm: ['Request Changes: ']
  TerminalFeedback-integration:
    owner: U1
    note: >
      U1 posee TerminalFeedback (C3) y su contrato base. U2 no define ni posee este componente;
      solo consume su alerta/toast y su evento retry para las ramas de error de estado/métricas.
    retry-branches-consumed: [state-load, metrics-load]
  retry-boundaries:
    u1-base: [allowlist, connection, session-start]
    u2-extension: [state-load, metrics-load]
    note: U1 conserva la rama base; U2 añade la carga de estado/métricas consumiendo TerminalFeedback de U1 sin duplicar el contrato base.
  gateState-derivation:
    ok: "aidlc-state.md legible y Gate detectado o ausencia explícita de Gates."
    manual: "aidlc-state.md legible sin Gate claro (Gate no detectado); manualMode = (gateState === 'manual')."
    unreadable: "fallo de lectura de aidlc-state.md (Gate: error)."
```

## C5 — Contrato de extensión de búsqueda, ventana, menús, PiP y herramientas de xterm (shared-schema)

```yaml
shared-schema: terminal-window-tools-extension
version: 1.0.0
owner: U3
provider: U3
consumer: [U1/U2, TerminalWindow final]
component-contracts:
  TerminalSearchBar:
    inputs:
      resultCount: integer
      currentIndex: { type: integer, nullable: true }
      errorMessage: { type: string, nullable: true }
    outputs: [search, next, previous, close]
  TerminalXtermArea:
    inputs: [projectRoot, search, next, previous, close, export, copy, clear, dispatch]
    outputs:
      searchStateChange:
        type: object
        required: [resultCount, currentIndex]
        properties:
          resultCount: integer
          currentIndex: { type: integer, nullable: true }
          errorMessage: { type: string, nullable: true }
      actionResult:
        type: object
        required: [kind, status]
        properties:
          kind: { enum: [export, copy, clear] }
          status: { enum: [success, error, no-selection] }
          message: { type: string, nullable: true }
      pathOpen: string
      commandSubmitted: string
      retry: void
  WindowMenu:
    inputs: [sessionActive, disabledReason]
    outputs: [search, export, copy, clear, stop]
  MoreCommandsMenu:
    inputs: [open, commands]
    outputs: [run, close]
  QuickCommandBar:
    extension-inputs: [moreMenuOpen]
    extension-outputs: [moreRequested]
    ownership: QuickCommandBar es el único dueño del botón [...] y de moreRequested.
  AgentTerminalHeader:
    extension-inputs: [pipAvailable, pipActive, maximized, minimized]
    extension-outputs: [minimizeRequested, toggleMaximizeRequested, togglePipRequested, closeRequested, menuRequested]
  ConfirmationDialog:
    inputs: [title, message, confirmLabel, cancelLabel, errorMessage]
    outputs: [confirmed, cancelled]
  TerminalWindow:
    extension-state: [searchOpen, searchQuery, searchResultCount, searchCurrentIndex, searchErrorMessage, windowMenuOpen, moreCommandsMenuOpen, confirmationDialogOpen, pipActive, pipAvailable]
    stop-flow: stop -> ConfirmationDialog('Detener sesión'); confirmed -> POST /api/agent/stop y ventana abierta en vacío; cancelled -> cierra sin detener.
    close-flow: closeRequested con sessionActive=true abre ConfirmationDialog; con sessionActive=false oculta y enfoca agent-terminal-toggle.
    single-open-menu-rule: solo un menú abierto a la vez (launcherMenuOpen, windowMenuOpen, moreCommandsMenuOpen).
```

## C6 — Contrato de selectores y flujo E2E (shared-schema)

```yaml
shared-schema: terminal-e2e-flow
version: 1.0.0
owner: U1/U2
provider: U1/U2
consumer: U4
execution: local-only
ci: unchanged
selectors:
  testids:
    agent-terminal-toggle:
      element: botón robot de /app/terminal
      attributes: ['data-testid="agent-terminal-toggle"', "aria-label='Terminal del agente'", "aria-controls='agent-terminal-panel'"]
    agent-terminal-panel:
      element: contenedor de la ventana flotante
      attributes: ['data-testid="agent-terminal-panel"', 'id="agent-terminal-panel"']
  accessible:
    start-button:
      role: button
      name: Iniciar sesión de terminal
    launcher-option:
      role: button
      name: "Iniciar con {launcher}"
      launchers: ['opencode', 'claude', 'kiro-cli', 'Otro (solo terminal)']
    xterm-area:
      role: main
      name: Salida de la terminal
      selector: 'main[aria-label="Salida de la terminal"]'
    gate-chip:
      role: button
      name: "Gate: {stage}"
      attributes: ['aria-pressed="true"']
    waiting-notice:
      role: status
      attributes: ['aria-live="polite"']
      text-pattern: "El agente espera tu respuesta: (Approve / Request Changes|{N} Gates pendientes)"
    quick-command-approve:
      role: button
      text: Approve
      name: "Responder: Approve"
    quick-command-looks-correct:
      role: button
      text: Looks correct
      name: "Responder: Looks correct"
    quick-command-continue:
      role: button
      text: Continue
      name: "Responder: Continue"
    quick-command-request-changes:
      role: button
      text: Request Changes
      name: Insertar prefijo Request Changes en la terminal
    window-menu-button:
      role: button
      name: Menú de ventana
    more-commands-button:
      role: button
      name: Más comandos
    review-artifact-button:
      role: button
      name: Revisar artefacto
    search-input:
      role: textbox
      name: Buscar en la salida de la terminal
      placeholder: "Buscar en la salida..."
    search-close-button:
      role: button
      name: Cerrar búsqueda
    stop-confirmation-dialog:
      role: dialog
      name: Detener sesión
critical-flow:
  - step: open /app/terminal
    selector: 'data-testid="agent-terminal-toggle"'
  - step: click [> Iniciar]
    selector: 'role=button[name="Iniciar sesión de terminal"]'
  - step: select an allowed launcher
    selector: 'role=button[name="Iniciar con {launcher}"] (p. ej. "Iniciar con opencode")'
  - step: observe session visible in xterm
    selector: 'main[aria-label="Salida de la terminal"]'
  - step: observe waiting notice/Gate
    selectors:
      - 'role=status[aria-live="polite"] con texto "El agente espera tu respuesta..."'
      - 'role=button[name="Gate: {stage}"][aria-pressed="true"]'
  - step: respond with a quick command or open [Revisar artefacto]
    selectors:
      - 'role=button[name="Responder: Approve"]'
      - 'role=button[name="Responder: Looks correct"]'
      - 'role=button[name="Responder: Continue"]'
      - 'role=button[name="Insertar prefijo Request Changes en la terminal"]'
      - 'role=button[name="Revisar artefacto"]'
failure:
  missing-browser-or-server: clear local error explaining the missing prerequisite
  ci: playwright not executed; existing CI gates remain intact
```

## Reglas de propiedad y cambios

- **Propiedad:** U1 es dueña de C1 (HTTP), C2 (SSE de terminal y `edited`), C3 (estado base/preferencias y `TerminalFeedback` base), y de la parte de C6 relativa a la UI base. U2 es dueña de C4 (header/contexto/QuickCommandBar/WaitingNoticeBar; consume `TerminalFeedback` de U1 sin poseerlo) y de los selectores/contrato de UI de su superficie en C6. U3 es dueña de C5 (búsqueda/ventana/menús/PiP/xterm y campos de extensión de `TerminalUiState`) y de las extensiones de estado/eventos que introduce. U4 es dueña de `TerminalE2ETestBase` y consume C6 sin modificar el runtime ni CI.
- **Breaking changes:** no hay versionado de URL; cualquier cambio incompatible se coordina en el mismo PR actualizando proveedor, consumidor(es) y este `contract-summary.md`. Los cambios aditivos usan campos opcionales y los consumidores ignoran campos desconocidos.
- **SSE y refresco:** `/api/events` es un canal compartido sin replay; `agent` (`data`, `state`, `files`, `edited`) y `change` solo disparan re-consulta deduplicada de `GET /api/agent`. El evento `agent` no transporta el estado extendido de CPU/RAM o contexto/Gates. `edit-observer` publica `agent:edited` con `project`, `context` y `files` por el mismo canal.
- **Errores y reintentos:** los errores HTTP usan RFC 9457 `application/problem+json` con códigos 400/403/404/409/500 (501 existente para PTY no disponible); `TerminalHttpApi` envía siempre `detail` e `instance: url.pathname` mediante `sendProblem`, sin modificar `problemBody()` para otros endpoints. La UI normaliza a mensajes claros en español sin exponer cuerpos crudos. `retry` de allowlist (`Elegir lanzador`) abre `LauncherMenu` y enfoca el primer lanzador permitido; conexión/PTY (`Reintentar`) reintenta el inicio con el último lanzador; estado/métricas (`Reintentar`) repite `GET /api/agent`.
- **Timeouts y reintentos por frontera:** no hay timeout automático de cliente para la sesión PTY de larga duración ni se abortan automáticamente las peticiones `/api/agent*`; la UI muestra estado de carga y a los 5 s el aviso `La conexión está tardando más de lo esperado.` con `Reintentar` manual. No hay reintentos automáticos en bucle: todo reintento es manual vía `retry` según el tipo de error. Si falla la re-consulta deduplicada de `GET /api/agent` tras un evento SSE, se muestra alerta inline de carga/estado con `Reintentar` y no se reintenta sola; una nueva acción manual o un evento SSE posterior disparan una nueva re-consulta deduplicada. E2E falla con causa clara si faltan navegador o servidor.
- **E2E:** Playwright se ejecuta solo en local con Chrome/Edge y el servidor local; no se añade al workflow de CI. Los selectores y nombres accesibles de C6 son el contrato estable para U4 (`data-testid="agent-terminal-panel"`, `aria-label="Buscar en la salida de la terminal"`, etc.).

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| — | Ninguno: C1–C6 quedan fijados en este documento; el contrato existente `/api/file` no se modifica y permanece propiedad del visor. | — |
