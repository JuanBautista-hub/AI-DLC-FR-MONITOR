# Contract Summary — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md`, `requirements.md`, y el código real de `server/` (`routes/workspace-routes.ts`, `routes/ai-routes.ts`, `services/files.ts`, `services/file-service.ts`, `services/store.ts`).
> Decisiones: fronteras en proceso = shared-schema TypeScript; backend = REST síncrono con RFC 9457; proveedor posee el spec; cambios solo aditivos.
> Los contratos existentes (C1, C3, C4) se **consumen sin modificarse**: el spec documenta su forma real actual.

## Contracts table

| # | Provider | Consumer | Mechanism | Owner |
|---|----------|----------|-----------|-------|
| C1 | Backend `aidlc-viewer` existente (`PUT /api/file`) | U3 (`EditorPanelComponent` vía `ViewerDataService`) | REST/HTTP síncrono | Backend existente (no se modifica) |
| C2 | U4 (`ArtifactHistoryHandler`) | U4 (`VersionHistoryClient`) — navegador ↔ servidor | REST/HTTP síncrono | U4 |
| C2b | U4 (`ArtifactHistoryHandler`) | U4 (`VersionHistoryClient`) — contenido de una revisión para el diff | REST/HTTP síncrono | U4 |
| C3 | Backend `aidlc-viewer` existente (lectura) | U1, U3, U7 (`ViewerDataService`) | REST/HTTP síncrono + SSE | Backend existente (no se modifica) |
| C4 | Backend IA existente (`POST /api/ai/analyze`) | U6 (`AiActionsService` vía `AiAssistantComponent` existente) | REST/HTTP SSE | Backend existente (no se modifica) |
| C5 | Modelos compartidos Angular | U1, U2, U3, U4, U5, U6, U7 | shared-schema (TypeScript) | U1 (núcleo) / U3 (borrador) / U4 (historial-diff) / U6 (IA) |

> Nota: los "Provider" C1, C3 y C4 son el backend Express **existente**, no un Unit del workflow; ninguna Unit los reescribe. Se listan como contratos consumidos.

## C2 — `GET /api/artifact/history` (nuevo, owner U4)

Devuelve metadatos del artefacto, la rama y las versiones (para el selector y `ArtifactMeta`).

```yaml
openapi: 3.0.3
info:
  title: Artifact History API (aidlc-viewer)
  version: "1.0.0"
paths:
  /api/artifact/history:
    get:
      summary: Metadatos, rama y versiones de un artefacto bajo aidlc/
      parameters:
        - { name: path, in: query, required: true, schema: { type: string } }
      responses:
        "200":
          description: Historial del artefacto
          content:
            application/json:
              schema:
                type: object
                required: [meta, versions]
                properties:
                  meta: { $ref: "#/components/schemas/ArtifactMeta" }
                  branch:
                    type: string
                    nullable: true
                    description: Rama Git activa del workspace, o null sin repositorio.
                  versions:
                    type: array
                    items: { $ref: "#/components/schemas/VersionInfo" }
        "400":
          description: Ruta inválida (fuera de aidlc/ o tipo no permitido)
          content:
            application/problem+json:
              schema: { $ref: "#/components/schemas/Problem" }
        "404":
          description: Artefacto ausente
          content:
            application/problem+json:
              schema: { $ref: "#/components/schemas/Problem" }
        "500":
          description: Error del servidor
          content:
            application/problem+json:
              schema: { $ref: "#/components/schemas/Problem" }
components:
  schemas:
    VersionInfo:
      type: object
      required: [id, revision, commit]
      properties:
        id: { type: string }
        revision: { type: string }
        commit: { type: string }
        message: { type: string }
        timestamp: { type: string, format: date-time }
        branch: { type: string, nullable: true }
    ArtifactMeta:
      type: object
      required: [path, intent, stage]
      properties:
        path: { type: string }
        intent: { type: string }
        branch: { type: string, nullable: true }
        stage: { type: string }
        unit: { type: string, nullable: true }
    Problem:
      type: object
      required: [type, title, status]
      properties:
        type: { type: string }
        title: { type: string }
        status: { type: integer }
        detail: { type: string }
        instance: { type: string }
```

