# Entidades — Functional Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U1 `u1-terminal-skeleton`, kind `service`, complejidad L)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1, US1.2, US2.1, US6.1, US6.2; parte backend de US3.1 y US3.2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR3, FR6, NFR1–NFR4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C2, C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md` (copy exacto y estados)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-design-questions.md` (Q1–Q5 = A)

## Modelo de entidades (fuente de verdad)

```yaml
entities:
  - name: AllowedLauncher
    description: Lanzador permitido que puede iniciar la sesión PTY a través de POST /api/agent/start.
    identifier: command
    attributes:
      - name: command
        type: string
        required: true
        unique: true
        allowed_values: ['', 'opencode', 'claude', 'kiro-cli']
        constraints: coincidencia exacta, sensible a mayúsculas, sin recorte de espacios (Q1 = A)
      - name: label
        type: string
        required: true
        constraints: etiqueta visible en español; 'Otro (solo terminal)' para command ''
        allowed_values: ['opencode', 'claude', 'kiro-cli', 'Otro (solo terminal)']
    entity_constraints:
      - El conjunto de lanzadores permitidos es único y lo posee TerminalLauncherPolicy.
      - Cualquier valor fuera de allowed_values se rechaza con 400 RFC 9457.

  - name: TerminalSessionInfo
    description: Estado de la sesión PTY única que devuelve POST /api/agent/start, /input, /resize, /stop y GET /api/agent.
    identifier: pid
    attributes:
      - name: available
        type: boolean
        required: true
        constraints: refleja la disponibilidad de node-pty (PtyPort.available)
      - name: running
        type: boolean
        required: true
        constraints: true mientras hay proceso PTY vivo
      - name: cwd
        type: string
        required: true
        default: projectRoot
      - name: pid
        type: integer
        nullable: true
        constraints: identificador de la sesión única (proceso del PTY); null cuando no hay sesión iniciada
      - name: cols
        type: integer
        required: true
        default: 100
        min: 2
        max: 500
      - name: rows
        type: integer
        required: true
        default: 30
        min: 1
        max: 300
      - name: startedAt
        type: datetime
        nullable: true
        constraints: ISO 8601 UTC; null cuando no hay sesión iniciada
      - name: command
        type: string
        required: true
        default: ''
        constraints: valor de la allowlist aceptado ('' = solo shell)
      - name: exitCode
        type: integer
        nullable: true
      - name: error
        type: string
        nullable: true
      - name: ptyError
        type: string
        nullable: true
        constraints: causa de disponibilidad falsa de node-pty
    entity_constraints:
      - Existe una sola sesión PTY por proceso; iniciar con una sesión activa detiene la anterior y abre una nueva.
      - available=false y ptyError informan la degradación sin romper el servidor.

  - name: TerminalOutputSnapshot
    description: Instantánea del buffer de salida y los archivos mencionados que posee la sesión; no tiene identidad propia.
    attributes:
      - name: content
        type: string
        required: true
        constraints: últimos 400 KB como máximo del buffer acumulado
      - name: files
        type: array<TerminalFile>
        required: true
        default: []
        constraints: hasta 10 archivos abribles detectados, más reciente primero
      - name: updatedAt
        type: datetime
        nullable: true
    entity_constraints:
      - El buffer se trunca por la cola (últimos 400 KB); nunca persiste en disco ni en localStorage.

  - name: TerminalFile
    description: Archivo del proyecto mencionado en la salida del PTY y abrible en el visor.
    identifier: path
    attributes:
      - name: path
        type: string
        required: true
        unique: true
        constraints: ruta relativa confinada a la raíz del proyecto; sin ocultos ni escapes
      - name: name
        type: string
        required: true
        constraints: nombre de archivo visible (último segmento de path)

  - name: AgentState
    description: Respuesta de GET /api/agent; vista agregada sin identidad propia del estado extendido en un solo ciclo.
    attributes:
      - name: info
        type: TerminalSessionInfo
        required: true
      - name: buffer
        type: string
        required: true
        constraints: contenido de TerminalOutputSnapshot.content
      - name: files
        type: array<TerminalFile>
        required: true
      - name: metrics
        type: SystemMetricSample
        nullable: true
        required: true
      - name: context
        type: AidlcContext
        required: true
      - name: gates
        type: array<GatePending>
        required: true
        default: []
      - name: gateState
        type: string
        required: true
        allowed_values: ['ok', 'manual', 'unreadable']
    entity_constraints:
      - Se compone en el mismo ciclo de estado que info/buffer; no hay endpoint ni polling separado para métricas o contexto.
      - Los eventos SSE `agent` solo llevan data/state/files del PTY; nunca el estado extendido (C2).

  - name: SystemMetricSample
    description: Muestra inmutable de CPU y RAM leída con el módulo os en el ciclo de estado.
    identifier: collectedAt
    attributes:
      - name: cpuPct
        type: number
        nullable: true
        min: 0
        max: 100
        constraints: null en el primer ciclo (línea base) o si no se puede calcular; entero redondeado
      - name: ramPct
        type: number
        nullable: true
        min: 0
        max: 100
        constraints: entero redondeado; null solo si la lectura falla
      - name: collectedAt
        type: datetime
        required: true
        constraints: ISO 8601 UTC del instante de muestreo; identifica la muestra del ciclo
      - name: available
        type: boolean
        required: true
        constraints: true si hay al menos una métrica; false en fallo total de lectura
    entity_constraints:
      - Una métrica null indica 'n/d' (parcial) y se distingue de 0.
      - El fallo de lectura devuelve available=false sin lanzar error ni bloquear GET /api/agent.

  - name: AidlcContext
    description: Contexto AI-DLC del intent activo leído de aidlc-state.md.
    identifier: intent
    attributes:
      - name: intent
        type: string
        nullable: true
        constraints: null solo cuando contextState es no-intent; cadena vacía cuando es unreadable
      - name: phase
        type: string
        nullable: true
      - name: stage
        type: string
        nullable: true
      - name: status
        type: string
        nullable: true
      - name: contextState
        type: string
        required: true
        allowed_values: ['ok', 'no-intent', 'unreadable']
    entity_constraints:
      - ok = contexto legible con intent activo; no-intent = 'Sin intent activo'; unreadable = 'Contexto no disponible' por fallo de lectura.

  - name: GatePending
    description: Gate pendiente (etapa en `[?]`) del intent activo y su artefacto asociado.
    identifier: id
    attributes:
      - name: id
        type: string
        required: true
        unique: true
        constraints: slug de la etapa del Gate (por ejemplo delivery-planning); clave del Gate
      - name: stage
        type: string
        required: true
        constraints: slug de la etapa del Gate; mismo valor que id (etiqueta visible `Gate: {stage}`)
      - name: artifactPath
        type: string
        nullable: true
        constraints: ruta relativa confinada al proyecto; null si la carpeta de la etapa no existe o no contiene .md
      - name: artifactExists
        type: boolean
        required: true
        constraints: true solo si artifactPath resuelve a un archivo regular dentro del proyecto
    entity_constraints:
      - Un Gate pendiente es una etapa en `[?]` de `## Stage Progress` del intent activo; `[R]` no cuenta (Q3 = A).
      - El artefacto es el .md más reciente de la carpeta de la etapa (Q4 = A); si no existe, artifactPath=null y artifactExists=false.
      - Carpeta de la etapa: `<record>/<phase>/<stage>/` en fases no-Construction; en Construction se busca `<record>/construction/<unit>/<stage>/` en todas las unidades y gana el .md más reciente entre ellas.
      - El orden de los Gates es el orden de aparición en `## Stage Progress`.

  - name: Problem
    description: Respuesta de error RFC 9457 (application/problem+json) de la API de terminal.
    identifier: instance
    attributes:
      - name: type
        type: string
        required: true
        constraints: URI del tipo de problema (about:blank o /problems/...)
      - name: title
        type: string
        required: true
      - name: status
        type: integer
        required: true
        allowed_values: [400, 403, 409, 500, 501]
      - name: detail
        type: string
        required: true
      - name: instance
        type: string
        required: true
        constraints: url.pathname de la petición
    entity_constraints:
      - detail en español; nunca expone secretos, tokens ni detalles internos en 5xx.
      - Un cuerpo legado {error: string} se normaliza a Problem en server/lib/http.ts.

  - name: LauncherPreference
    description: Último lanzador permitido usado, aislado por space y proyecto en localStorage.
    identifier: projectKey
    attributes:
      - name: projectKey
        type: string
        required: true
        constraints: derivado del campo `project` (raíz del proyecto) de `/api/overview`, saneado a [A-Za-z0-9._-] con el resto como guiones; 'default' si falta; namespace `aidlc-viewer:terminal:<space>:<projectKey>`
      - name: lastLauncher
        type: string
        nullable: true
        constraints: valor de AllowedLauncher.command ('' también es válido y distinguible de null)
      - name: updatedAt
        type: datetime
        nullable: true
    entity_constraints:
      - Un fallo o corrupción de localStorage no borra el último lanzador válido ni bloquea el inicio.

  - name: CommandHistoryEntry
    description: Entrada del historial de comandos recientes enviados en la sesión.
    identifier: sequence
    attributes:
      - name: sequence
        type: integer
        required: true
        min: 0
        constraints: orden creciente; la lista se presenta más reciente primero
      - name: command
        type: string
        required: true
        min_length: 1
        constraints: línea no vacía efectivamente enviada; sin recortar el texto del comando
      - name: createdAt
        type: datetime
        required: true
    entity_constraints:
      - Máximo 20 entradas por proyecto; al añadir con 20 se descarta la más antigua.
      - Nunca se persiste la salida de la terminal ni archivos, solo el texto del comando.

  - name: TerminalUiState
    description: Estado visual de la ventana base que posee TerminalWindow (contrato C3).
    identifier: windowId
    attributes:
      - name: windowId
        type: string
        required: true
        default: agent-terminal
        constraints: identificador de la ventana flotante (C3 state.windowId)
      - name: sessionState
        type: string
        required: true
        default: idle
        allowed_values: ['idle', 'loading', 'active', 'error']
        constraints: 'partial' no es un valor de sessionState; las degradaciones parciales se representan con banderas/valores derivados (gateState, metrics, localStorage)
      - name: sessionActive
        type: boolean
        required: true
        default: false
        constraints: independiente de sessionState; los estados error y las degradaciones parciales no lo sobrescriben
      - name: minimized
        type: boolean
        default: false
      - name: maximized
        type: boolean
        default: false
      - name: selectedGateId
        type: string
        nullable: true
        default: null
      - name: alert
        type: Problem
        nullable: true
        default: null
      - name: toast
        type: string
        nullable: true
        default: null
      - name: windowOpen
        type: boolean
        default: true
      - name: launcherMenuOpen
        type: boolean
        default: false
      - name: historyLoading
        type: boolean
        default: false
    entity_constraints:
      - Los campos de extensión de U3 (pip*, search*, windowMenuOpen, moreCommandsMenuOpen, confirmationDialogOpen) se definen en C5 y no pertenecen al estado base de U1.
      - El estado visible se deriva de sessionState/sessionActive y de las banderas de degradación sin sobrescribir sessionActive.

