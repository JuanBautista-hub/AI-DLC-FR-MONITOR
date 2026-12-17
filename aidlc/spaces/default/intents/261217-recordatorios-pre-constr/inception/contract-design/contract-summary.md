# Contract Summary — Recordatorios opcionales de Pre-Construction

> Fuentes: `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md`, `requirements.md` y respuestas de `contract-design-questions.md`.

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 (`u1-pre-construction-skeleton`) | U2 (`u2-pre-construction-banner`) | HTTP JSON síncrono (`openapi: 3.0.3`) | U1 |
| C2 | U1 (`u1-pre-construction-skeleton`) | U2 (`u2-pre-construction-banner`) | Stream SSE nuevo (`asyncapi: 2.6.0`) | U1 |
| C3 | U2 (`u2-pre-construction-banner`) | U3 (`u3-pre-construction-design-view`) | Contrato de servicio Angular compartido (`shared-schema`) | U2 |

No hay contratos con consumidores externos fuera del sistema: la API `/api/pre-construction/...` es interna del visor y la consume U2; U3 consume a U2 solo a través de C3 (no llama directamente a C1 ni a C2), conforme a `unit-of-work-dependency.md`. La integración de U2 con el SSE de estado del intent del visor existente (`ViewerDataService` / `ViewerStateService`) usa el contrato ya existente del visor y no forma parte de los contratos nuevos de U1.

## C1 — HTTP JSON API (U1 → U2)

