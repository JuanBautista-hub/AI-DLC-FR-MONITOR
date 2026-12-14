# Reglas de negocio — u3-edit-drafts

> Unit `u3-edit-drafts` (`ui`). Reglas de editabilidad, borrador de sesión y guardado optimista.
> Fuentes: US2.3/US2.4/US5.1 en `stories.md`, FR2.3/FR2.4/FR5.1 en `requirements.md`, `components.md`, contrato C1.

```yaml
rules:
  - id: BR2.3
    statement: Solo un documento Markdown que ViewerDataService marque `editable=true` puede abrirse en modo dual.
    category: authorization
    applies_to: EditorPanelComponent
    trigger: Abrir la acción de edición sobre el artefacto activo.
    logic: IF kind=markdown AND editable=true THEN el control Editar de la barra de herramientas de WorkspaceViewComponent abre EditorPanelComponent; ELSE se oculta o deshabilita con explicación y se conservan acciones de consulta. La acción Editar por bloque de AC3.1.1 pertenece a U5 y conecta el mismo editor con la sección como foco.
    violation_behaviour: Un intento de guardado no autorizado se rechaza por el backend con 403; la UI no afirma que el documento se guardó.
    source: FR2.3, FR5.1, AC2.3.1, AC2.3.2, AC5.1.2

  - id: BR2.4
    statement: El borrador vive solo en memoria de sesión y es el contenido que se envía al guardar.
    category: policy
    applies_to: ArtifactDraftService
    trigger: Abrir el editor, editar, cambiar artefacto o cerrar/minimizar la vista.
    logic: IF no existe borrador del path THEN inicializarlo con GET content y mtimeMs; IF se edita THEN guardar content y baseMtime por path; IF se abandona el artefacto o se oculta el editor THEN conservar; IF el proceso/página se recarga o cierra THEN no hay restauración.
    violation_behaviour: No se escribe autosave ni localStorage; un path nunca recibe el draft de otro path.
    source: FR2.4, AC2.4.2

  - id: BR2.5
    statement: Guardar solo se envía tras una acción explícita de la persona y utiliza baseMtime/token de C1.
    category: authorization
    applies_to: EditorPanelComponent
    trigger: Click en Guardar con un borrador dirty y artefacto editable.
    logic: IF dirty=true AND editable=true THEN ViewerDataService.saveDocument(path, content, baseMtime) obtiene token y ejecuta PUT /api/file con baseMtime; no hay autosave.
    violation_behaviour: Sin cambios se deshabilita Guardar; al éxito 200, actualizar mtime y borrar el borrador.
    source: FR2.4, FR5.1, AC2.4.3

  - id: BR2.6
    statement: Un conflicto de versión nunca sobrescribe silenciosamente el archivo ni pierde el borrador.
    category: constraint
    applies_to: EditorPanelComponent
    trigger: PUT /api/file responde 409.
    logic: IF response.status=409 THEN mantener content y baseMtime, entrar en estado conflict y ofrecer copiar borrador o recargar desde disco con confirmación explícita.
    violation_behaviour: No reintentar con una baseMtime nueva ni forzar escritura; copiar es recuperación manual, recargar descarta el borrador únicamente tras la elección explícita.
    source: FR2.4, AC2.4.1

  - id: BR5.1
    statement: La UI consume la política existente de `PUT /api/file` y nunca amplía el conjunto editable.
    category: authorization
    applies_to: ViewerDataService / EditorPanelComponent
    trigger: Carga o intento de guardar un Markdown del intent.
    logic: IF path está bajo audit/ o es memory.md/aidlc-state.md THEN GET marca editable=false y PUT conserva el 403 del backend; ELSE la editabilidad inicial proviene del campo `editable` de GET /api/file. Como C1 también usa 403 para token/origen no autorizado sin un discriminador estable, todo 403 al guardar conserva draft y baseMtime, mantiene el editor y muestra error; solo una comprobación GET explícita que confirme editable=true habilita un nuevo guardado explícito, que vuelve a obtener el token. Si GET confirma false, pasar a lectura y conservar el draft para copiar.
    violation_behaviour: No duplicar ni debilitar la autorización del servidor en un endpoint nuevo; no borrar el draft ni reintentar automáticamente tras 403.
    source: FR5.1, AC5.1.2
```

## Resumen de reglas

| Regla | Resultado |
|-------|-----------|
| BR2.3 | Modo dual solo para Markdown editable; consultas siguen disponibles en lectura. |
| BR2.4 | Borradores por path en el servicio singleton de sesión; sin autosave ni restauración tras F5. |
| BR2.5 | Guardado explícito con token/baseMtime del contrato C1; éxito limpia el draft. |
| BR2.6 | 409 conserva borrador; permite copiar o recargar tras elección; no hay force-save. |
| BR5.1 | GET `editable` y PUT 403 del backend siguen siendo la autoridad de edición. |
