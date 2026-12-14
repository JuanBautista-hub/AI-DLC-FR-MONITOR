# Architecture Decisions — Visor `.md`

> ADRs con Contexto, Decisión, Consecuencias, Alternativas rechazadas e Implicaciones de seguridad.

## ADR-001: Nuevos componentes Angular dedicados sobre la app existente

- **Context:** El `DocumentViewer` monolítico actual mezcla render y edición; la iniciativa añade esquema, pestañas, edición dual, acciones y panel AI-DLC.
- **Decision:** Crear componentes Angular dedicados (OutlinePanel, ContentView, EditorPanel, ToolsPanel) que envuelven los servicios existentes.
- **Consequences:** (+) Alta cohesión y bajo acoplamiento; reutiliza IO existente. (−) Más piezas que mantener.
- **Alternatives Rejected:** Extender `DocumentViewer` con todo (menos piezas, pero un componente gigante difícil de testear).
- **Implicaciones de seguridad:** La separación permite aplicar sanitización en un único servicio de render; ningún componente UI interpreta HTML crudo.

## ADR-002: Servicios dedicados con signals para borrador y diff

- **Context:** El borrador de sesión y el diff necesitan estado propio, aislado del estado de datos.
- **Decision:** `ArtifactDraftService` (mapa por ruta) para borradores y `DiffEngine` para diffs; IO vía `ViewerDataService`.
- **Consequences:** (+) Dueño único del borrador; diff aislado. (−) Más servicios.
- **Alternatives Rejected:** Todo en `ViewerStateService` (mezcla datos, borrador y diff).
- **Implicaciones de seguridad:** El borrador es solo de sesión (memoria) y no se persiste; el guardado pasa por la ACL existente con 403 para protegidos.

## ADR-003: Cliente dedicado y componente de servidor para historial/metadatos

- **Context:** El diff necesita versiones y la rama Git, que ningún endpoint expone.
- **Decision:** `VersionHistoryClient` (Angular) consume un endpoint propio implementado por `ArtifactHistoryHandler` (servidor); no toca el motor `aidlc`.
- **Consequences:** (+) Aísla el contrato servidor/cliente. (−) Nuevo endpoint y contrato que mantener.
- **Alternatives Rejected:** Reutilizar `ViewerDataService` para el endpoint nuevo (mezcla ACL y versiones).
- **Implicaciones de seguridad:** `ArtifactHistoryHandler` valida la ruta contra *path traversal* (confinada a `aidlc/`), no expone rutas fuera de la raíz, y responde RFC 9457; el motor `aidlc` no se modifica.

## ADR-004: Dueño único del estado de vista vs dominio

- **Context:** Hay estado de UI (pestaña, filtros) y estado de dominio (borrador, diff, versiones).
- **Decision:** Los componentes UI poseen estado de vista local; los servicios poseen estado de dominio. `ViewerStateService` es la fuente del intent activo y `ViewerDataService` la ACL de IO.
- **Consequences:** (+) Fuente única por estado; testabilidad. (−) Disciplina de asignación.
- **Alternatives Rejected:** Store global único (acoplado, difícil de aislar).
- **Implicaciones de seguridad:** El estado de vista no persiste datos sensibles; los datos de archivo pasan por la ACL con control de rutas y RFC 9457.

## ADR-005: Parseo/validación de invariantes en un servicio reutilizable

- **Context:** Outline, acciones y render necesitan la regla de invariantes.
- **Decision:** `ArtifactAnalyzerService` centraliza encabezados, invariantes (validación de una sola línea) y tareas sobre el AST de `MarkdownRenderService`.
- **Consequences:** (+) Una sola regla; reutilización. (−) Dependencia del AST.
- **Alternatives Rejected:** Duplicar parseo por componente (regla repetida y divergente).
- **Implicaciones de seguridad:** El parseo opera sobre texto ya escapado/sanitizado; no ejecuta HTML ni interpreta atributos peligrosos.

## ADR-006: Refactorizar y reemplazar `DocumentViewerComponent`

- **Context:** `DocumentViewerComponent` ya renderiza Markdown (escapado) y hace edición con borrador y re-base 409; el nuevo diseño crea `MarkdownRenderService`, `ContentViewComponent`, `EditorPanelComponent` y `ArtifactDraftService`, lo que deja dos dueños potenciales del render y del borrador.
- **Decision:** El nuevo visor **reemplaza** a `DocumentViewerComponent` como único responsable del render y de la gestión de borradores: el render va a `MarkdownRenderService` + `ContentViewComponent` y el borrador/edición exclusivamente a `ArtifactDraftService` + `EditorPanelComponent`. `ContentViewComponent` conserva la **paridad funcional** (JSON, tablas TSV/CSV, imágenes, HTML en iframe sandbox, zoom 70–200 %, pantalla completa y marcador) usada por Pipeline y Aprobaciones, y activa pestañas/herramientas AI-DLC solo en artefactos `.md`. Las acciones por bloque/sección viven en `BlockActionsComponent`. `DocumentViewerComponent` se elimina; sus usos migran a `ContentViewComponent`.
- **Consequences:** (+) Dueño único del render y del borrador; sin doble propiedad. (−) Requiere migrar las vistas que hoy usan `DocumentViewerComponent`.
- **Alternatives Rejected:** Mantener `DocumentViewerComponent` en paralelo (doble dueño del render/borrador y divergencia de comportamiento).
- **Implicaciones de seguridad:** Un único punto de sanitización XSS (vista previa) y un único flujo de guardado con 403 para `memory.md`/`aidlc-state.md`/`audit/`; reduce el riesgo de que una vista antigua eluda la sanitización o el bloqueo.