```yaml
openapi: 3.0.3
info:
  title: Pre-Construction Reminders API
  version: 1.0.0
  description: >
    Contrato interno del visor entre U1 (backend) y U2 (banner/servicio Angular). Todas las rutas HTTP exigen la
    comprobación de mismo origen y el token de sesión del visor (cabecera x-viewer-token). El stream SSE C2 usa solo
    comprobación de mismo origen, igual que el SSE existente GET /api/events, porque EventSource nativo no puede
    enviar cabeceras personalizadas. Los errores se devuelven como RFC 9457 application/problem+json. Sin versión en
    URL en esta iteración; los campos nuevos son aditivos y los consumidores ignoran campos desconocidos.
  x-client-policy:
    client_timeout_ms: 5000
    on_failure: Mostrar el error (problem+json) y permitir reintentar/recargar manualmente; sin reintentos automáticos ilimitados.
    idempotent_operations: [GET /reminders, PUT /reminders, GET /artifacts, POST /reminders/continue, POST /reminders/{reminder}/disable, POST /reminders/{reminder}/approve]
    post_retry_rule: >
      Reintentar una acción POST ya aplicada devuelve 200 con el estado actual sin duplicar efectos; 409 solo cuando
      el estado actual no permite la transición solicitada (por ejemplo approve con status pending o skipped).
servers:
  - url: /api/pre-construction
paths:
  /reminders:
    get:
      summary: Leer configuración de proyecto, prompts y aplicabilidad para el intent seleccionado
      description: >
        Operación idempotente de lectura. U2 debe enviar siempre el slug del intent seleccionado en el parámetro
        obligatorio intent. applicability se calcula para ese intent (ADR-007). Errores: 400 si intent falta o es
        inválido; 403 si falla mismo origen/token; 404 si el intent no existe en el espacio activo; 500 si falla el
        almacén o la lectura interna.
      parameters:
        - name: intent
          in: query
          required: true
          schema:
            type: string
          description: Slug del intent seleccionado; obligatorio.
      responses:
        '200':
          description: Estado de recordatorios de Pre-Construction para el intent seleccionado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RemindersState'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '404':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
    put:
      summary: Validar y actualizar la configuración de proyecto (sin modificar status)
      description: >
        Operación idempotente. Acepta solo ReminderConfigurationUpdate (campos mutables; status no se envía y es
        gestionado exclusivamente por el servidor mediante las acciones). Errores: 400 si el cuerpo no es válido, si
        incluye status o valores no permitidos; 403 si falla mismo origen/token; 409 si hay conflicto con el estado
        almacenado; 500 si falla la persistencia.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ReminderConfigurationUpdate'
      responses:
        '200':
          description: Configuración actualizada (estado de recordatorios)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RemindersState'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '409':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /reminders/continue:
    post:
      summary: Continuar a Construction; marca skipped los recordatorios pendientes que aplican al intent
      description: >
        Acción idempotente: marca status skipped en los recordatorios con enabled true y status pending que aplican
        al intent seleccionado y devuelve el estado actualizado; repetirla no duplica efectos y devuelve 200 con el
        estado actual si ya no hay pendientes aplicables. Errores: 400 si falta o es inválido intent; 403 si falla
        mismo origen/token; 409 si el intent no está en transición a Construction o el estado no permite continuar;
        500 si falla el almacén.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/IntentRef'
      responses:
        '200':
          description: Estado actualizado tras marcar skipped (o estado actual si ya no había pendientes)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RemindersState'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '409':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /reminders/{reminder}/disable:
    post:
      summary: No volver a recordar; cambia enabled a false en la configuración de proyecto
      description: >
        Acción idempotente: pone enabled false para el recordatorio indicado en la configuración de proyecto;
        repetirla devuelve 200 con el estado actual sin duplicar efectos. Errores: 400 si reminder no es database ni
        uiMockups; 403 si falla mismo origen/token; 404 si la clave no existe; 409 si el estado almacenado no permite
        el cambio; 500 si falla la persistencia.
      parameters:
        - $ref: '#/components/parameters/ReminderKey'
      responses:
        '200':
          description: Configuración actualizada con enabled false
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RemindersState'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '404':
          $ref: '#/components/responses/Problem'
        '409':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /reminders/{reminder}/approve:
    post:
      summary: Marcar como approved un recordatorio en drafted para el intent seleccionado
      description: >
        Acción idempotente para reintentos: si el recordatorio ya está approved devuelve 200 con el estado actual;
        si el estado es pending o skipped devuelve 409 porque la transición no es válida; solo drafted pasa a
        approved. Errores: 400 si reminder o intent son inválidos; 403 si falla mismo origen/token; 404 si la clave o
        el intent no existen; 409 si status no es drafted ni approved; 500 si falla la persistencia.
      parameters:
        - $ref: '#/components/parameters/ReminderKey'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/IntentRef'
      responses:
        '200':
          description: Estado actualizado tras marcar approved (o estado actual si ya estaba approved)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RemindersState'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '404':
          $ref: '#/components/responses/Problem'
        '409':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
  /artifacts:
    get:
      summary: Existencia y contenido de database-schema.md y ui-mockups.md del intent seleccionado
      description: >
        Operación idempotente de lectura en <record>/inception/pre-construction/. Errores: 400 si intent falta o es
        inválido; 403 si falla mismo origen/token; 404 si el intent no existe; 500 si falla la lectura.
      parameters:
        - name: intent
          in: query
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Artefactos de diseño del intent en <record>/inception/pre-construction/
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/DesignArtifacts'
        '400':
          $ref: '#/components/responses/Problem'
        '403':
          $ref: '#/components/responses/Problem'
        '404':
          $ref: '#/components/responses/Problem'
        '500':
          $ref: '#/components/responses/Problem'
components:
  securitySchemes:
    viewerSession:
      type: apiKey
      in: header
      name: x-viewer-token
      description: >
        Token de sesión del visor (cabecera x-viewer-token) además de la comprobación de mismo origen; aplica solo a
        las rutas HTTP C1. El SSE C2 (/api/pre-construction/events) se autentica únicamente por mismo origen.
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
      description: Error RFC 9457 (application/problem+json)
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/Problem'
  schemas:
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
        instance:
          type: string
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
        enabled:
          type: boolean
        mode:
          type: string
          enum: [optional]
        artifact:
          type: string
          enum: [database-schema.md]
        format:
          type: string
          enum: [mermaid-er]
        status:
          $ref: '#/components/schemas/ReminderStatus'
    UiMockupsReminder:
      type: object
      required: [enabled, mode, tool, artifact, externalUrl, status]
      properties:
        enabled:
          type: boolean
        mode:
          type: string
          enum: [optional]
        tool:
          $ref: '#/components/schemas/ReminderTool'
        artifact:
          type: string
          enum: [ui-mockups.md]
        externalUrl:
          type: string
          description: Vacío o URL http/https válida.
        status:
          $ref: '#/components/schemas/ReminderStatus'
    ReminderConfiguration:
      type: object
      required: [database, uiMockups]
      properties:
        database:
          $ref: '#/components/schemas/DatabaseReminder'
        uiMockups:
          $ref: '#/components/schemas/UiMockupsReminder'
    DatabaseReminderUpdate:
      type: object
      additionalProperties: false
      description: Campos mutables de database; status es gestionado solo por el servidor y no se admite aquí.
      properties:
        enabled:
          type: boolean
        mode:
          type: string
          enum: [optional]
        artifact:
          type: string
          enum: [database-schema.md]
        format:
          type: string
          enum: [mermaid-er]
    UiMockupsReminderUpdate:
      type: object
      additionalProperties: false
      description: Campos mutables de uiMockups; status es gestionado solo por el servidor y no se admite aquí.
      properties:
        enabled:
          type: boolean
        mode:
          type: string
          enum: [optional]
        tool:
          $ref: '#/components/schemas/ReminderTool'
        artifact:
          type: string
          enum: [ui-mockups.md]
        externalUrl:
          type: string
    ReminderConfigurationUpdate:
      type: object
      additionalProperties: false
      description: Actualización de configuración sin status; enviar status produce 400.
      properties:
        database:
          $ref: '#/components/schemas/DatabaseReminderUpdate'
        uiMockups:
          $ref: '#/components/schemas/UiMockupsReminderUpdate'
    ApplicabilityState:
      type: string
      enum: [applies, not-applicable]
    Applicability:
      type: object
      required: [database, uiMockups]
      properties:
        database:
          $ref: '#/components/schemas/ApplicabilityState'
        uiMockups:
          $ref: '#/components/schemas/ApplicabilityState'
    Prompts:
      type: object
      required: [database, uiMockups]
      properties:
        database:
          type: string
        uiMockups:
          type: string
    RemindersState:
      type: object
      required: [configuration, applicability, prompts, intent]
      properties:
        configuration:
          $ref: '#/components/schemas/ReminderConfiguration'
        applicability:
          $ref: '#/components/schemas/Applicability'
        prompts:
          $ref: '#/components/schemas/Prompts'
        intent:
          type: string
    DesignArtifact:
      type: object
      required: [path, kind, exists]
      properties:
        path:
          type: string
        kind:
          type: string
          enum: [database-schema, ui-mockups]
        exists:
          type: boolean
        content:
          type: string
          nullable: true
    DesignArtifacts:
      type: object
      required: [intent, database, uiMockups]
      properties:
        intent:
          type: string
        database:
          $ref: '#/components/schemas/DesignArtifact'
        uiMockups:
          $ref: '#/components/schemas/DesignArtifact'
    IntentRef:
      type: object
      required: [intent]
      properties:
        intent:
          type: string
security:
  - viewerSession: []
```

