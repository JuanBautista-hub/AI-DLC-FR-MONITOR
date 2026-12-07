# Contract Summary — Observabilidad del visor

Contratos formales entre unidades y con la superficie externa. Basado en `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md` y `requirements.md`.

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | Backend (`HttpServerRouter`/`AidlcDomainReader`) | Frontend (`ViewerDataService`) | HTTP REST | Backend |
| C2 | Backend (`HttpServerRouter`) | Frontend (`ViewerDataService`) | SSE (`/api/events`) | Backend |
| C3 | U1 (`ViewerStateService`/`ViewerDataService`) | U2, U3, U4 | Shared schema (view models Angular) | U1 |
| C4 | U2 (`DocumentViewerComponent`) | U3 | Shared schema (componente) | U2 |

## C1 — API de estado reconciliado (HTTP REST)

Provider: backend. Consumer: `ViewerDataService`. Owner: backend. Errores RFC 9457 (`application/problem+json`). Endpoints nuevos/reconciliados para exponer el estado real (estado declarado + audit vía `deriveLive`, cierre de etapa incluido).

```yaml
openapi: 3.1.0
info:
  title: aidlc-viewer — Estado reconciliado
  version: 1.0.0
paths:
  /api/intents:
    get:
      summary: Lista de intents con estado real
      responses:
        '200':
          description: Lista de intents
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/IntentView' }
        '500': { $ref: '#/components/responses/Problem' }
  /api/intents/{id}/state:
    get:
      summary: Estado reconciliado de un intent
      parameters:
        - { name: id, in: path, required: true, schema: { type: string } }
      responses:
        '200':
          description: Intent con estado reconciliado
          content:
            application/json:
              schema: { $ref: '#/components/schemas/IntentView' }
        '404': { $ref: '#/components/responses/Problem' }
  /api/pipeline/{id}:
    get:
      summary: Timeline de etapas con estado real
      parameters:
        - { name: id, in: path, required: true, schema: { type: string } }
      responses:
        '200':
          description: Etapas del intent
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/StageView' }
        '404': { $ref: '#/components/responses/Problem' }
  /api/approvals:
    get:
      summary: Aprobaciones pendientes
      responses:
        '200':
          description: Pendientes
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/ApprovalView' }
        '500': { $ref: '#/components/responses/Problem' }
  /api/approvals/history:
    get:
      summary: Historial de aprobaciones resueltas
      responses:
        '200':
          description: Historial
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/ApprovalView' }
        '500': { $ref: '#/components/responses/Problem' }
  /api/activity:
    get:
      summary: Feed de actividad del audit
      responses:
        '200':
          description: Eventos
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/ActivityEventView' }
        '500': { $ref: '#/components/responses/Problem' }
  /api/document:
    get:
      summary: Contenido de un documento
      parameters:
        - { name: path, in: query, required: true, schema: { type: string } }
      responses:
        '200':
          description: Documento
          content:
            application/json:
              schema: { $ref: '#/components/schemas/DocumentView' }
        '404': { $ref: '#/components/responses/Problem' }
components:
  schemas:
    IntentView:
      type: object
      required: [id, slug, status]
      properties:
        id: { type: string }
        slug: { type: string }
        status: { type: string }
        activeStage: { type: string }
        stages:
          type: array
          items: { $ref: '#/components/schemas/StageView' }
    StageView:
      type: object
      required: [id, phase, name, status]
      properties:
        id: { type: string }
        phase: { type: string }
        name: { type: string }
        status: { type: string }
        artifacts:
          type: array
          items: { type: string }
    ApprovalView:
      type: object
      required: [id, stage, title]
      properties:
        id: { type: string }
        stage: { type: string }
        title: { type: string }
        documentPath: { type: string }
        decision: { type: string }
        date: { type: string }
    ActivityEventView:
      type: object
      required: [id, timestamp, event]
      properties:
        id: { type: string }
        timestamp: { type: string, format: date-time }
        event: { type: string }
        stage: { type: string }
        actor: { type: string }
    DocumentView:
      type: object
      required: [path, kind]
      properties:
        path: { type: string }
        content: { type: string }
        kind: { type: string, enum: [markdown, json, image, html, table] }
    Problem:
      type: object
      required: [type, title, status]
      properties:
        type: { type: string, format: uri }
        title: { type: string }
        status: { type: integer }
        detail: { type: string }
        instance: { type: string }
  responses:
    Problem:
      description: Error RFC 9457
      content:
        application/problem+json:
          schema: { $ref: '#/components/schemas/Problem' }
```

