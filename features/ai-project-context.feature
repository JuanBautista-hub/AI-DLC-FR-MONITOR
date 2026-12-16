# language: es
@ai-project-context
Característica: Contexto del proyecto para el asistente
  El usuario controla qué contexto se envía al proveedor y puede verificar sus fuentes.

  Escenario: La búsqueda requiere activación explícita por proyecto
    Dado un proyecto con el contexto automático desactivado
    Cuando envío una consulta sin activarlo
    Entonces no se envían fuentes automáticas
    Cuando acepto el aviso sobre el envío de fragmentos y activo el contexto
    Entonces las consultas pueden utilizar fuentes del proyecto abierto

  Escenario: El cambio de proyecto aísla historial y consentimiento
    Dado un proyecto con contexto activado y una conversación previa
    Cuando cambio a otro proyecto y envío una consulta
    Entonces no se envían la conversación ni el contexto del proyecto anterior
    Y la activación del proyecto anterior no se aplica al nuevo

  Escenario: Las fuentes reflejan los documentos enviados
    Dado un intent activo y un intent distinto con documentos coincidentes
    Cuando consulto con contexto automático activado y un adjunto coincidente
    Entonces solo se envían fuentes elegibles y sin duplicados
    Y la respuesta muestra sus rutas y su origen real

  Escenario: Una acción sobre un bloque conserva su alcance
    Dado un bloque seleccionado y contexto automático activado
    Cuando solicito una respuesta exclusiva sobre el bloque
    Entonces no se envían adjuntos ni fuentes automáticas

  Escenario: La búsqueda respeta límites y exclusiones
    Dado un conjunto de documentos que supera los límites de búsqueda
    Cuando se buscan fragmentos relevantes
    Entonces se examinan como máximo 200 candidatos y se envían como máximo 5 fragmentos de 2000 caracteres
    Y no se leen rutas ocultas, credenciales ni enlaces simbólicos

  Escenario: Una fuente desaparecida no impide responder
    Dado un documento elegible que desaparece durante la búsqueda
    Cuando envío una consulta contextual
    Entonces se omite el documento y la respuesta continúa progresivamente
    Y los diagnósticos no contienen preguntas, fragmentos ni credenciales