## C2 — Stream SSE nuevo de Pre-Construction (U1 → U2)

```yaml
asyncapi: 2.6.0
info:
  title: Pre-Construction Events API
  version: 1.0.0
  description: >
    Stream SSE nuevo dedicado a Pre-Construction consumido solo por U2. Endpoint GET /api/pre-construction/events
    con query obligatoria ?intent=<slug> (intent seleccionado) y Content-Type text/event-stream. Autenticación:
    únicamente comprobación de mismo origen, igual que el SSE existente GET /api/events, porque EventSource nativo no
    puede enviar la cabecera x-viewer-token. Heartbeat periódico como comentario SSE cada 25 s (no es un mensaje).
    Reconexión: sin log de eventos ni replay; el servidor reenvía siempre un snapshot completo del estado actual al
    conectar/reconectar. id de evento con formato "<epochMs>-<seq>" (incremental por proceso); el cliente reconecta
    con backoff exponencial mostrando el estado de conexión; Last-Event-ID se acepta pero se ignora (siempre se
    envía el snapshot actual). No sustituye al SSE existente del visor para el estado del intent.
servers:
  local:
    url: /api/pre-construction
    protocol: sse
    description: >
      Servidor Express local del visor (127.0.0.1:5600). GET /events?intent=<slug>; validación de mismo origen
      únicamente (sin cabecera x-viewer-token).
channels:
  /events:
    description: >
      Canal de suscripción de U2. Requiere el parámetro de query intent (slug del intent seleccionado). Cada evento
      SSE incluye la línea id: "<epochMs>-<seq>" y data: JSON con el campo event. Al conectar o reconectar se envía
      siempre un snapshot completo del estado actual (reminders y artifacts) para el intent seleccionado; no hay
      replay de eventos perdidos y Last-Event-ID se ignora. applicability y prompts se calculan para el intent
      seleccionado enviado en la suscripción.
    parameters:
      intent:
        description: Slug del intent seleccionado (parámetro de query obligatorio en la suscripción).
        schema:
          type: string
    subscribe:
      summary: Eventos que U1 publica para recordatorios y artefactos del intent seleccionado
      message:
        oneOf:
          - $ref: '#/components/messages/RemindersChanged'
          - $ref: '#/components/messages/ArtifactsChanged'
components:
  messages:
    RemindersChanged:
      name: reminders
      title: Snapshot de recordatorios del intent seleccionado
      payload:
        type: object
        required: [event, intent, configuration, applicability, prompts]
        properties:
          event:
            type: string
            enum: [reminders]
          intent:
            type: string
            description: Slug del intent seleccionado para el que se calculan applicability y prompts.
          configuration:
            $ref: '#/components/schemas/ReminderConfiguration'
          applicability:
            $ref: '#/components/schemas/Applicability'
          prompts:
            $ref: '#/components/schemas/Prompts'
    ArtifactsChanged:
      name: artifacts
      title: Snapshot de artefactos de diseño del intent seleccionado
      payload:
        type: object
        required: [event, artifacts]
        properties:
          event:
            type: string
            enum: [artifacts]
          artifacts:
            $ref: '#/components/schemas/DesignArtifacts'
  schemas:
    ReminderStatus:
      type: string
      enum: [pending, drafted, approved, skipped]
    ReminderTool:
      type: string
      enum: [penpot, figma, html-prototype, excalidraw]
    ReminderConfiguration:
      type: object
      required: [database, uiMockups]
      properties:
        database:
          type: object
          required: [enabled, mode, artifact, format, status]
          properties:
            enabled:
              type: boolean
            mode:
              type: string
              enum: [optional]
            artifact:
              type: string
              enum: [database-schema.md]
            format:
              type: string
              enum: [mermaid-er]
            status:
              $ref: '#/components/schemas/ReminderStatus'
        uiMockups:
          type: object
          required: [enabled, mode, tool, artifact, externalUrl, status]
          properties:
            enabled:
              type: boolean
            mode:
              type: string
              enum: [optional]
            tool:
              $ref: '#/components/schemas/ReminderTool'
            artifact:
              type: string
              enum: [ui-mockups.md]
            externalUrl:
              type: string
            status:
              $ref: '#/components/schemas/ReminderStatus'
    ApplicabilityState:
      type: string
      enum: [applies, not-applicable]
    Applicability:
      type: object
      required: [database, uiMockups]
      properties:
        database:
          $ref: '#/components/schemas/ApplicabilityState'
        uiMockups:
          $ref: '#/components/schemas/ApplicabilityState'
    Prompts:
      type: object
      required: [database, uiMockups]
      properties:
        database:
          type: string
        uiMockups:
          type: string
    DesignArtifact:
      type: object
      required: [path, kind, exists]
      properties:
        path:
          type: string
        kind:
          type: string
          enum: [database-schema, ui-mockups]
        exists:
          type: boolean
        content:
          type: string
          nullable: true
    DesignArtifacts:
      type: object
      required: [intent, database, uiMockups]
      properties:
        intent:
          type: string
        database:
          $ref: '#/components/schemas/DesignArtifact'
        uiMockups:
          $ref: '#/components/schemas/DesignArtifact'
```

