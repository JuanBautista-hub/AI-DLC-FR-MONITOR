# Contratos — Recordatorios opcionales de Pre-Construction

> Fuentes: `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md`, `requirements.md` y respuestas de `contract-design-questions.md`.

## Resumen de fronteras

La API no es pública: la consumen las unidades Angular del visor. U1 posee los contratos HTTP y SSE; U2 posee la interfaz de servicio Angular compartida con U3. Los campos nuevos son aditivos y los consumidores ignoran los desconocidos. No se versionan las rutas en esta iteración local; los cambios incompatibles se acuerdan entre las unidades afectadas y actualizan contrato, implementación y pruebas en el mismo intent.

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 (`u1-pre-construction-backend`) | U2 (`u2-pre-construction-banner`) | HTTP JSON síncrono (`openapi: 3.0.3`) | U1 |
| C2 | U1 (`u1-pre-construction-backend`) | U2 (`u2-pre-construction-banner`) | Stream SSE con fetch (`asyncapi: 2.6.0`) | U1 |
| C3 | U2 (`u2-pre-construction-banner`) | U3 (`u3-pre-construction-design-view`) | Servicio Angular compartido (`shared-schema`) | U2 |

U2 consume C1 y C2. U3 consume la API de U1 únicamente a través de C3. U2 continúa usando el mecanismo SSE/estado existente del visor para detectar el cambio del intent a Construction; esa integración existente no forma parte de C2.

## C1 — API HTTP JSON (U1 → U2)

