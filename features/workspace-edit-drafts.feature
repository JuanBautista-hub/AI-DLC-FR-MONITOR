# language: es
Característica: Edición dual de borradores de artefactos
  Como persona que mantiene un intent
  Quiero editar Markdown desde el workspace con recuperación segura
  Para guardar cambios sin perder borradores ni sobrescribir cambios concurrentes

  Escenario: AC2.3.1 abrir edición para Markdown editable
    Dado que el workspace dispone de una acción Editar de documento
    Cuando consulto la integración de edición del workspace
    Entonces ofrece el editor solo cuando el documento es Markdown editable

  Escenario: AC2.3.2 conservar lectura en documentos no editables
    Dado que el workspace conserva la vista de lectura
    Cuando consulto las condiciones de edición
    Entonces un documento protegido no monta el editor y mantiene la lectura

  Escenario: AC2.4.1 preservar borrador y versión al recibir conflicto
    Dado que el editor gestiona conflictos de versión
    Cuando consulto la recuperación de conflicto
    Entonces conserva el borrador y baseMtime sin reintento ni rebase automático

  Escenario: AC2.4.2 mantener borradores aislados por ruta durante la sesión
    Dado que el servicio es dueño de borradores de sesión
    Cuando consulto su almacenamiento
    Entonces mantiene borradores por ruta en memoria sin persistencia del navegador

  Escenario: AC2.4.3 guardar explícitamente y limpiar tras éxito
    Dado que el editor guarda a través del contrato C1
    Cuando consulto su operación de guardado
    Entonces envía baseMtime y limpia el borrador solo tras éxito

  Escenario: AC5.1.2 conservar cambios ante una respuesta 403
    Dado que el editor conserva errores de autorización
    Cuando consulto su manejo de 403
    Entonces mantiene el borrador y requiere refrescar permisos explícitamente