## C3 — Contrato de servicio Angular compartido (U2 → U3)

```yaml
shared-schema: PreConstructionRemindersServiceContract
version: 1.0.0
owner: u2-pre-construction-banner
consumer: u3-pre-construction-design-view
description: >
  Contrato del servicio Angular root PreConstructionRemindersService que U2 expone a U3 y que consume
  DesignView; declara los signals, métodos y tipos compartidos (autocontenido: U3 no necesita leer C1).
  Los cambios en este contrato se coordinan entre U2 y U3 antes de modificar el servicio.
service: PreConstructionRemindersService
signals:
  configuration: ReminderConfiguration
  applicability: Applicability
  prompts: Prompts
  databaseArtifact: DesignArtifact
  uiMockupsArtifact: DesignArtifact
  bannerVisible: boolean
  loading: boolean
  error: Problem | null
methods:
  load: "(intentSlug: string) => void"
  copyPrompt: "(reminder: ReminderKey) => Promise<void>"
  continueToConstruction: "() => Promise<void>"
  disableReminder: "(reminder: ReminderKey) => Promise<void>"
  approveReminder: "(reminder: ReminderKey) => Promise<void>"
types:
  ReminderKey:
    type: enum
    values: [database, uiMockups]
  ReminderStatus:
    type: enum
    values: [pending, drafted, approved, skipped]
  ReminderTool:
    type: enum
    values: [penpot, figma, html-prototype, excalidraw]
  ApplicabilityState:
    type: enum
    values: [applies, not-applicable]
  DatabaseReminder:
    type: object
    fields:
      enabled: boolean
      mode: "\"optional\""
      artifact: "\"database-schema.md\""
      format: "\"mermaid-er\""
      status: ReminderStatus
  UiMockupsReminder:
    type: object
    fields:
      enabled: boolean
      mode: "\"optional\""
      tool: ReminderTool
      artifact: "\"ui-mockups.md\""
      externalUrl: string
      status: ReminderStatus
  ReminderConfiguration:
    type: object
    fields:
      database: DatabaseReminder
      uiMockups: UiMockupsReminder
  Applicability:
    type: object
    fields:
      database: ApplicabilityState
      uiMockups: ApplicabilityState
  Prompts:
    type: object
    fields:
      database: string
      uiMockups: string
  DesignArtifact:
    type: object
    fields:
      path: string
      kind: "\"database-schema\" | \"ui-mockups\""
      exists: boolean
      content: "string | null"
  Problem:
    type: object
    fields:
      type: string
      title: string
      status: number
      detail: string
      instance: string
rules:
  - U3 usa solo este contrato; no llama a la API HTTP de U1 ni al stream SSE C2 directamente.
  - Los campos nuevos son aditivos; U3 ignora campos desconocidos.
  - Un cambio incompatible de tipo o método requiere actualizar este contrato y las pruebas de U2 y U3 en el mismo intent.
```

