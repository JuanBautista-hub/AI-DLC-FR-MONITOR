# Modelo de entidades del servidor

## Fuente de verdad

```yaml
entities:
  - name: ProjectContext
    description: Contexto activo del proyecto local y sus límites de acceso.
    attributes:
      - name: rootPath
        logical_type: absolute-path
        required: true
        unique: true
        constraints: Debe corresponder a la raíz de proyecto activa.
      - name: viewerToken
        logical_type: secret
        required: false
        constraints: No se expone en respuestas públicas, logs de respuesta ni errores.
      - name: configuration
        logical_type: map
        required: true
        constraints: Incluye límites, rutas permitidas, extensiones y opciones locales.
    relationships:
      - target: ProjectSettings
        cardinality: one-to-zero-or-one
        direction: ProjectContext owns the persistence scope for ProjectSettings.

  - name: ProjectSettings
    description: Valores key-value persistentes del proyecto, respaldados por SQLite cuando está disponible y por JSON como alternativa.
    attributes:
      - name: key
        logical_type: string
        required: true
        unique: true
      - name: value
        logical_type: json-value
        required: true
    relationships: []

  - name: WorkspaceFile
    description: Archivo de texto del workspace que el visor puede inspeccionar o editar según sus permisos y reglas de ruta.
    attributes:
      - name: path
        logical_type: workspace-relative-path
        required: true
        unique: true
        constraints: Debe resolverse dentro de la raíz permitida.
      - name: content
        logical_type: utf8-text
        required: true
      - name: modifiedAt
        logical_type: timestamp
        required: true
      - name: editable
        logical_type: boolean
        required: true
      - name: baseModifiedAt
        logical_type: timestamp
        required: false
        constraints: Requerido como versión base para guardar con control optimista.
    relationships:
      - target: FileBackup
        cardinality: one-to-zero-or-many
        direction: WorkspaceFile may produce a backup before an accepted replacement.

  - name: FileBackup
    description: Copia previa conservada cuando una edición válida reemplaza un archivo.
    attributes:
      - name: originalPath
        logical_type: workspace-relative-path
        required: true
      - name: createdAt
        logical_type: timestamp
        required: true
      - name: content
        logical_type: utf8-text
        required: true
    relationships:
      - target: WorkspaceFile
        cardinality: many-to-one
        direction: FileBackup preserves the prior version of WorkspaceFile.

  - name: Approval
    description: Decisión de aprobación local durable creada o resuelta desde el visor.
    attributes:
      - name: id
        logical_type: identifier
        required: true
        unique: true
      - name: title
        logical_type: string
        required: true
      - name: detail
        logical_type: string
        required: false
      - name: status
        logical_type: enum
        required: true
        allowed_values: [pending, approved, rejected]
      - name: createdAt
        logical_type: timestamp
        required: true
      - name: resolvedAt
        logical_type: timestamp
        required: false
      - name: comment
        logical_type: string
        required: false
    relationships:
      - target: ActivityEvent
        cardinality: one-to-zero-or-many
        direction: Approval changes may be projected as activity events and streamed to subscribers.

  - name: ActivityEvent
    description: Evento observable de actividad derivado de cambios del proyecto o decisiones.
    attributes:
      - name: id
        logical_type: identifier
        required: true
        unique: true
      - name: kind
        logical_type: string
        required: true
      - name: occurredAt
        logical_type: timestamp
        required: true
      - name: payload
        logical_type: json-object
        required: true
    relationships: []

  - name: AIProviderConfiguration
    description: Configuración local del proveedor de IA, con secretos protegidos y separados de su vista pública.
    attributes:
      - name: configurationId
        logical_type: identifier
        required: true
        unique: true
      - name: provider
        logical_type: enum
        required: true
        allowed_values: [openai, anthropic, gemini]
      - name: model
        logical_type: string
        required: false
      - name: credential
        logical_type: secret
        required: false
        constraints: No se devuelve en la configuración pública ni se incluye en errores.
    relationships: []

  - name: AnalysisRequest
    description: Solicitud transitoria de análisis de IA con un contexto documental seleccionado.
    attributes:
      - name: prompt
        logical_type: string
        required: true
      - name: documentPaths
        logical_type: list-of-workspace-relative-paths
        required: true
      - name: providerConfigurationId
        logical_type: identifier
        required: true
        references: AIProviderConfiguration.configurationId
    relationships:
      - target: AIProviderConfiguration
        cardinality: many-to-one
        direction: AnalysisRequest references the selected AIProviderConfiguration by providerConfigurationId.
      - target: AnalysisStreamEvent
        cardinality: one-to-one-or-many
        direction: AnalysisRequest emits ordered AnalysisStreamEvent values until completion or failure.

  - name: AnalysisStreamEvent
    description: Evento transitorio enviado al cliente durante un análisis de IA.
    attributes:
      - name: kind
        logical_type: enum
        required: true
        allowed_values: [start, delta, retry, notice, usage, done, aborted, error]
      - name: payload
        logical_type: json-object
        required: true
      - name: sequence
        logical_type: integer
        required: true
        min: 0
    relationships: []

  - name: TerminalSession
    description: Sesión PTY local y su ciclo de vida mientras el proceso está activo.
    attributes:
      - name: id
        logical_type: identifier
        required: true
        unique: true
      - name: processId
        logical_type: integer
        required: false
      - name: status
        logical_type: enum
        required: true
        allowed_values: [starting, running, stopping, stopped, failed]
      - name: inputQueue
        logical_type: fifo-list-of-bytes
        required: true
      - name: outputBuffer
        logical_type: bounded-list-of-terminal-chunks
        required: true
    relationships:
      - target: ActivityEvent
        cardinality: one-to-zero-or-many
        direction: TerminalSession may produce file-detection and lifecycle events.
```

## Resumen

El servidor maneja contexto de proyecto, archivos con versión optimista y backup, preferencias persistentes, aprobaciones e historial de actividad. Análisis de IA y terminal son agregados transitorios: los flujos de IA conservan su orden de eventos y las sesiones PTY preservan la cola FIFO y el drenaje de salida al detenerse. Las credenciales y rutas permanecen protegidas por sus respectivos límites de acceso.

El modelo se deriva de `aidlc/spaces/default/intents/261212-server-typescript/inception/requirements-analysis/requirements.md`: los límites de dominio de `FR2`, el manejo de configuración/proveedores de `FR2.1`, persistencia y archivos de `FR2.2`, aprobaciones y terminal de `FR2.3`, y los límites de seguridad de `NFR4`.
