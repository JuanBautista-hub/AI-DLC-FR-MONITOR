# Requisitos — Windows Terminal

## Objetivo

Abrir sesiones de Windows Terminal desde el monitor en el proyecto activo para que la persona pueda ejecutar OpenCode, Claude Code, Kiro CLI u otra herramienta instalada. Se podrán usar varias ventanas o pestañas sin enviar el teclado o la rueda al monitor.

## Requisitos funcionales

| ID | Prioridad | Comportamiento y criterio de aceptación |
|---|---|---|
| FR1 | Obligatorio | En la vista Terminal, «Nueva ventana» abre una ventana independiente de Windows Terminal. Con una ventana ya abierta, dos activaciones sucesivas abren dos ventanas nuevas. |
| FR2 | Obligatorio | «Nueva pestaña» abre una pestaña en la última ventana de Windows Terminal. Si no hay ninguna ventana abierta, abre una ventana con esa primera pestaña. |
| FR3 | Obligatorio | Ambas acciones abren la raíz del proyecto activo, con el perfil predeterminado de Windows Terminal. Si se cambia de proyecto antes de activar la acción, la sesión inicia en el nuevo proyecto. Una ruta con espacios debe conservarse íntegra. Ninguna acción inicia un agente automáticamente. |
| FR4 | Obligatorio | Si el sistema anfitrión no es Windows, la instalación de Windows Terminal no está disponible o el lanzamiento falla, el monitor informa el motivo sin indicar que abrió la sesión. |

## Requisitos no funcionales

| ID | Prioridad | Comportamiento y criterio de aceptación |
|---|---|---|
| NFR1 | Obligatorio | El lanzamiento requiere una acción explícita y autorizada desde el monitor local. El navegador solo selecciona ventana o pestaña; una solicitud no autorizada o que intente pasar un comando o directorio arbitrario no debe iniciar un proceso. |
| NFR2 | Obligatorio | Una sesión externa funciona sin enviar peticiones a `/api/agent/input` al escribir o desplazar la rueda. Cerrar o recargar la pestaña del monitor no debe cerrar dicha sesión. |

## Restricciones y alcance

- Monitor local y controles Angular; Windows Terminal debe estar disponible en el anfitrión para efectuar un lanzamiento.
- Las CLI se instalan y ejecutan en el entorno del perfil que use la persona.
- Quedan fuera del alcance la instalación o ejecución automática de agentes, la unión a una sesión embebida existente y la integración de sesiones externas con «Archivos de la sesión».

## Assumptions & Open Questions

- Se adopta como comportamiento inicial que «Nueva pestaña» abra la primera pestaña de una ventana si no existe ninguna; así la acción sigue siendo útil cuando Windows Terminal está cerrado. Se verificará en Windows.
- No quedan preguntas bloqueantes. El comportamiento de Windows Terminal con y sin una ventana debe comprobarse antes de dar la funcionalidad por terminada.

## Sources

- [desc] Initial description: Añadir al monitor dos acciones para abrir Windows Terminal en la carpeta del proyecto activo: Nueva ventana y Nueva pestaña, para que el usuario pueda ejecutar OpenCode, Claude Code, Kiro CLI u otros agentes.
- [scope] Workflow-selected scope: express.
- [Revisión del repositorio](../../../codekb/aidlc-viewer/architecture.md): el monitor distingue la raíz del proyecto de la raíz documental; la terminal embebida usa PTY y transporte HTTP/SSE.
- [Windows Terminal — argumentos de línea de comandos](https://learn.microsoft.com/en-us/windows/terminal/command-line-arguments): destino de ventana y directorio inicial.