## Contract ownership rules

- **C1 y C2** pertenecen a **U1** (`u1-pre-construction-skeleton`): U1 mantiene el OpenAPI y el AsyncAPI, la validación de entrada, la política de timeout/reintentos y los errores RFC 9457.
- **C3** pertenece a **U2** (`u2-pre-construction-banner`): U2 mantiene el servicio Angular compartido y su contrato `shared-schema`.
- **Consumidores directos:** C1 y C2 los consume solo U2; C3 lo consume U3. U3 no llama directamente a U1.
- **Cambios aditivos:** añadir campos opcionales o nuevos eventos es seguro si los consumidores ignoran campos/eventos desconocidos.
- **Cambios incompatibles:** se acuerdan entre las unidades afectadas (U1 con U2, o U2 con U3) en el mismo intent, actualizando contrato, implementación y pruebas de ambos lados.
- **Versionado:** sin versión en URL en esta iteración local (Q4 = A); la versión del documento de contrato se incrementa al cambiar el esquema.
- **Autenticación:** la API HTTP C1 exige mismo origen y cabecera `x-viewer-token`; el SSE C2 exige solo mismo origen (igual que `/api/events`) porque `EventSource` no envía cabeceras personalizadas.
- **No hay consumidores externos** fuera del área del visor (Q1 = A).

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C1, C2, C3 | Ninguna: los puntos de integración, propiedad, versionado, errores/timeout/reintentos, autenticación SSE, reconexión y alineación de tipos quedaron cerrados. | — |