## C2b — `GET /api/artifact/content` (nuevo, owner U4)

Devuelve el contenido de una versión concreta para que `DiffEngine` compare base vs. objetivo.

```yaml
openapi: 3.0.3
info:
  title: Artifact Content API (aidlc-viewer)
  version: "1.0.0"
paths:
  /api/artifact/content:
    get:
      summary: Contenido de un artefacto en una revisión concreta
      parameters:
        - { name: path, in: query, required: true, schema: { type: string } }
        - { name: revision, in: query, required: true, schema: { type: string } }
      responses:
        "200":
          description: Contenido de la revisión
          content:
            application/json:
              schema:
                type: object
                required: [content]
                properties:
                  content: { type: string }
                  revision: { type: string }
        "400":
          description: Ruta o revisión inválida
          content:
            application/problem+json:
              schema: { $ref: "#/components/schemas/Problem" }
        "404":
          description: Artefacto o revisión ausente
          content:
            application/problem+json:
              schema: { $ref: "#/components/schemas/Problem" }
components:
  schemas:
    Problem:
      type: object
      required: [type, title, status]
      properties:
        type: { type: string }
        title: { type: string }
        status: { type: integer }
        detail: { type: string }
        instance: { type: string }
```

## C1 — `PUT /api/file` (existente, consumido por U3, sin cambios)

Requiere `sameOrigin` + cabecera `x-viewer-token` (token de `/api/overview`); `path` va en query.

```yaml
openapi: 3.0.3
info:
  title: File Write API (aidlc-viewer, existente)
  version: "1.0.0"
paths:
  /api/file:
    put:
      summary: Guarda un artefacto .md editable (mtime/token)
      parameters:
        - { name: path, in: query, required: true, schema: { type: string } }
      parameters_extra:
        x-viewer-token: { in: header, required: true }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [content, baseMtime]
              properties:
                content: { type: string }
                baseMtime: { type: number }
      responses:
        "200":
          description: Guardado correcto.
          content:
            application/json:
              schema:
                type: object
                required: [ok, mtimeMs]
                properties:
                  ok: { type: boolean }
                  mtimeMs: { type: number }
        "400": { description: "contenido inválido o no es un archivo" }
        "403": { description: "no autorizado (origen/token) o archivo no editable" }
        "404": { description: "el archivo no existe" }
        "409":
          description: "el archivo cambió en disco (baseMtime no coincide); el borrador se conserva en cliente"
```

## C3 — Lectura existente (consumida por U1/U3/U7, sin cambios)

```yaml
openapi: 3.0.3
info:
  title: Viewer Read API (aidlc-viewer, existente)
  version: "1.0.0"
paths:
  /api/overview:
    get:
      summary: Resumen de workspace, intents y token (mismo origen)
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  root: { type: string }
                  project: { type: string }
                  space: { type: string }
                  exists: { type: boolean }
                  intents: {}
                  token: { type: string, nullable: true }
  /api/intent:
    get:
      summary: Detalle de un intent por nombre
      parameters:
        - { name: name, in: query, required: true, schema: { type: string } }
      responses:
        "200": { description: Detalle del intent }
        "404": { description: intent no encontrado }
  /api/stage:
    get:
      summary: Archivos de una etapa
      parameters:
        - { name: intent, in: query, required: true, schema: { type: string } }
        - { name: phase, in: query, required: true, schema: { type: string } }
        - { name: stage, in: query, required: true, schema: { type: string } }
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  files: { type: array, items: { type: string } }
        "404": { description: etapa no encontrada }
  /api/file:
    get:
      summary: Lee un archivo de texto
      parameters:
        - { name: path, in: query, required: true, schema: { type: string } }
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                required: [content, mtimeMs, editable]
                properties:
                  content: { type: string }
                  mtimeMs: { type: number }
                  editable: { type: boolean }
        "400": { description: "ruta no permitida, ausente o excede el tamaño" }
  /api/events:
    get:
      summary: Flujo SSE de cambios del workspace
      responses:
        "200":
          description: "text/event-stream; primer evento snapshot {type:'snapshot', approvals, notifications}, luego approval/decision/sync/notify"
          content:
            text/event-stream:
              schema:
                type: object
                properties:
                  type: { type: string, enum: [snapshot, approval, decision, sync, notify] }
```

