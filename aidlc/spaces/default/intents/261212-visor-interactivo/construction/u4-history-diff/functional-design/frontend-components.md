# Frontend Components — u4-history-diff

> Unit `u4-history-diff` (`service` + UI). Extiende la superficie central de `ContentViewComponent`; U7 es dueño del selector.
> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `functional-spec.md`, `contract-summary.md` C2/C2b/C5.

## Jerarquía y montaje

```text
ContentViewComponent (U1, extendido por U4)
├─ Pestañas Previa / Raw (U1)
└─ Pestaña Comparar Cambios (Diff) (U4)
   └─ DiffEngine (U4)
      └─ VersionHistoryClient (U4) → C2/C2b
ToolsPanelComponent (U7) → envía path/baseVersion/targetVersion
ArtifactHistoryHandler (U4, Express) → repositorio Git del workspace
```

## Contratos de componentes

| Componente | Entradas | Estado | Salidas/dependencias |
|---|---|---|---|
| `VersionHistoryClient` | `path`; para C2b, `path` + `revision` | Peticiones HTTP y errores Problem | Llama `/api/artifact/history` y `/api/artifact/content`; expone historial/contenido tipados; nunca adapta rutas en una ruta alternativa. |
| `DiffEngine` | Selecciones `{basePath, baseVersion}` y `{targetPath, targetVersion}` con sus historiales | estado de carga, hunks, error/empty/missing/truncated, `totalLines` | Valida cada revisión contra su propio historial; pide ambos contenidos completos a `VersionHistoryClient`; calcula diff total con `diff`, retorna hasta 1.000 líneas y marca salida parcial; no accede directamente a HTTP ni Git. |
| `ContentViewComponent` (U1/U4) | Path actual y selecciones base/objetivo explícitas de U7 | Pestaña activa y resultado Diff | Renderiza add/remove/context; cuando `truncated=true`, anuncia con región accesible el total y las 1.000 líneas visibles. Historial vacío, sin diferencias y artefacto ausente no rompen Previa/Raw. |
| `ArtifactHistoryHandler` | Query `path`; para C2b, `path` + `revision` por cada selección | Sin estado persistente | Valida cada path/revision, llama Git con argv seguros y responde contrato C2/C2b o RFC 9457. |
| `ToolsPanelComponent` (U7) | Intención/etapa y artefacto actual | selector de base/objetivo | Emite selección hacia ContentView; no pertenece a U4 ni se reimplementa aquí. |

## Estados UI

- `loading`: búsqueda de historial o contenidos de revisiones en progreso.
- `ready`: dos revisiones distintas y diff calculado.
- `empty`: archivo existe sin historial o las revisiones elegidas son iguales; mostrar motivo preciso.
- `missing`: el artefacto no existe en la etapa objetivo; avisar, mantener el resto de la vista activa.
- `error`: error RFC 9457 normalizado, texto seguro y opción de reintento explícito.
- `truncated`: resultado parcial identificado explícitamente; umbral y presentación quedan pendientes de la respuesta Q2.

## Accesibilidad

- Pestaña y selector son botones/selectores nativos con etiquetas accesibles, foco visible y teclado.
- Anunciar carga, historial vacío, errores y resultado con `role="status"`/`aria-live`; errores con `role="alert"`.
- Las altas y bajas se distinguen con texto además de color; mantener orden de lectura de líneas y no depender solo del color.

## Límite de ownership

U4 es dueño de `VersionHistoryClient`, `DiffEngine` y `ArtifactHistoryHandler`; la pestaña central es una extensión de U1. U7 conserva el ownership del panel derecho y del selector base/etapa, y entrega al DiffEngine ambos paths reales. C2/C2b siguen siendo contratos de U4 sin acceso al motor `aidlc`.
