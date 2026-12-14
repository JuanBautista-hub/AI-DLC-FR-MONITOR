# Frontend Components — u1-workspace-skeleton

> Unit `u1-workspace-skeleton` (kind `ui`). Jerarquía de componentes Angular, estado (signals), flujos de interacción e integración con la API real. Implementa US1.1, US2.1, US5.2 y la paridad de `DocumentViewer` (ADR-006).

## Jerarquía y montaje

```
AppShellComponent (existente; enruta y monta la vista)
└─ WorkspaceViewComponent (nueva vista del workspace, ruta dedicada p. ej. /workspace)
   ├─ WorkspaceToolbarComponent (Buscar existente; toggles Herramientas IA / Historial)
   ├─ OutlinePanelComponent (izquierda: índice H1–H6; solo .md)
   └─ ContentViewComponent (centro: Previa/Raw + paridad de formatos)
```

`WorkspaceViewComponent` se monta en una ruta nueva del shell (no depende de que `ViewerStateService` contenga un `path`). El `path` del artefacto llega como parámetro de la selección (route/inputs), resuelto desde el detalle de intent/etapa.

Servicios (sin DOM):

```
ViewerDataService (existente): getDocument(path) → { kind, content, mtimeMs, editable }
ViewerStateService (existente): intent/etapa activos, signals (no guarda path de documento)
MarkdownRenderService (nuevo): parser AST + sanitización → { html, ast }
ArtifactAnalyzerService (nuevo): headings(ast) → Section[]
```

## Props / estado

| Componente | Entradas (inputs) | Estado propio (signals) | Salidas (outputs) |
|------------|-------------------|-------------------------|-------------------|
| WorkspaceViewComponent | `intent`, `stage`, `path` (route/inputs) | `loading`, `error`, `state` | — |
| WorkspaceToolbarComponent | `viewMode` | — | `toggleTools()`, `toggleHistory()`, `search()` |
| OutlinePanelComponent | `sections: Section[]` | — | `jumpTo(section)` |
| ContentViewComponent | `content`, `kind: DocumentKind`, `path`, `editable` | `viewMode: 'preview'|'raw'` | `changeView(mode)` |
| MarkdownRenderService | — | caché por contenido | `render(md): {html, ast}` |
| ArtifactAnalyzerService | — | — | `headings(ast): Section[]` |

> `kind` es de tipo `DocumentKind` (ver `src/app/document/...`): valores reales `markdown | json | image | html | table | text | unknown` (`table` cubre TSV/CSV; **no** `tsv`/`csv`; `text` para texto plano). Se usa `kind`, no un `format` ad hoc.

## Paridad de formatos y controles

`ContentViewComponent` renderiza según `kind`:
- `markdown`: Previa (HTML sanitizado) / Raw (texto).
- `json`: vista estructura/resaltada.
- `table` (TSV/CSV): tabla.
- `image`: `<img src="/raw/<path>">`.
- `html`: iframe `src="/raw/<path>"` con `CSP sandbox` sin scripts.
- `text`/`unknown`: texto plano.

**Controles aplicables a TODOS los formatos (incluido `.md`)**: zoom 70–200 %, pantalla completa y marcador (`localStorage`). Esto iguala la paridad del `DocumentViewer` legacy (no se limita a no-`.md`).

## Flujos de interacción

- **Abrir**: `WorkspaceViewComponent` recibe `path` por route/inputs; `ViewerDataService.getDocument(path)` → `{kind, content, mtimeMs, editable}`. Para `image`/`html`, `content` llega vacío por diseño y `ContentViewComponent` usa `/raw/<path>` (no se trata como `empty-doc`). Para `markdown`, pasa `content` a `ContentViewComponent` (preview) y al `ArtifactAnalyzerService`.
- **Índice**: `ArtifactAnalyzerService` produce `Section[]` con clave estable (slug + nivel + ordinal); `OutlinePanelComponent` pinta con sangría por `level`; `jumpTo` desplaza al `id` del encabezado.
- **Previa/Raw** (`.md`): `ContentViewComponent` mantiene `viewMode` (signal, default `preview`).
- **Toolbar**: `Buscar` conserva el comportamiento existente del visor; si no hay búsqueda heredada, se marca no-op con tooltip. Toggles abren el panel derecho (contenido U7).

## Estados

- `empty`: sin artefacto.
- `loading`: cargando `getDocument`.
- `preview` / `raw`: contenido listo (`.md`).
- `partial`: contenido visible pero un refresco SSE falló; aviso, sin romper la vista.
- `error`: fallo de carga inicial (400/red). Un fallo de **refresco** desde `raw` pasa a `partial`, no a `error`.

## Integración con la API

| Acción | Endpoint | Forma |
|--------|----------|-------|
| Cargar texto/JSON/tabla | `GET /api/file?path=…` (vía `getDocument`) | `{content, mtimeMs, editable}`; `400` si ruta inválida/ausente/tamaño |
| Imagen/HTML | `GET /raw/<path>` | binario/imagen o HTML con `CSP sandbox` sin scripts |
| Intent/etapa | `GET /api/intent?name=…`, `GET /api/stage?intent&phase&stage` | resuelven contexto e `path` |
| Workspace | `GET /api/overview` | `{root, project, space, exists, intents, token}` |
| Refresco | `GET /api/events` (SSE) | evento de cambio de archivo (`change`) con su `path`; al afectar al abierto se recarga |

## Migración (ADR-006)

Migrar los usos de `DocumentViewer` en Pipeline (`src/app/pipeline/`), Aprobaciones (`src/app/approvals/`) y la ruta `/document` (`src/app/document/`) a `ContentViewComponent`. Criterio de retiro: las pruebas de paridad de esos usos (JSON/table/image/html/zoom/fullscreen/bookmark) pasan; entonces se elimina `DocumentViewer`.

## Trazabilidad

- US1.1 → `OutlinePanelComponent` + `ArtifactAnalyzerService` (AC1.1.1, AC1.1.2).
- US2.1 → `ContentViewComponent` (AC2.1.1).
- US5.2 → `MarkdownRenderService` (AC5.2.1).
