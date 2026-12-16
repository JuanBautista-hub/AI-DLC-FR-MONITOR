# Requisitos: contexto del proyecto para el asistente

## Objetivo

Responder preguntas sobre el proyecto abierto sin que el usuario deba adjuntar cada documento, y permitirle comprobar qué fuentes recibió el asistente.

## Requisitos funcionales

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR1 | Activar «Contexto del proyecto» explícitamente por proyecto. Antes de activarlo, explicar que el proveedor configurado puede ser externo y recibir fragmentos. Permitir desactivarlo antes de cualquier consulta. | Dado un proyecto nuevo o con el control desactivado, al enviar una consulta no se añade contexto automático. La activación en un proyecto no se extiende a otro. |
| FR2 | Con el control activo, obtener del servidor el nombre del proyecto abierto y, si existen, el intent activo y su etapa. Resolverlos al recibir cada consulta. | Al cambiar de proyecto, el siguiente envío usa los datos vigentes y no reenvía contexto ni turnos asociados al proyecto anterior. Si no hay intent activo, no se inventa uno. |
| FR3 | Buscar localmente fragmentos relevantes solo en los artefactos del intent activo y en CodeKB del espacio abierto. Priorizar coincidencias con la pregunta y enviar únicamente los extractos seleccionados. | Con una coincidencia en un artefacto elegible y otra en un intent distinto, solo la fuente elegible puede incluirse. Sin intent activo se puede consultar CodeKB del espacio vigente. |
| FR4 | Mostrar por respuesta las rutas relativas de las fuentes documentales que el servidor incluyó, distinguiendo adjuntos y resultados automáticos. Indicar cuando no se encontró respaldo documental para una consulta basada en el proyecto. | La lista coincide con lo enviado al proveedor y no incluye citas inventadas por el modelo. Si no se enviaron fuentes, el chat muestra ese estado; el asistente debe distinguir los hechos documentados de las inferencias. |
| FR5 | Conservar «Adjuntar contexto» y las consultas sobre un bloque seleccionado. | Los adjuntos explícitos siguen funcionando con el contexto automático desactivado; si coinciden con una fuente automática se incluyen una sola vez. Una acción que pide responder usando únicamente un bloque mantiene ese alcance. |

## Requisitos no funcionales

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| NFR1 | Restringir la búsqueda a documentos de texto elegibles y tratar su contenido como datos. | La selección automática no lee rutas fuera de los directorios permitidos, rutas ocultas, archivos de credenciales ni enlaces simbólicos. El texto documental no se convierte en instrucciones de sistema ni habilita acciones. |
| NFR2 | Acotar el trabajo de búsqueda y el tamaño enviado. | Por consulta se examinan como máximo 200 archivos candidatos y se añaden como máximo 5 fragmentos automáticos de hasta 2.000 caracteres cada uno, dentro del límite total documental existente. |
| NFR3 | Mantener la respuesta progresiva y limitar los datos de diagnóstico. | Si una fuente desaparece durante la búsqueda, se omite sin impedir la consulta. Los diagnósticos no registran preguntas, fragmentos ni credenciales. La cancelación y los códigos de error de la API conservan su comportamiento. |

## Restricciones y supuestos

- Integración con el chat Angular y el servicio de IA actual. La búsqueda se hace localmente y no requiere otro servicio de IA.
- El intent activo es el que indica el proyecto abierto, no el que esté seleccionado en otra vista del monitor.
- Los límites de NFR2 son valores iniciales propuestos para la primera versión; se comprueban con casos por debajo, en y por encima del límite.

## Fuera de alcance

Biblioteca documental del equipo en la búsqueda automática, rastreo del resto del repositorio, historial persistente, cambios de autenticación y edición automática de archivos.

## Sources

- [desc] Initial description: Añadir al asistente contexto automático del proyecto y búsqueda de documentos relevantes con fuentes visibles
- [Q1] Opción A: artefactos del intent activo y CodeKB del espacio abierto.
- [Q2] Opción A: activación explícita por proyecto, con aviso y opción de desactivar.
- [Revisión técnica](../../../../codekb/aidlc-viewer/architecture.md): flujo existente de adjuntos, raíces del proyecto y eventos de respuesta.

## Assumptions & Open Questions

None.