## C4 — `POST /api/ai/analyze` (existente, consumido por U6 vía `AiAssistantComponent`)

Requiere `trustedLocal` o (`sameOrigin` + `x-viewer-token`). Responde SSE con eventos `start|delta|done|error|aborted`.

```yaml
openapi: 3.0.3
info:
  title: AI Analyze API (aidlc-viewer, existente)
  version: "1.0.0"
paths:
  /api/ai/analyze:
    post:
      summary: Preguntar/Resumir con texto del bloque (streaming SSE)
      parameters_extra:
        x-viewer-token: { in: header, required: false, description: "requerido salvo trustedLocal" }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [prompt]
              properties:
                prompt: { type: string, description: "instrucción/pregunta; el texto del bloque se incluye aquí o vía paths" }
                paths: { type: array, items: { type: string } }
                history: { type: array, items: { type: object } }
      responses:
        "200":
          description: "text/event-stream: {type:'start',provider,model,files} · {type:'delta',text} · {type:'done'} · {type:'error',error} · {type:'aborted'}"
          content:
            text/event-stream:
              schema:
                type: object
                properties:
                  type: { type: string, enum: [start, delta, done, error, aborted] }
        "400": { description: "JSON inválido / prompt vacío" }
        "403": { description: "no autorizado" }
```

## C5 — Modelos compartidos (shared-schema TypeScript)

```yaml
shared-schema:
  module: src/app/**/*.models.ts
  ownership:
    U1: [Section, Invariant, TaskItem]
    U3: [Draft]
    U4: [VersionInfo, ArtifactMeta, DiffResult, DiffHunk]
    U6: [AiAction]
  types:
    Section: { id: string, title: string, level: "H1".."H6", line: number }
    Invariant: { id: string, text: string, line: number, valid: boolean }
    TaskItem: { id: string, text: string, checked: boolean, line: number }
    Draft: { path: string, content: string, baseMtime: number }
    VersionInfo: { id: string, revision: string, commit: string, branch: string|null, message?: string, timestamp?: string }
    ArtifactMeta: { path: string, intent: string, branch: string|null, stage: string, unit: string|null }
    DiffResult: { id: string, baseVersion: string, targetVersion: string, hunks: DiffHunk[] }
    DiffHunk: { type: "add"|"remove"|"context", lines: string[] }
    AiAction: { id: string, kind: "ask"|"summarize", blockText: string, status: "idle"|"streaming"|"done"|"error" }
```

## Contract ownership rules

- La **Unit proveedora** posee el spec de su contrato y lo versiona; la consumidora lo respeta y no lo redefine.
- Los contratos existentes (C1, C3, C4) **no se modifican**; solo se consumen con su forma actual documentada.
- Cambios **solo aditivos**: se añaden campos/operaciones; los consumidores **ignoran campos desconocidos**.
- Cambios incompatibles (renombrar/quitar campos, cambiar tipos o códigos) requieren coordinación explícita y revisión de la Unit antes de integrar.
- Errores de las APIs HTTP nuevas (C2, C2b) usan RFC 9457 (`application/problem+json`); los endpoints existentes mantienen su forma actual.
- C2 y C2b confinan `path` a `aidlc/`; una ruta fuera de la raíz responde `400`.
- `DiffResult.baseVersion`/`targetVersion` referencian `VersionInfo.id`.

## Open questions

| Contract | Question | Blocks |
|----------|----------|--------|
| C2 | ¿El historial git cubre todos los artefactos bajo `aidlc/`? Si no, ¿se degrada con aviso? | U4 |
| C4 | El texto del bloque viaja en `prompt` (concatenado) o se referencia con `paths`; definir cuál usa U6. | U6 |
| C3 | `/api/events` envía `snapshot/approval/decision/sync/notify`; confirmar si el refresco de artefacto por ruta se deriva de `sync`/watcher. | U1, U7 |
