# Functional Spec — u1-workspace-skeleton

> Unit: `u1-workspace-skeleton` (kind `ui`). Walking skeleton del visor. Implementa US1.1, US2.1, US5.2 (AC1.1.1, AC1.1.2, AC2.1.1, AC5.2.1) y la paridad/migración de `DocumentViewer` (ADR-006).
> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`, y el código real de `src/app/` (`intents/services/viewer-data.service.ts`, `viewer-state.service.ts`, `document/document-viewer/`) y `server/` (`routes/workspace-routes.ts`, `routes/routes.ts`).

## Alcance

Cargar un artefacto `.md` real, renderizarlo de forma segura, mostrar el índice H1–H6 con salto a sección y alternar Vista Previa/Raw. Es el slice mínimo de extremo a extremo: UI → rutas HTTP existentes (`GET /api/file`, `GET /raw/<path>`) → render → disco. En `.md` es solo lectura en U1. Además, `ContentViewComponent` conserva la paridad de `DocumentViewer` para los formatos no Markdown.

## Contrato real que consume U1

- `ViewerDataService.getDocument(path)` (método existente; **no** `getFile`) devuelve `{ kind, content, mtimeMs, editable }`. Para `kind: 'image' | 'html'` devuelve `content: ''` por diseño: el contenido binario/HTML se sirve por `GET /raw/<path>`.
- El `path` del artefacto lo aporta la selección de intent/etapa (detalle del intent desde `GET /api/intent?name=…` y `GET /api/stage?intent&phase&stage`); `ViewerStateService` mantiene el intent/etapa activos, no el `path` del documento. La ruta del workspace la entrega `GET /api/overview` (`root`, `project`, `space`).
- `kind` proviene de `DocumentKind`: `markdown | json | image | html | table | text | unknown` (`table` cubre TSV/CSV).

## Flujos

### WF1 — Abrir un artefacto

1. El usuario elige un artefacto desde el contexto de intent/etapa (servicios existentes `ViewerStateService` + `ViewerDataService`).
2. Se resuelve el `path` del artefacto a partir del detalle del intent/etapa (`GET /api/intent`, `GET /api/stage`).
3. `ViewerDataService.getDocument(path)` → `{ kind, content, mtimeMs, editable }`.
4. Según `kind`:
   - `markdown`: `content` va a `MarkdownRenderService` (AST) y a `ArtifactAnalyzerService` (encabezados).
   - `image`/`html`: se usa `GET /raw/<path>` (CSP sandbox sin scripts para HTML); `content` llega vacío por diseño.
   - `json`/`tsv`/`csv`: se renderiza en `ContentViewComponent` según formato.
5. `ContentViewComponent` muestra la Vista Previa (por defecto en `.md`); `OutlinePanelComponent` muestra el índice (solo `.md`).
6. Si `getDocument` falla (`400`/red), estado `error` claro sin romper la vista.

### WF2 — Navegar por el índice (solo `.md`)

1. `ArtifactAnalyzerService` extrae encabezados H1–H6 en orden, con nivel y una **clave estable** (slug del texto + nivel + ordinal para duplicados).
2. `OutlinePanelComponent` los lista de forma plana con sangría según el nivel.
3. Al pulsar un encabezado, el contenido hace scroll al elemento cuyo `id` es esa clave estable (el renderer asigna ese `id` al encabezado).
4. Sin encabezados → estado vacío claro.

### WF3 — Alternar Previa/Raw (solo `.md`)

1. Pestañas `Vista Previa` y `Código Fuente (Raw)`; por defecto Previa.
2. `Raw` muestra el texto fuente; `Vista Previa` el render sanitizado.
3. El modo vive en memoria (signal) por artefacto; no persiste tras `F5`.
4. Un error de carga ocurrido en `raw` lleva igualmente a `error`.

### WF4 — Render seguro (`.md`)

1. `MarkdownRenderService` convierte Markdown a HTML vía AST.
2. El HTML se sanitiza; el HTML crudo del documento **no se ejecuta**.
3. La Vista Previa presenta solo el HTML sanitizado.

### WF5 — Paridad de formatos no Markdown (ADR-006)

`ContentViewComponent` (o el visor interno que reutilice) conserva:
- **JSON**: resaltado/estructura legible.
- **TSV/CSV**: tabla.
- **Imágenes**: `<img>` servido por `GET /raw/<path>`.
- **HTML**: iframe con `CSP sandbox` sin `allow-scripts` (igual que `/raw`).
- **Controles**: zoom 70–200 %, pantalla completa y marcador (`localStorage`) aplican a todos los formatos (incluido `.md`), no solo a no-`.md`.
- **Migración**: los usos de `DocumentViewer` en Pipeline (`src/app/pipeline/`), Aprobaciones (`src/app/approvals/`) y la ruta `/document` (`src/app/document/`) se migran a `ContentViewComponent`. Criterio de retiro: las pruebas de paridad de esos usos (JSON/TSV/CSV/imágenes/HTML/zoom/fullscreen/bookmark) pasan; entonces se elimina `DocumentViewer`.

## Máquina de estados (vista del artefacto)

| Estado | Descripción | Transiciones |
|--------|-------------|--------------|
| `empty` | Sin artefacto seleccionado | `load` → `loading` |
| `loading` | Cargando (`getDocument`) | éxito → `preview`; vacío → `empty-doc`; error → `error` |
| `empty-doc` | Documento sin contenido (solo `kind` de texto; **no** image/html, que usan `/raw`) | `load` → `loading` |
| `preview` | Vista Previa | `raw` → `raw`; `load` → `loading`; error de refresco → `partial` |
| `raw` | Texto fuente | `preview` → `preview`; `load` → `loading`; error de refresco → `partial` |
| `partial` | Contenido cargado con error de refresco (SSE) | `load` → `loading` |
| `error` | Error de carga | `load` → `loading` |

## Refresco (SSE)

`GET /api/events` entrega eventos del workspace; el evento de **cambio de archivo** (`change`) con su `path` dispara la recarga. Cuando afecta al `path` abierto, se recarga el documento (`getDocument`) sin perder el modo de vista; si la recarga falla, se pasa a `partial` con aviso (no se rompe la vista). Un fallo de refresco ocurrido en `raw` también pasa a `partial`, no a `error`.

## Reglas de comportamiento (derivadas de los AC)

- **R1**: `.md` con encabezados H1–H6 → índice jerárquico y salto (AC1.1.1).
- **R2**: `.md` sin encabezados → estado vacío claro (AC1.1.2).
- **R3**: `Raw`/`Vista Previa` alternan texto fuente/render (AC2.1.1).
- **R4**: HTML crudo del documento se sanitiza y no se ejecuta (AC5.2.1).
- **R5**: modo de vista en memoria por artefacto; no persiste tras recargar.

## Toolbar / Buscar

- `Buscar` se conserva con su comportamiento existente (filtro/posicionamiento en el contenido abierto cuando exista; si no hay implementación heredada, se marca como no-op con tooltip "no disponible en esta versión"). Los toggles `Herramientas IA` / `Historial` abren el panel derecho (contenido U7).

## Vista ER (derivada)

No aplica: Unit de UI sin entidades persistidas propias. Consume `{ kind, content, mtimeMs, editable }` y `/raw`.
