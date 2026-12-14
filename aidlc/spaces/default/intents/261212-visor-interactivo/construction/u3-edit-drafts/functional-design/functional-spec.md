# Functional Spec — u3-edit-drafts

> Unit `u3-edit-drafts` (kind `ui`). Implementa US2.3, US2.4 y la parte de edición existente de US5.1: AC2.3.1, AC2.3.2, AC2.4.1–AC2.4.3 y AC5.1.2.
> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`.

## Alcance

Añadir edición dual para artefactos Markdown editables y un borrador por ruta en memoria de sesión. Guardar consume el `GET /api/file`/`PUT /api/file` existentes de `ViewerDataService`; U3 no cambia el servidor ni el motor `aidlc`. La acción `Editar` por bloque según `editable` pertenece a U5; U3 entrega estado `editable` al componente que la use.

## Contrato real C1 consumido

- `ViewerDataService.getDocument(path)` devuelve `DocumentView` con `kind`, `content`, `mtimeMs`, `editable`; la UI solo ofrece edición cuando `kind === 'markdown' && editable === true`.
- `ViewerDataService.saveDocument(path, content, baseMtime)` obtiene token `/api/overview`, luego hace `PUT /api/file?path=...` con `{content, baseMtime}` y `x-viewer-token`. Éxito devuelve `mtimeMs`; error se normaliza a `ViewerProblemError`.
- HTTP 403 para path no editable, 409 para baseMtime obsoleto; el servidor no ofrece operación `force`.
- El código actual de `ViewerDataService` contiene un Map de drafts preexistente. U3 trasladará esa custodia a `ArtifactDraftService` para respetar el ownership único de `components.md`; `ViewerDataService` queda como ACL/API.

## Flujos

### WF1 — Abrir edición dual

1. U1 carga un documento Markdown y proporciona `editable` y `mtimeMs`.
2. Si no es Markdown o `editable=false`, ocultar/deshabilitar `Editar (Modo dual)` y no montar el editor; mantener lectura y consultas. Para las rutas de sistema protegidas, no se abre editor incluso ante una inconsistencia del cliente.
3. Con `editable=true`, la persona pulsa el control de documento `Editar` de la barra de herramientas de `WorkspaceViewComponent`; U3 es dueño de ese control, que emite `openEditor({path, content, baseMtime, editable})` y abre `EditorPanelComponent` con foco en la fuente. Esto implementa el acceso de AC2.3.1.
4. `EditorPanelComponent` muestra fuente editable y una Previa segura basada en la misma fuente. La acción contextual `Editar` por bloque de AC3.1.1 sigue siendo propiedad de U5; U5 la conecta al mismo editor y puede solicitar foco en la sección seleccionada.
5. `ArtifactDraftService` devuelve el borrador existente por path o inicializa `{path, content, baseMtime, error:null}` desde el documento cargado.
6. El texto se actualiza en el borrador por path. `dirty` es `draft.content !== currentDocument.content`; aparece “Cambios sin guardar” cuando diverge.

### WF2 — Cambiar de artefacto / cerrar la vista

1. Cambiar path oculta el editor actual, pero el servicio singleton mantiene el borrador asociado al path anterior.
2. Al volver al path, se muestra el draft conservado; el contenido cargado desde disco mantiene su mtime actual y se compara con el borrador.
3. Minimizar/cerrar la vista sin cerrar la aplicación conserva borradores de esa sesión. F5/cerrar pestaña destruye el servicio y descarta todos los drafts; no hay restauración.

### WF3 — Guardar sin conflicto

1. Guardar solo está activo para Markdown editable y `dirty=true`.
2. Al pulsar Guardar, enviar `draft.content` y su `baseMtime` a `saveDocument`; no se manda al teclear.
3. Respuesta 200: reemplazar el estado base con el `mtimeMs` nuevo, limpiar el draft y el error; el estado “Cambios sin guardar” desaparece.

### WF4 — Resolver un conflicto 409

1. Respuesta 409: conservar `draft.content` y `draft.baseMtime`, mostrar estado conflict y no limpiar el editor.
2. Ofrecer “Copiar borrador” (Clipboard API; ante denegación, seleccionar el texto para copia manual) y “Recargar desde disco”.
3. Recargar desde disco solicita confirmación de que se reemplazará el draft local; solo tras confirmar se descarta el draft y se muestra el documento actual con mtime nuevo.
4. No hay escritura forzada ni reintento con mtime recién obtenido: requeriría un cambio al contrato C1 y ampliaría riesgo de sobreescritura.

### WF5 — 403, falta de token y otros errores

- Todo 403 se trata con la misma política porque C1 agrupa token/origen no autorizado y archivo no editable en ese código, sin garantizar un discriminador estable: conservar content y `baseMtime`, registrar el error y mantener el editor abierto; no afirmar que se guardó ni reintentar automáticamente.
- Ofrecer “Copiar borrador” y una comprobación explícita de permisos mediante `getDocument(path)`. Si GET devuelve `editable=false`, mostrar lectura y mantener el borrador disponible para copiar; si devuelve `editable=true`, volver a habilitar Guardar. El siguiente guardado explícito conserva el `baseMtime` original y `ViewerDataService` vuelve a obtener el token según C1; un cambio concurrente seguirá produciendo 409.
- Red, error de API u otros fallos no-conflicto: conservar draft, registrar el error y permitir reintentar con la versión base original o copiar el contenido.
- No exponer trazas internas ni secretos; mensajes usan el problema normalizado (`title/detail`) según C1.

## Máquina de estados del editor

| Estado | Significado | Transiciones |
|--------|-------------|--------------|
| `read-only` | `kind !== markdown` o `editable=false` | Al abrir Markdown editable → `editing`; al cambiar artefacto → `read-only`. |
| `editing-clean` | Draft existe y coincide con documento base | Cambio de texto → `editing-dirty`; Guardar deshabilitado. |
| `editing-dirty` | Draft distinto del documento cargado | Guardar → `saving`; cambiar path conserva draft; cancelar edición oculta el panel sin borrar. |
| `saving` | PUT C1 en curso | 200 → `editing-clean` y borrar draft; 409 → `conflict`; otro error → `save-error`. |
| `conflict` | 409; draft/baseMtime preservados | Copiar mantiene `conflict`; recargar confirmado elimina draft y va a `editing-clean` del contenido nuevo. |
| `save-error` | Fallo no-conflicto o 403 con draft conservado | Copiar → `save-error`; para 403, una comprobación explícita de permisos mantiene el editor y habilita Guardar solo si GET confirma `editable=true`; si confirma `false`, pasar a `read-only` conservando el draft; reintentar explícitamente → `saving`; cambiar path conserva estado por path. |

## Reglas de comportamiento

- **R1 / BR2.3**: usar el `editable` que devuelve GET y el `kind` del archivo; las rutas protegidas son solo lectura y el backend conserva su 403.
- **R2 / BR2.4**: un servicio root `ArtifactDraftService` es propietario único del Map por path y no escribe a storage del navegador.
- **R3 / BR2.5**: el guardado es explícito; C1 aporta token y baseMtime; 200 sincroniza mtime y limpia el draft.
- **R4 / BR2.6**: 409 conserva draft y ofrece copiar/recargar confirmado, nunca force-save.
- **R5 / BR5.1**: el cliente no altera restricciones de `PUT /api/file` ni crea endpoints.

## Vista ER (derivada)

```mermaid
erDiagram
  ArtifactDraftService ||--o{ Draft : conserva_por_sesion
  DocumentView ||--o| Draft : inicializa_por_path
  EditorPanelComponent ||--|| Draft : edita
```

Fallback textual: `ArtifactDraftService` mantiene cero o más `Draft`, indexados por path durante la sesión; el editor actualiza el draft y `ViewerDataService` carga/guarda la fuente C1.