```yaml
openapi: 3.0.3
info:
  title: Pre-Construction Reminders API
  version: 1.0.0
  description: API interna del visor. No tiene consumidores externos. Sin versión en URL en esta iteración; los cambios aditivos son compatibles y los clientes ignoran campos desconocidos. Errores con RFC 9457 application/problem+json.
servers:
  - url: /api/pre-construction
security:
  - viewerSession: []
paths:
  /reminders:
    get:
      summary: Leer configuración, aplicabilidad y prompts para el intent seleccionado
      parameters:
        - name: intent
          in: query
          required: true
          schema: { type: string }
      responses:
        '200':
          description: Estado actual
          content:
            application/json:
              schema: { $ref: '#/components/schemas/RemindersState' }
        '400': { $ref: '#/components/responses/Problem' }
        '403': { $ref: '#/components/responses/Problem' }
        '404': { $ref: '#/components/responses/Problem' }
        '500': { $ref: '#/components/responses/Problem' }
    put:
      summary: Actualizar configuración mutable; el servidor administra status
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/ReminderConfigurationUpdate' }
      responses:
        '200':
          description: Configuración actualizada
          content:
            application/json:
              schema: { $ref: '#/components/schemas/RemindersState' }
        '400': { $ref: '#/components/responses/Problem' }
        '403': { $ref: '#/components/responses/Problem' }
        '409': { $ref: '#/components/responses/Problem' }
        '500': { $ref: '#/components/responses/Problem' }
  /reminders/continue:
    post:
      summary: Marcar skipped los recordatorios pendientes aplicables y continuar
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/IntentRef' }
      responses:
        '200':
          description: Estado actual o actualizado; repetir la operación no duplica efectos
          content:
            application/json:
              schema: { $ref: '#/components/schemas/RemindersState' }
        '400': { $ref: '#/components/responses/Problem' }
        '403': { $ref: '#/components/responses/Problem' }
        '409': { $ref: '#/components/responses/Problem' }
        '500': { $ref: '#/components/responses/Problem' }
  /reminders/{reminder}/disable:
    post:
      summary: Desactivar un recordatorio en la configuración de proyecto
      parameters:
        - $ref: '#/components/parameters/ReminderKey'
      responses:
        '200':
          description: Configuración actualizada; la operación es idempotente
          content:
            application/json:
              schema: { $ref: '#/components/schemas/RemindersState' }
        '400': { $ref: '#/components/responses/Problem' }
        '403': { $ref: '#/components/responses/Problem' }
        '404': { $ref: '#/components/responses/Problem' }
        '500': { $ref: '#/components/responses/Problem' }
  /reminders/{reminder}/approve:
    post:
      summary: Aprobar un recordatorio drafted para el intent seleccionado
      parameters:
        - $ref: '#/components/parameters/ReminderKey'
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/IntentRef' }
      responses:
        '200':
          description: Estado aprobado o ya aprobado; la operación es idempotente
          content:
            application/json:
              schema: { $ref: '#/components/schemas/RemindersState' }
        '400': { $ref: '#/components/responses/Problem' }
        '403': { $ref: '#/components/responses/Problem' }
        '404': { $ref: '#/components/responses/Problem' }
        '409': { $ref: '#/components/responses/Problem' }
        '500': { $ref: '#/components/responses/Problem' }
  /artifacts:
    get:
      summary: Leer database-schema.md y ui-mockups.md del intent seleccionado
      parameters:
        - name: intent
          in: query
          required: true
          schema: { type: string }
      responses:
        '200':
          description: Artefactos de la carpeta canónica inception/pre-construction
          content:
            application/json:
              schema: { $ref: '#/components/schemas/DesignArtifacts' }
        '400': { $ref: '#/components/responses/Problem' }
        '403': { $ref: '#/components/responses/Problem' }
        '404': { $ref: '#/components/responses/Problem' }
        '500': { $ref: '#/components/responses/Problem' }
components:
  securitySchemes:
    viewerSession:
      type: apiKey
      in: header
      name: x-viewer-token
      description: Token de sesión requerido junto con comprobación de mismo origen.
  parameters:
    ReminderKey:
      name: reminder
      in: path
      required: true
      schema:
        type: string
        enum: [database, uiMockups]
  responses:
    Problem:
      description: Error RFC 9457
      content:
        application/problem+json:
          schema: { $ref: '#/components/schemas/Problem' }
  schemas:
    Problem:
      type: object
      required: [type, title, status, detail, instance]
      properties:
        type: { type: string }
        title: { type: string }
        status: { type: integer }
        detail: { type: string }
        instance: { type: string }
    IntentRef:
      type: object
      required: [intent]
      properties:
        intent: { type: string }
    ReminderStatus:
      type: string
      enum: [pending, drafted, approved, skipped]
    ReminderTool:
      type: string
      enum: [penpot, figma, html-prototype, excalidraw]
    DatabaseReminder:
      type: object
      required: [enabled, mode, artifact, format, status]
      properties:
        enabled: { type: boolean }
        mode: { type: string, enum: [optional] }
        artifact: { type: string, enum: [database-schema.md] }
        format: { type: string, enum: [mermaid-er] }
        status: { $ref: '#/components/schemas/ReminderStatus' }
    UiMockupsReminder:
      type: object
      required: [enabled, mode, tool, artifact, externalUrl, status]
      properties:
        enabled: { type: boolean }
        mode: { type: string, enum: [optional] }
        tool: { $ref: '#/components/schemas/ReminderTool' }
        artifact: { type: string, enum: [ui-mockups.md] }
        externalUrl: { type: string, description: Vacío o URL http/https válida }
        status: { $ref: '#/components/schemas/ReminderStatus' }
    ReminderConfiguration:
      type: object
      required: [database, uiMockups]
      properties:
        database: { $ref: '#/components/schemas/DatabaseReminder' }
        uiMockups: { $ref: '#/components/schemas/UiMockupsReminder' }
    ReminderConfigurationUpdate:
      type: object
      additionalProperties: false
      description: Solo campos mutables; status lo administra el servidor.
      properties:
        database:
          type: object
          additionalProperties: false
          properties:
            enabled: { type: boolean }
            mode: { type: string, enum: [optional] }
            artifact: { type: string, enum: [database-schema.md] }
            format: { type: string, enum: [mermaid-er] }
        uiMockups:
          type: object
          additionalProperties: false
          properties:
            enabled: { type: boolean }
            mode: { type: string, enum: [optional] }
            tool: { $ref: '#/components/schemas/ReminderTool' }
            artifact: { type: string, enum: [ui-mockups.md] }
            externalUrl: { type: string }
    Applicability:
      type: object
      required: [database, uiMockups]
      properties:
        database: { type: string, enum: [applies, not-applicable] }
        uiMockups: { type: string, enum: [applies, not-applicable] }
    Prompts:
      type: object
      required: [database, uiMockups]
      properties:
        database: { type: string }
        uiMockups: { type: string }
    RemindersState:
      type: object
      required: [configuration, applicability, prompts, intent]
      properties:
        configuration: { $ref: '#/components/schemas/ReminderConfiguration' }
        applicability: { $ref: '#/components/schemas/Applicability' }
        prompts: { $ref: '#/components/schemas/Prompts' }
        intent: { type: string }
    DesignArtifact:
      type: object
      required: [path, kind, exists]
      properties:
        path: { type: string }
        kind: { type: string, enum: [database-schema, ui-mockups] }
        exists: { type: boolean }
        content: { type: string, nullable: true }
    DesignArtifacts:
      type: object
      required: [intent, database, uiMockups]
      properties:
        intent: { type: string }
        database: { $ref: '#/components/schemas/DesignArtifact' }
        uiMockups: { $ref: '#/components/schemas/DesignArtifact' }
```

