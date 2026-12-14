# Diseño funcional — U6: acciones de IA

## Alcance y fuentes

`unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` y `contract-summary.md` asignan a U6 la integración de acciones de bloque con el asistente existente y el contrato C4. U5 entrega una intención local con `kind`, `path` y `blockText`; U7 aporta los controles de acciones rápidas.

## Flujos

**Preguntar IA — AC3.2.1.** Al recibir una intención `ask`, abrir el asistente con la instantánea del bloque y permitir que la persona escriba su pregunta. Al enviar, construir `prompt` con la pregunta y el texto del bloque delimitado como contexto; no enviar la ruta en `paths` ni recuperar el documento completo. La ruta identifica el origen en la interfaz. Si cambia el documento después de seleccionar, la instantánea de esa petición sigue siendo inmutable.

**Resumir — AC3.2.1.** Al recibir `summarize`, abrir el asistente y enviar una instrucción de resumen con la instantánea de bloque en `prompt`. Las solicitudes usan `POST /api/ai/analyze` y el mecanismo de token/same-origin existente; no modifican C4 ni incluyen `paths` de un bloque. Una solicitud se identifica para que su respuesta no se atribuya a una selección posterior.

**Respuesta.** Mostrar los eventos `delta` progresivamente. Un `done` termina la respuesta; un `error`, una respuesta HTTP fallida, un stream cerrado sin `done` o la cancelación deja un estado explícito y permite volver a intentar. No mostrar una respuesta interrumpida como completa. No hacer una segunda petición mientras la primera está activa.

**Acciones rápidas — AC4.3.1.** U6 expone una entrada para que el anfitrión abra el asistente con una consulta rápida; U7 posee los controles del panel. Abrir una consulta no envía el documento ni envía la petición sin activación explícita de la persona.

## Aislamiento y ciclo de vida

- Para acciones de bloque, el cuerpo C4 es `{ prompt, paths: [], history: [], provider, model, baseUrl }`; el token se conserva en la cabecera existente. El bloque vive exclusivamente en `prompt`. Los documentos seleccionados y el historial previo de la conversación general permanecen en memoria para la conversación general y no se adjuntan a esta petición. Verificar con selección e historial previos no vacíos.
- `AiActionsService` identifica la acción y mantiene la instantánea. El shell escucha la solicitud, abre el flotante existente y entrega una intención pendiente a la misma instancia diferida de `AiViewComponent` cuando termina de cargar. La vista consume cada identificador una sola vez y mantiene la propiedad de la conversación y del procesamiento C4; el servicio no inicia una segunda sesión paralela. Para Preguntar precarga el contexto y espera el texto de la persona; para Resumir inicia la solicitud tras la activación original. La consulta rápida se precarga y espera envío.
- `start` confirma `streaming`; cada `delta` añade texto solo si el identificador sigue activo; `done` produce `done`. `error`, `aborted`, cancelación local o cierre del stream sin evento terminal producen `error` en C5 con un motivo de presentación específico, conservando el texto parcial marcado como incompleto. Cancelar aborta el transporte. Cerrar el flotante no cancela y conserva el estado; una nueva acción durante streaming se rechaza con aviso hasta que termine o se cancele. Reintentar crea un nuevo identificador con la misma instantánea y un búfer vacío; eventos tardíos de una solicitud anterior se ignoran.

## Límites y recuperación

Reusar la configuración, estado de conversación y cliente del asistente Angular existente. Si el proveedor no está configurado, mostrar “IA no configurada” y permitir abrir su configuración. Los textos del bloque y de la respuesta se tratan como datos, no como HTML activo. Las credenciales no se incluyen en mensajes de estado ni registros nuevos. La ausencia o cierre del asistente no altera el borrador ni los modos Previa/Raw/Diff.

## Assumptions & Open Questions

None.
