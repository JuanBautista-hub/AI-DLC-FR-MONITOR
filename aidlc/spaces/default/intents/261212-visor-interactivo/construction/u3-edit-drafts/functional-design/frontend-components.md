# Frontend Components — u3-edit-drafts

> Unit `u3-edit-drafts` (`ui`). Extiende `WorkspaceViewComponent`; la acción contextual por bloque es U5.

## Jerarquía y montaje

```text
WorkspaceViewComponent (U1, orquesta path/editable/draft)
├─ ContentViewComponent (U1, lectura/Raw/Previa segura)
└─ EditorPanelComponent (U3, edición dual + preview + save/conflict)
   └─ ArtifactDraftService (U3, dueño único del borrador en sesión)
ViewerDataService (existente, ACL HTTP GET/PUT; sin estado draft tras U3)
```

## Contratos de componentes

| Componente | Entradas | Estado | Salidas/dependencias |
|------------|----------|--------|----------------------|
| `WorkspaceViewComponent` | `path`, documento `{kind, content, mtimeMs, editable}` | `editorOpen`, path seleccionado y estado del modo | U3 implementa el control de documento `Editar` en la barra de herramientas; cuando `kind === 'markdown' && editable`, emite `openEditor({path, content, baseMtime: mtimeMs, editable})` y monta el editor. Mantiene el control oculto/deshabilitado para no editables y conserva drafts al cambiar path. |
| `EditorPanelComponent` | `path`, `content`, `baseMtime`, `editable`, opcional `focusTarget` | texto fuente del draft, dirty calculado, estado `editing/saving/conflict/error` | Se abre desde el control de documento de U3; U5 puede conectarle su acción Editar por bloque pasando la sección como `focusTarget`. Llama `ArtifactDraftService` para editar y `ViewerDataService.saveDocument` para guardar; emite cierre/recarga/copia. Tras 403 conserva el draft y editor; solo vuelve a habilitar Guardar después de una comprobación GET que confirme `editable=true`. |
| `ArtifactDraftService` | `path`, inicialización del documento | Map reactivo por path `{content, baseMtime, error}` en memoria root singleton | `getDraft`, `setDraft`, `setDraftError`, `clearDraft`; dueño exclusivo de drafts. |
| `ViewerDataService` (existente) | path y contenido/mtime para guardar | sin Map de borradores después de la migración | `getDocument` / `saveDocument`; sigue validando path, token y API Problem Details. |
| `BlockActionsComponent` (U5) | `editable` desde el artefacto | — | Oculta/deshabilita Editar por bloque cuando no es editable; U3 no implementa acciones por bloque. |

## Límite de ownership del borrador

El `ViewerDataService` actual contiene helpers privados `getDraft/setDraft/clearDraft`. U3 mueve ese Map y helpers a `ArtifactDraftService` antes de integrarlos en el editor y elimina la segunda fuente de verdad de la ACL. `ViewerDataService` mantiene intactos métodos HTTP; los consumidores del draft se migran al nuevo owner.

## Accesibilidad y seguridad

- Modo edición, Guardar, Copiar borrador y Recargar usan botones nativos con nombres accesibles, foco visible y activación por teclado.
- Los estados “Cambios sin guardar”, “Guardando”, “Conflicto” y el error 403 se anuncian con región `role=status`/`aria-live`; el 403 conserva el borrador y el usuario puede copiarlo aunque el GET posterior indique solo lectura.
- La Previa continúa con `MarkdownRenderService` seguro; el texto se trata como dato, sin `bypassSecurityTrustHtml`.
- En read-only, el editor no se monta; la razón de deshabilitación se ofrece por tooltip asociado accesiblemente.
