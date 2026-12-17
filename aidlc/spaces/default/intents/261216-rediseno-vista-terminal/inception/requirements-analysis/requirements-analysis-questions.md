# Preguntas sobre los requisitos del rediseño

La referencia visual es la maqueta **Terminal — propuesta compacta** de [Aidl-view en Penpot](https://design.penpot.app/?screen=workspace&team-id=6609c272-5279-8153-8009-1b4adbaed3e4&project-id=6609c272-5279-8153-8009-1b4adbaf59cc&file-id=6609c272-5279-8153-8009-1b5dd0649963&page-id=6609c272-5279-8153-8009-1b5dd0649964). Las preguntas precisan su comportamiento; la maqueta es estática.

## Q1. ¿Qué debe incluir esta primera versión?

A. La franja superior compacta con agentes minimizables y terminal, las pestañas de archivos y la lectura de Markdown; conservar las acciones actuales del visor.
B. Solo la franja superior y la corrección del desplazamiento; dejar las pestañas para después.
C. Solo las pestañas, la lectura de Markdown y el desplazamiento; dejar la franja superior para después.
D. Solo la lectura de Markdown y el desplazamiento.
E. Aún no está definido.
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- La primera versión incluye la franja compacta, agentes minimizables, terminal, pestañas y lectura Markdown; conserva las acciones actuales. [Q1]
- Cada archivo se abre una sola vez. Cambiar o cerrar un archivo con cambios sin guardar ofrece guardar, descartar o cancelar; cerrar una pestaña conserva las demás. [Q2]
- Las pestañas duran la sesión de la vista; al recargar o cambiar de proyecto se cierran, sin descartar silenciosamente cambios sin guardar. [Q3]
- Los agentes muestran actividad histórica y pueden minimizarse. «Copiar ruta» copia la ruta completa y un icono permite elegir ventana o pestaña de terminal. [Q4]
- Markdown abre en lectura formateada, con código fuente y edición cuando corresponda. [Q5]
- Se comparará el área visible con el mismo archivo y ventana de escritorio, y se comprobará que página y archivo puedan desplazarse hasta el final. [Q6]
- Se conservan edición, protección de cambios, recarga, copia, zoom, pantalla completa, referencias, IA y formatos existentes. [Q7]

¿Es correcto el resumen antes de generar los requisitos?

- Looks correct
- Request changes

[Answer]: Looks correct

## Q2. ¿Cómo deben comportarse las pestañas al abrir y cerrar archivos?

A. Abrir cada archivo una sola vez en una pestaña; seleccionar una pestaña cambia de archivo, cerrarla conserva las otras y, si hay cambios sin guardar, pide guardar, descartar o cancelar antes de cerrarla o cambiar de archivo.
B. Igual que A, pero permitir cambiar de pestaña con cambios sin guardar y conservar el borrador de cada archivo hasta que se guarde o descarte.
C. Igual que A, pero al cerrar la pestaña activa cerrar también el visor.
D. Solo mostrar el archivo actual como pestaña; no mantener varias abiertas.
E. Todavía no está definido.
X. Other (please specify)

[Answer]:A

## Q3. ¿Qué debe ocurrir al recargar la página o cambiar de proyecto?

A. Las pestañas duran solo durante la sesión de la vista; al recargar o cambiar de proyecto se cierran, sin descartar silenciosamente cambios sin guardar.
B. Recordar las pestañas por proyecto al recargar y recuperarlas cuando se vuelva al mismo proyecto.
C. Recordar solo el archivo activo, sin restaurar las demás pestañas.
D. No hace falta conservar ni restaurar las pestañas; el tratamiento de cambios sin guardar queda pendiente.
E. Todavía no está definido.
X. Other (please specify)

[Answer]:A

## Q4. ¿Cómo funcionarán los controles superiores compactos?

A. Un control despliega o minimiza la actividad histórica de agentes; el icono identificado «Copiar ruta» copia la ruta completa, y un icono de terminal ofrece elegir nueva ventana o nueva pestaña.
B. Como A, pero el icono de terminal abre directamente una nueva ventana, sin menú de pestaña.
C. Mantener los controles existentes y solo reducir su tamaño.
D. Mostrar únicamente la actividad de agentes y dejar fuera las acciones de terminal.
E. Todavía no está definido.
X. Other (please specify)

[Answer]:A

## Q5. ¿Qué debe mostrarse al abrir un archivo Markdown?

A. Por defecto, lectura formateada como en la maqueta, con opción de ver el código fuente y editar cuando el archivo lo permita.
B. Lectura formateada por defecto y edición, sin opción de código fuente.
C. Código fuente por defecto, con opción de lectura formateada.
D. Mantener el comportamiento actual sin cambios específicos para Markdown.
E. Todavía no está definido.
X. Other (please specify)

[Answer]:A

## Q6. ¿Cómo mediremos el espacio y el desplazamiento?

A. Comparar antes y después con la misma ventana de escritorio y el mismo archivo; el área visible del documento debe ser mayor y debe poder desplazarse tanto la página como el archivo hasta el final.
B. Comprobar el desplazamiento de página y archivo, sin comparar el área visible.
C. Comparar el área visible y comprobar el desplazamiento en escritorio y en pantalla estrecha.
D. Solo comprobar visualmente el diseño.
E. Todavía no está definido.
X. Other (please specify)

[Answer]:A

## Q7. ¿Qué acciones y formatos existentes deben seguir funcionando?

A. Conservar edición y protección de cambios, recarga, copia de ruta, zoom, pantalla completa, referencias, acciones de IA y los formatos actualmente admitidos.
B. Conservar solo lectura, edición y cambios sin guardar; revisar las demás acciones después.
C. Conservar todo salvo las acciones de IA en esta vista.
D. Conservar todas las acciones, pero limitar la primera versión a Markdown.
E. Todavía no está definido.
X. Other (please specify)

[Answer]:A
