# Components — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `requirements.md`, `stories.md`, `architecture.md`, `component-inventory.md`, `team-practices.md`.
> **DocumentViewerComponent se reemplaza**: su render pasa a `MarkdownRenderService` + `ContentViewComponent` y su edición/borrador a `EditorPanelComponent` + `ArtifactDraftService`. `ContentViewComponent` conserva la paridad funcional de `DocumentViewerComponent`.

```yaml
components:
  - name: OutlinePanelComponent
    summary: Panel izquierdo con índice jerárquico, contador de invariantes y filtros.
    behaviour: >
      Renderiza el índice H1–H6, el total de invariantes y los filtros. Salta a la sección elegida.
    responsibilities:
      - Presentar índice, contadores y filtros
      - Emitir el salto a sección
    depends_on:
      - component: ArtifactAnalyzerService
        interaction: Obtiene encabezados, invariantes y tareas
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: ArtifactAnalyzerService
    summary: Deriva encabezados, invariantes y tareas del contenido `.md`.
    behaviour: >
      Extrae encabezados H1–H6, invariantes y tareas. Valida invariantes con la regla de una sola
      línea `<!-- INVARIANT: <texto no vacío> -->`, cerrada; reporta válidas/inválidas con línea y motivo.
    responsibilities:
      - Parsear encabezados/invariantes/tareas
      - Validar invariantes
    depends_on:
      - component: MarkdownRenderService
        interaction: Usa el AST del render
        style: sync
    dependents:
      - component: OutlinePanelComponent
        interaction: Consume el índice y contadores
      - component: BlockActionsComponent
        interaction: Verificación de invariantes
    external_dependencies: []
    entities:
      - name: Section
        identifier: id
        attributes: [id, title, level, line]
      - name: Invariant
        identifier: id
        attributes: [id, text, line, valid]
      - name: TaskItem
        identifier: id
        attributes: [id, text, checked, line]

  - name: MarkdownRenderService
    summary: Render Markdown seguro con librería (AST) y sanitización XSS.
    behaviour: >
      Convierte Markdown a HTML seguro; sanitiza el HTML resultante y no ejecuta HTML del documento.
    responsibilities:
      - Render seguro y AST
    depends_on: []
    dependents:
      - component: ArtifactAnalyzerService
        interaction: AST para encabezados
      - component: ContentViewComponent
        interaction: Render de la vista previa
    external_dependencies:
      - name: Librería Markdown (AST) — paquete npm
        kind: other
        purpose: Parseo y render con sanitización
    entities: []

  - name: ContentViewComponent
    summary: Presenta el documento con paridad funcional de DocumentViewer (Markdown y otros formatos).
    behaviour: >
      Mantiene las capacidades preexistentes usadas por Pipeline y Aprobaciones: render de JSON, tablas
      (TSV/CSV), imágenes, HTML en iframe sandbox, zoom 70–200%, pantalla completa y marcador (bookmark).
      Para artefactos `.md` activa además las pestañas Previa/Raw/Diff y las herramientas AI-DLC entregadas por
      BlockActions/ToolsPanel; para otros formatos muestra solo su vista con zoom/pantalla/marcador.
    responsibilities:
      - Renderizar todos los formatos preexistentes y los controles de visualización
      - Activar pestañas y herramientas AI-DLC solo en `.md`
    depends_on:
      - component: MarkdownRenderService
        interaction: Render de Markdown
        style: sync
      - component: DiffEngine
        interaction: Diff para Comparar Cambios
        style: sync
      - component: BlockActionsComponent
        interaction: Acciones por bloque/sección en `.md`
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: BlockActionsComponent
    summary: Superficie de acciones por bloque/sección (4 acciones + plantillas) y acciones de sección del panel.
    behaviour: >
      Ofrece Editar, Preguntar IA, Resumir y Verificar Invariantes por bloque; la inserción de plantillas
      (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`) solo dentro de Editar; y las acciones
      de sección del panel (saltar al encabezado, aplicar filtros, abrir una de las 4 acciones).
    responsibilities:
      - Acciones por bloque/sección (US3.1)
      - Inserción de plantillas vía Editar (US3.4)
      - Acciones de sección del panel: salto/filtro/4 acciones (US4.4)
    depends_on:
      - component: AiActionsService
        interaction: Preguntar IA / Resumir
        style: sync
      - component: EditorPanelComponent
        interaction: Editar / insertar plantilla
        style: sync
      - component: ArtifactAnalyzerService
        interaction: Verificar invariantes
        style: sync
    dependents:
      - component: ContentViewComponent
        interaction: Renderiza acciones por bloque
      - component: ToolsPanelComponent
        interaction: Acciones de sección del panel
    external_dependencies: []
    entities: []

  - name: DiffEngine
    summary: Calcula diferencias entre versiones/etapas.
    behaviour: >
      Produce altas/bajas; gestiona "sin versión previa", "sin diferencias", "diff truncado" y "artefacto ausente".
      Recibe la base/etapa seleccionada desde ToolsPanel.
    responsibilities:
      - Calcular diff
    depends_on:
      - component: VersionHistoryClient
        interaction: Obtiene las versiones a comparar
        style: sync
    dependents:
      - component: ContentViewComponent
        interaction: Muestra el diff
      - component: ToolsPanelComponent
        interaction: Recibe base/etapa del selector
    external_dependencies:
      - name: Librería de diff — paquete npm
        kind: other
        purpose: Cálculo de diferencias
    entities:
      - name: DiffResult
        identifier: id
        attributes: [id, baseVersion, targetVersion, hunks]
        references:
          - entity: VersionInfo
            owned_by: ArtifactHistoryHandler
            relationship: un DiffResult compara dos VersionInfo

  - name: VersionHistoryClient
    summary: Cliente Angular del endpoint de historial/metadatos.
    behaviour: >
      Llama al endpoint interno de `ArtifactHistoryHandler` y entrega versiones/metadatos al frontend.
    responsibilities:
      - Consumir el endpoint de historial/metadatos
    depends_on:
      - component: ArtifactHistoryHandler
        interaction: Endpoint de historial/metadatos (HTTP)
        style: sync
    dependents:
      - component: DiffEngine
        interaction: Versiones para comparar
      - component: ToolsPanelComponent
        interaction: Metadatos y selector de etapa
    external_dependencies: []
    entities: []

  - name: ArtifactHistoryHandler
    summary: Componente de servidor que posee el endpoint de historial de versiones y rama Git.
    behaviour: >
      Atiende el endpoint de historial/metadatos; devuelve versiones y `branch` (o `null`), confina las
      rutas a `aidlc/` (anti path traversal) y responde errores RFC 9457.
    responsibilities:
      - Poseer el endpoint de historial/metadatos
      - Confinar rutas a `aidlc/` y emitir RFC 9457
    depends_on: []
    dependents:
      - component: VersionHistoryClient
        interaction: Lo consume por HTTP
    external_dependencies:
      - name: Repositorio Git del workspace
        kind: other
        purpose: Leer versiones y rama
    entities:
      - name: VersionInfo
        identifier: id
        attributes: [id, revision, commit, branch]
      - name: ArtifactMeta
        identifier: path
        attributes: [path, intent, branch, stage, unit]

  - name: EditorPanelComponent
    summary: Edición dual (editar + previsualizar) y guardado.
    behaviour: >
      Solo en artefactos editables. Guarda con `mtime`/token; conflicto 409 conserva el borrador y ofrece
      recargar/forzar(copiar). En no editables, no permite editar.
    responsibilities:
      - Edición dual y guardado
    depends_on:
      - component: ArtifactDraftService
        interaction: Borrador en sesión (dueño exclusivo)
        style: sync
      - component: ViewerDataService
        interaction: Lectura/guardado del archivo
        style: sync
    dependents:
      - component: BlockActionsComponent
        interaction: Abre el editor/inserción de plantilla
    external_dependencies: []
    entities: []

  - name: ArtifactDraftService
    summary: Borradores en memoria por ruta (signals) — dueño exclusivo del borrador.
    behaviour: >
      Mapa por ruta con borrador y baseMtime; sobrevive a cambiar de artefacto/cerrar la vista en la
      sesión; no persiste tras F5/cerrar pestaña.
    responsibilities:
      - Custodiar borradores de la sesión
    depends_on: []
    dependents:
      - component: EditorPanelComponent
        interaction: Restaurar/descartar borrador
    external_dependencies: []
    entities:
      - name: Draft
        identifier: path
        attributes: [path, content, baseMtime]

  - name: ToolsPanelComponent
    summary: Panel derecho con vinculación, selector histórico/etapa, acciones de sección y acciones rápidas de IA.
    behaviour: >
      Muestra intent, branch (o null), etapa y unidad; el selector envía base/etapa a DiffEngine; delega
      las acciones de sección a BlockActionsComponent; ofrece acciones rápidas al Asistente IA (US4.3).
    responsibilities:
      - Vinculación y selector de comparación
      - Acciones de sección (delega en BlockActions)
      - Acciones rápidas al Asistente IA (US4.3)
    depends_on:
      - component: VersionHistoryClient
        interaction: Metadatos y versiones
        style: sync
      - component: DiffEngine
        interaction: Envía base/etapa seleccionada para el diff
        style: sync
      - component: BlockActionsComponent
        interaction: Acciones de sección del panel
        style: sync
      - component: AiActionsService
        interaction: Acciones rápidas al Asistente IA (US4.3)
        style: sync
      - component: ViewerStateService
        interaction: Intent activo (fuente única de estado de vista)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: AiActionsService
    summary: Preguntar IA y Resumir con el texto del bloque.
    behaviour: >
      Envía el texto del bloque al Asistente IA interno; maneja streaming, error y "IA no configurada".
    responsibilities:
      - Orquestar acciones de IA
    depends_on:
      - component: AiAssistantComponent
        interaction: Envía la consulta al asistente flotante interno
        style: sync
    dependents:
      - component: BlockActionsComponent
        interaction: Inicia acciones de IA por bloque
      - component: ToolsPanelComponent
        interaction: Inicia acciones de IA del panel
    external_dependencies: []
    entities:
      - name: AiAction
        identifier: id
        attributes: [id, kind, blockText, status]

  - name: AiAssistantComponent
    summary: Asistente IA flotante existente (componente interno de aidlc-viewer).
    behaviour: >
      Recibe consultas y responde en streaming; es parte del propio `aidlc-viewer`, no una dependencia externa.
    responsibilities:
      - Proveer el asistente flotante y su streaming
    depends_on: []
    dependents:
      - component: AiActionsService
        interaction: Lo invoca
    external_dependencies: []
    entities: []

  - name: ViewerDataService
    summary: Servicio existente (ACL) de lectura/escritura de archivos.
    behaviour: >
      Adapta `/api/file`, `/api/stage`, `/api/intent`, `/api/events`; errores RFC 9457.
    responsibilities:
      - IO existente
    depends_on: []
    dependents:
      - component: EditorPanelComponent
        interaction: Lectura/guardado
      - component: ViewerStateService
        interaction: Carga de intents
    external_dependencies: []
    entities: []

  - name: ViewerStateService
    summary: Servicio existente de estado de la vista (signals).
    behaviour: >
      Estado de vista e intent activo; refresco por SSE.
    responsibilities:
      - Estado de vista e intent activo
    depends_on:
      - component: ViewerDataService
        interaction: Carga de datos
        style: sync
    dependents:
      - component: ToolsPanelComponent
        interaction: Intent activo
    external_dependencies: []
    entities: []