### Comportamiento de C1

- Todas las operaciones HTTP exigen la comprobación de mismo origen y `x-viewer-token`; los errores usan `application/problem+json` con `type`, `title`, `status`, `detail` e `instance`.
- El cliente aplica timeout de 5 s a solicitudes HTTP, muestra el error y permite reintentar/recargar. No realiza reintentos automáticos ilimitados.
- GET y PUT son idempotentes. Las acciones POST también deben ser seguras ante reintentos: si la transición ya se aplicó, devuelven el estado actual sin duplicar efectos; una transición no permitida devuelve 409.
- Los valores no permitidos se rechazan sin corromper configuración válida; `status` se modifica solo mediante acciones de dominio, no en el PUT de configuración.

## C2 — Stream SSE de Pre-Construction (U1 → U2)

```yaml
asyncapi: 2.6.0
info:
  title: Pre-Construction Events
  version: 1.0.0
  description: Stream interno consumido por U2 mediante fetch streaming para poder enviar x-viewer-token.
servers:
  local:
    url: /api/pre-construction
    protocol: http
    description: Origen local del visor; mismo origen y token de sesión.
channels:
  /events:
    description: GET /api/pre-construction/events?intent=<slug>, Content-Type text/event-stream.
    parameters:
      intent:
        description: Slug del intent seleccionado.
        schema: { type: string }
    subscribe:
      summary: Snapshot inicial y cambios posteriores de recordatorios o artefactos.
      security:
        - viewerSession: []
      message:
        oneOf:
          - $ref: '#/components/messages/RemindersChanged'
          - $ref: '#/components/messages/ArtifactsChanged'
components:
  securitySchemes:
    viewerSession:
      type: apiKey
      name: x-viewer-token
      in: header
      description: Requiere además comprobación de mismo origen.
  messages:
    RemindersChanged:
      name: reminders
      title: Snapshot de recordatorios
      payload:
        type: object
        required: [event, intent, configuration, applicability, prompts]
        properties:
          event: { type: string, enum: [reminders] }
          intent: { type: string }
          configuration: { $ref: '#/components/schemas/ReminderConfiguration' }
          applicability: { $ref: '#/components/schemas/Applicability' }
          prompts: { $ref: '#/components/schemas/Prompts' }
    ArtifactsChanged:
      name: artifacts
      title: Snapshot de artefactos de diseño
      payload:
        type: object
        required: [event, artifacts]
        properties:
          event: { type: string, enum: [artifacts] }
          artifacts: { $ref: '#/components/schemas/DesignArtifacts' }
  schemas:
    ReminderConfiguration:
      type: object
      required: [database, uiMockups]
      properties:
        database: { type: object }
        uiMockups: { type: object }
    Applicability:
      type: object
      properties:
        database: { type: string, enum: [applies, not-applicable] }
        uiMockups: { type: string, enum: [applies, not-applicable] }
    Prompts:
      type: object
      properties:
        database: { type: string }
        uiMockups: { type: string }
    DesignArtifacts:
      type: object
      required: [intent, database, uiMockups]
      properties:
        intent: { type: string }
        database: { type: object }
        uiMockups: { type: object }
```