relationships:
  - from: AgentState
    to: TerminalSessionInfo
    cardinality: 1..1
    direction: contiene
  - from: AgentState
    to: SystemMetricSample
    cardinality: 0..1
    direction: incluye
  - from: AgentState
    to: AidlcContext
    cardinality: 1..1
    direction: incluye
  - from: AgentState
    to: GatePending
    cardinality: 0..*
    direction: incluye
  - from: AidlcContext
    to: GatePending
    cardinality: 1 a 0..*
    direction: posee (cada GatePending pertenece al contexto del intent activo)
  - from: TerminalSessionInfo
    to: TerminalOutputSnapshot
    cardinality: 1..1
    direction: posee (snapshot sin identidad propia)
  - from: TerminalOutputSnapshot
    to: TerminalFile
    cardinality: 1 a 0..* (máximo 10)
    direction: contiene (referencia los archivos detectados)
  - from: AllowedLauncher
    to: LauncherPreference
    cardinality: 1 a 0..1
    direction: referenciado por command
  - from: LauncherPreference
    to: CommandHistoryEntry
    cardinality: 1 a 0..20
    direction: agrupa (mismo namespace projectKey/space)
  - from: TerminalUiState
    to: TerminalSessionInfo
    cardinality: 0..* a 0..1
    direction: refleja la sesión real
  - from: TerminalUiState
    to: GatePending
    cardinality: 0..* a 0..1
    direction: selecciona como máximo un Gate
  - from: TerminalUiState
    to: Problem
    cardinality: 0..* a 0..1
    direction: muestra como alerta
```

## Resumen del conjunto de entidades

- **Backend (dominio de terminal):** `AllowedLauncher` (política única de allowlist), `TerminalSessionInfo` (sesión PTY única, identificada por `pid`), `TerminalOutputSnapshot` y `TerminalFile` (buffer acotado a 400 KB y hasta 10 archivos detectados), `SystemMetricSample` (CPU/RAM vía `os`, identificada por `collectedAt`), `AidlcContext` y `GatePending` (contexto y Gates del intent activo con artefacto confinado), `Problem` (RFC 9457) y `AgentState` (vista agregada que devuelve `GET /api/agent` en un solo ciclo).
- **Frontend base (contrato C3):** `TerminalUiState` (estado visual que posee `TerminalWindow`, identificado por `windowId`), `LauncherPreference` (último lanzador por `space` y `projectKey`) y `CommandHistoryEntry` (historial limitado a 20, más reciente primero).
- Las entidades de extensión de U2/U3 (contratos C4/C5: `QuickCommandBar`, `WaitingNoticeBar`, etc.) no se modelan aquí; U1 expone el estado y las interfaces que consumen.
