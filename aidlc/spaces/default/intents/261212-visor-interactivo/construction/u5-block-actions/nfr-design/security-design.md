# Diseño de seguridad y accesibilidad — U5

Derivado de `security-requirements.md`, `functional-spec.md` y `contract-summary.md` (C1 y C4).

**NFR2.1.** El workspace mantiene un único contexto activo, ligado a la ruta y a la revisión de la fuente. Antes de emitir una acción o abrir el editor, compara ambos valores con el documento actual; valida el rango y obtiene el texto del Markdown original. Al cambiar la revisión se elimina el contexto y su resultado. Editar y las plantillas requieren la editabilidad actual; C1 sigue autorizando las escrituras. Los resultados se presentan con interpolación de texto, y el Markdown de Previa sigue pasando por el render sanitizado. Solo una activación explícita de Preguntar IA o Resumir entrega una copia del texto al consumidor registrado.

**NFR3.1.** Cada bloque seleccionable de Previa incluye un botón nativo «Acciones de este bloque» con nombre distinguible y `aria-expanded`. Tab permite llegar al activador; Enter y Espacio alternan la región de botones asociada. Escape la cierra y devuelve el foco al activador si el foco estaba dentro. No se usa el rol `menu`, pues son botones en el orden normal de tabulación. El panel mantiene su región existente. Los resultados muestran recuentos separados, líneas y motivos; una región `role="status"` anuncia el resultado o la ausencia de marcas sin mover el foco. Comprobar el recorrido, los estados, el foco visible y un contraste de texto de 4,5:1.

**NFR6.1.** Para un borrador idéntico a la fuente, calcular el desplazamiento de la línea seleccionada y enfocar el editor. Si el contenido difiere, abrir sin salto y explicar que la sección ya no se puede identificar con certeza; un título reutilizado no sirve como prueba de identidad. No modificar el borrador al abrirlo. Los errores y conflictos de guardado siguen el flujo de U3. Los estados visibles y diagnósticos no deben registrar el Markdown ni el texto del bloque.

El comportamiento conservador de NFR6.1 precisa la regla de enfoque del diseño funcional: no inferir identidad desde títulos en un borrador modificado, aun si son únicos. Verificar apertura con y sin salto, sin cambiar el borrador ni `baseMtime`, y sin llamadas C1 hasta Guardar.

El emisor de Previa o del panel entrega la ruta y revisión del mapa con el que generó la selección; el anfitrión nunca reetiqueta un evento con la revisión actual. Verificar una recarga de la misma ruta que desplace un encabezado sin invalidar numéricamente el rango previo: el evento anterior se descarta antes de resolver texto o invariantes.

Si se cierra o invalida la región con el foco dentro, devolverlo al activador si sigue disponible; si desapareció, enfocar el control de pestaña activo de la vista. Si el foco ya está fuera, conservarlo. Verificar Escape, recarga que elimina el bloque y cambio de pestaña con teclado.