## C2 — Eventos SSE

Provider: backend. Consumer: `ViewerDataService`. Owner: backend. La UI escucha `/api/events` y refresca sin recargar.

```yaml
asyncapi: 3.0.0
info:
  title: aidlc-viewer — Eventos
  version: 1.0.0
channels:
  events:
    address: /api/events
    messages:
      stateChanged:
        payload:
          type: object
          required: [type]
          properties:
            type: { const: sync }
            reason: { type: string }
      approvalChanged:
        payload:
          type: object
          required: [type]
          properties:
            type: { const: approval }
            id: { type: string }
```

## C3 — Schema compartido de view models (U1 → U2/U3/U4)

Provider: U1. Consumers: U2, U3, U4. Owner: U1. Los `*View` de C1 son el modelo compartido; las vistas solo consumen señales/servicios de U1.

```yaml
shared-schema: ui-view-models
version: 1
owner: u1-skeleton-intents
models:
  IntentView: [id, slug, status, activeStage, stages]
  StageView: [id, phase, name, status, artifacts]
  ApprovalView: [id, stage, title, documentPath, decision, date, intent, workspace]
  ActivityEventView: [id, timestamp, event, stage, actor]
  DocumentView: [path, content, kind]
```

> **Ampliación de `ApprovalView` decidida en Construction (U3, Loop-back 4, 2026-12-07).**
> `ApprovalView` suma dos campos: `intent` (el trabajo del que viene la fila) y
> `workspace` (la raíz AI-DLC que se está leyendo, `config.root`). Motivo: las
> dos listas de la vista abarcan **todo el espacio de trabajo** (Q1 = A de los
> NFR de U3), de modo que el panel mezcla decisiones de trabajos distintos; sin
> un campo que diga de qué trabajo viene cada fila, dos filas de trabajos
> distintos eran indistinguibles. La ampliación es **aditiva** (regla de
> compatibilidad de este contrato): los consumidores que ignoran campos
> desconocidos siguen funcionando, y las filas que no declaren origen lo
> dejan vacío. El backend que sirve `GET /api/approvals/history` es el que
> rellena ambos campos; `GET /api/approvals` (pendientes) los deja vacíos
> cuando no los conoce.
>
> **Decidido en:** Construction (Loop-back 4, U3 `u3-approvals`).
> **Motivo:** el historial y las pendientes cubren el espacio de trabajo
> completo, pero el modelo compartido no distinguía el origen de cada fila.
> **Dueño:** U1 (C3); la ampliación la ejecuta U3, que es quien sirve las
> listas del workspace.

## C4 — Contrato de `DocumentViewerComponent` (U2 → U3)

Provider: U2. Consumer: U3. Owner: U2.

```yaml
shared-schema: DocumentViewerComponent
inputs:
  path: { type: string, required: true }
  kind: { type: string, enum: [markdown, json, image, html, table], required: false }
outputs:
  closed: { type: void }
states: [empty, loading, success, error, partial]
```

## Reglas de ownership

- El **backend** es dueño de C1 y C2; cualquier cambio rompiente se coordina con el backend y se versiona.
- **U1** es dueño de C3; los cambios en view models se coordinan con U2, U3 y U4.
- **U2** es dueño de C4; U3 consume `DocumentViewerComponent` según este contrato.
- **Compatibilidad**: los cambios son aditivos; los consumidores ignoran campos desconocidos.
- **Errores**: RFC 9457 (`application/problem+json`); esta decisión sustituye el formato `{ error: string }` para la API nueva/reconciliada y actualiza la práctica del equipo.
- **SSE**: la UI reconecta; no hay reintentos de escrituras.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C1 | Alinear los nombres/rutas exactos con los existentes de `api-documentation.md` al implementar. | Backend, U1 |
| C1 | Definir la precedencia exacta de reconciliación (qué evento gana) en Funcional/Code Generation. | Backend |
| C2 | Confirmar el conjunto de eventos SSE a publicar. | Backend, U1 |