```

## Component Diagram

```mermaid
graph TD
  Outline[OutlinePanelComponent] --> Analyzer[ArtifactAnalyzerService]
  Analyzer --> Render[MarkdownRenderService]
  Content[ContentViewComponent] --> Render
  Content --> Diff[DiffEngine]
  Content --> Block[BlockActionsComponent]
  Block --> Analyzer
  Block --> Ai[AiActionsService]
  Block --> Editor[EditorPanelComponent]
  Diff --> History[VersionHistoryClient]
  History --> Handler[ArtifactHistoryHandler]
  Editor --> Draft[ArtifactDraftService]
  Editor --> Data[ViewerDataService]
  Tools[ToolsPanelComponent] --> History
  Tools --> Diff
  Tools --> Block
  Tools --> Ai
  Tools --> State[ViewerStateService]
  Ai --> Assistant[AiAssistantComponent]
  State --> Data
```

<!-- Text fallback: OutlinePanel → ArtifactAnalyzer → MarkdownRender; ContentView → MarkdownRender, DiffEngine y BlockActions; BlockActions → ArtifactAnalyzer, AiActionsService y EditorPanel; DiffEngine → VersionHistoryClient → ArtifactHistoryHandler; EditorPanel → ArtifactDraftService y ViewerDataService; ToolsPanel → VersionHistoryClient, DiffEngine, BlockActions y ViewerStateService; AiActionsService → AiAssistantComponent; ViewerStateService → ViewerDataService. DocumentViewer reemplazado. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|-----------|---------|-----------|-----------|----------------|
| OutlinePanelComponent | Índice, contadores, filtros | ArtifactAnalyzerService | — | — |
| ArtifactAnalyzerService | Encabezados/invariantes/tareas | MarkdownRenderService | OutlinePanelComponent, BlockActionsComponent | Section, Invariant, TaskItem |
| MarkdownRenderService | Render seguro (AST, XSS) | — | ArtifactAnalyzerService, ContentViewComponent | — |
| ContentViewComponent | Todos los formatos + controles (paridad) | MarkdownRenderService, DiffEngine, BlockActionsComponent | — | — |
| BlockActionsComponent | Acciones por bloque/sección + plantillas | AiActionsService, EditorPanelComponent, ArtifactAnalyzerService | ContentViewComponent, ToolsPanelComponent | — |
| DiffEngine | Cálculo de diff | VersionHistoryClient | ContentViewComponent, ToolsPanelComponent | DiffResult |
| VersionHistoryClient | Cliente del endpoint de historial | ArtifactHistoryHandler | DiffEngine, ToolsPanelComponent | — |
| ArtifactHistoryHandler | Endpoint de historial (servidor) | — | VersionHistoryClient | VersionInfo, ArtifactMeta |
| EditorPanelComponent | Edición dual y guardado | ArtifactDraftService, ViewerDataService | BlockActionsComponent | — |
| ArtifactDraftService | Borradores (dueño exclusivo) | — | EditorPanelComponent | Draft |
| ToolsPanelComponent | Vinculación, selector, acciones de sección y acciones de IA | VersionHistoryClient, DiffEngine, BlockActionsComponent, AiActionsService, ViewerStateService | — | — |
| AiActionsService | Preguntar/Resumir | AiAssistantComponent | BlockActionsComponent, ToolsPanelComponent | AiAction |
| AiAssistantComponent | Asistente IA flotante interno | — | AiActionsService | — |
| ViewerDataService | IO existente (ACL) | — | EditorPanelComponent, ViewerStateService | — |
| ViewerStateService | Estado de vista e intent activo | ViewerDataService | ToolsPanelComponent | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|--------|------------------|-----------|------------|------------|
| Section | ArtifactAnalyzerService | id | id, title, level, line | — |
| Invariant | ArtifactAnalyzerService | id | id, text, line, valid | — |
| TaskItem | ArtifactAnalyzerService | id | id, text, checked, line | — |
| Draft | ArtifactDraftService | path | path, content, baseMtime | — |
| DiffResult | DiffEngine | id | id, baseVersion, targetVersion, hunks | VersionInfo (ArtifactHistoryHandler) |
| VersionInfo | ArtifactHistoryHandler | id | id, revision, commit, branch | — |
| ArtifactMeta | ArtifactHistoryHandler | path | path, intent, branch, stage, unit | — |
| AiAction | AiActionsService | id | id, kind, blockText, status | — |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|-----------|-----------|------|---------|
| MarkdownRenderService | Librería Markdown (AST) — paquete npm | other | Parseo y render |
| DiffEngine | Librería de diff — paquete npm | other | Cálculo de diferencias |
| ArtifactHistoryHandler | Repositorio Git del workspace | other | Leer versiones y rama |

## Rationale

| Component | Why a separate building block |
|-----------|-------------------------------|
| OutlinePanelComponent | Navegación/índice y filtros |
| ArtifactAnalyzerService | Parseo/validación reutilizable; regla de invariantes única |
| MarkdownRenderService | Encapsula librería y sanitización (seguridad) |
| ContentViewComponent | Presentación de todos los formatos + controles; paridad con DocumentViewer |
| BlockActionsComponent | Superficie única de acciones por bloque/sección (US3.1, US3.4, US4.4) |
| DiffEngine | Lógica de diff aislada |
| VersionHistoryClient | Cliente del endpoint |
| ArtifactHistoryHandler | Pieza de servidor dueña del endpoint, confinamiento de rutas y RFC 9457 |
| EditorPanelComponent | Edición/guardado |
| ArtifactDraftService | Único dueño del borrador de sesión |
| ToolsPanelComponent | Panel AI-DLC |
| AiActionsService | Orquestación de IA |
| AiAssistantComponent | Asistente flotante interno con streaming |
| ViewerDataService / ViewerStateService | Existentes; IO y estado de vista |