### Comportamiento de C2

- U2 usa `fetch` streaming (no `EventSource`) para enviar `x-viewer-token`; el servidor comprueba también el mismo origen.
- El cliente envía `Last-Event-ID` al reconectar. El servidor acepta el encabezado y entrega un snapshot completo actual; no mantiene un log de eventos para replay.
- El stream envía snapshots JSON `reminders` y `artifacts`; heartbeat periódico como comentario SSE (sin mensaje de aplicación). La conexión y sus errores se reflejan en el estado visible del servicio Angular.
- U2 reconecta con backoff exponencial y acotado. La transición del intent a Construction se sigue detectando mediante el SSE existente del visor.

## C3 — Servicio Angular compartido (U2 → U3)

```yaml
shared-schema: PreConstructionRemindersServiceContract
version: 1.0.0
owner: u2-pre-construction-banner
consumer: u3-pre-construction-design-view
service: PreConstructionRemindersService
signals:
  configuration: ReminderConfiguration
  applicability: Applicability
  prompts: Prompts
  databaseArtifact: DesignArtifact
  uiMockupsArtifact: DesignArtifact
  bannerVisible: boolean
  loading: boolean
  connectionState: "connecting | connected | reconnecting | disconnected"
  error: Problem | null
methods:
  load: "(intentSlug: string) => Promise<void>"
  copyPrompt: "(reminder: ReminderKey) => Promise<void>"
  continueToConstruction: "() => Promise<void>"
  disableReminder: "(reminder: ReminderKey) => Promise<void>"
  approveReminder: "(reminder: ReminderKey) => Promise<void>"
types:
  ReminderKey: [database, uiMockups]
  ReminderStatus: [pending, drafted, approved, skipped]
  ReminderTool: [penpot, figma, html-prototype, excalidraw]
  ApplicabilityState: [applies, not-applicable]
rules:
  - U3 usa este servicio; no llama directamente a C1 ni C2.
  - Los campos nuevos son aditivos y los consumidores ignoran campos desconocidos.
  - Un cambio incompatible requiere acuerdo U2/U3 y actualizar el contrato y las pruebas de ambas unidades.
```

## Propiedad y compatibilidad

- **C1 y C2:** propiedad de U1 (`u1-pre-construction-backend`); U1 mantiene OpenAPI, AsyncAPI, validación, autenticación, errores y comportamiento de conexión.
- **C3:** propiedad de U2 (`u2-pre-construction-banner`); U2 mantiene la interfaz Angular que usa U3.
- **Cambios aditivos:** campos/eventos nuevos se pueden añadir mientras los consumidores ignoren los desconocidos.
- **Cambios incompatibles:** se acuerdan entre proveedor y consumidor afectados; se actualizan contrato, implementación y pruebas dentro del mismo intent.
- **Versionado:** sin versión en URL en esta iteración. El documento del contrato avanza su versión cuando cambian los esquemas.

## Preguntas abiertas

| Contract | Question | Blocks |
|---|---|---|
| C1, C2, C3 | Ninguna. Consumidores, mecanismos, propietarios, política de cambios, errores, timeout, reintentos y autenticación de SSE están definidos. | — |
