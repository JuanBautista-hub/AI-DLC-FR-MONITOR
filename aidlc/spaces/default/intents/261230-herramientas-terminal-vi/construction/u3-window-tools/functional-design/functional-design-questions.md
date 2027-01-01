# Functional Design — Preguntas (u3-window-tools)

Alcance de esta pasada: U3 `u3-window-tools` (kind `ui`, complejidad L): búsqueda en la salida de `xterm`, rutas de proyecto clicables, exportación/copia/limpieza, menú de ventana `[⋮]`, menú Más comandos `[...]`, detener/cerrar con confirmación, controles de ventana `[-][#][PiP][x][⋮]` y degradación de Picture-in-Picture, sobre la base de `TerminalWindow`/`AgentTerminalHeader`/`QuickCommandBar`/`TerminalXtermArea` de U1 y U2.

## Q1. [Producto] ¿Qué debe mostrar la ventana de Picture-in-Picture cuando el navegador la soporta y el operador pulsa `[PiP]`?

La especificación de interacción fija cuándo `[PiP]` está disponible o deshabilitado y que el botón refleja el estado, pero no concreta el contenido de la ventana Picture-in-Picture: el visor usa la API del navegador `documentPictureInPicture`, que permite alojar contenido propio en una ventana flotante. La decisión cambia qué se ve en el PiP, si el terminal sigue siendo interactivo allí y cuánto riesgo/implementación añade.

- A. El PiP muestra una vista espejo en vivo y en solo lectura de la salida de la terminal (el mismo buffer de `xterm`, actualizado con el estado y los eventos SSE), mientras la ventana principal permanece intacta; el botón pasa a `aria-pressed="true"` con etiqueta `Cerrar Picture-in-Picture` y al cerrar el PiP vuelve a su estado inactivo. (Recomendada)
- B. El PiP mueve el terminal interactivo (`xterm`) a la ventana PiP mientras está activo (se puede escribir y responder en él) y lo devuelve a la ventana principal al cerrarla.
- C. El PiP muestra un resumen compacto en vivo (sesión activa/detenida, aviso de espera o Gate y botones de respuesta rápidos) sin la salida de la terminal.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]:A
