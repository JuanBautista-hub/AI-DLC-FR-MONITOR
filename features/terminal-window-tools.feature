# language: es
@terminal-window-tools
Característica: Herramientas de la ventana de terminal del agente
  Para operar la salida de la terminal sin salir de /app/terminal
  Como operador local
  Quiero búsqueda, rutas de proyecto clicables, exportar/copiar/limpiar, menús, controles y PiP con degradación accesible

  Escenario: Indicador compacto de Gate sin sesión siempre muestra Gate: sin gates
    Dado que el indicador compacto de Gate recibe los Gates "rough-mockups" y "requirements" y el estado "ok" con sesión inactiva
    Cuando calculo el indicador compacto de Gate
    Entonces el indicador compacto de Gate es "Gate: sin gates"

  Escenario: Indicador compacto de Gate con sesión y sin Gates
    Dado que el indicador compacto de Gate recibe ningún Gate y el estado "ok" con sesión activa
    Cuando calculo el indicador compacto de Gate
    Entonces el indicador compacto de Gate es "Gate: sin gates"

  Escenario: Indicador compacto de Gate con sesión y un Gate
    Dado que el indicador compacto de Gate recibe el Gate "rough-mockups" y el estado "ok" con sesión activa
    Cuando calculo el indicador compacto de Gate
    Entonces el indicador compacto de Gate es "Gate: rough-mockups"

  Escenario: Indicador compacto de Gate con sesión y dos Gates
    Dado que el indicador compacto de Gate recibe los Gates "rough-mockups" y "requirements" y el estado "ok" con sesión activa
    Cuando calculo el indicador compacto de Gate
    Entonces el indicador compacto de Gate es "Gate: 2 pendientes"

  Escenario: Indicador compacto de Gate en modo manual
    Dado que el indicador compacto de Gate recibe ningún Gate y el estado "manual" con sesión activa
    Cuando calculo el indicador compacto de Gate
    Entonces el indicador compacto de Gate es "Gate no detectado"

  Escenario: Indicador compacto de Gate ilegible
    Dado que el indicador compacto de Gate recibe ningún Gate y el estado "unreadable" con sesión activa
    Cuando calculo el indicador compacto de Gate
    Entonces el indicador compacto de Gate es "Gate: error"

  Escenario: Rutas relativas con separadores mixtos se normalizan y quedan confinadas
    Cuando normalizo la ruta de proyecto "./src\\app/foo.ts" contra la raíz "C:\\Proyectos\\Alfa"
    Entonces la ruta de proyecto resuelta es "src/app/foo.ts"
    Y la ruta de proyecto está confinada a la raíz del proyecto

  Escenario: Ruta absoluta dentro de la raíz del proyecto se resuelve relativa
    Cuando normalizo la ruta de proyecto "C:\\Proyectos\\Alfa\\src\\app\\foo.ts" contra la raíz "C:\\Proyectos\\Alfa"
    Entonces la ruta de proyecto resuelta es "src/app/foo.ts"
    Y la ruta de proyecto está confinada a la raíz del proyecto

  Esquema del escenario: Rutas hostiles no se resuelven ni quedan confinadas
    Cuando normalizo la ruta de proyecto "<ruta>" contra la raíz "C:\\Proyectos\\Alfa"
    Entonces la ruta de proyecto no se resuelve ni está confinada a la raíz del proyecto

    Ejemplos:
      | ruta                |
      | ..\..\fuera.txt     |
      | C:\Windows\win.ini  |
      | /etc/passwd         |
      | file:///etc/passwd  |
      | //servidor/share    |
      | %2e%2e/fuera        |

  Escenario: La membresía de ruta compara los archivos normalizados
    Dado el catálogo de archivos de la sesión con "src/app/foo.ts" y "README.md"
    Cuando compruebo si la ruta "./src/app/foo.ts" pertenece al catálogo de archivos
    Entonces la ruta pertenece al catálogo de archivos como "src/app/foo.ts"
    Cuando compruebo si la ruta "src/app/otro.ts" pertenece al catálogo de archivos
    Entonces la ruta no pertenece al catálogo de archivos

  Escenario: Abrir una ruta navega al visor con retorno a /terminal
    Cuando calculo los parámetros de navegación de proyecto para "./src/app/foo.ts"
    Entonces la ruta de navegación de proyecto es "/workspace"
    Y los parámetros de navegación de proyecto llevan la ruta "src/app/foo.ts" y retorno "/terminal"

  Escenario: El menú de ventana sin sesión deshabilita sus cinco acciones con tooltips exactos
    Dado el menú de ventana sin sesión activa
    Cuando calculo los ítems del menú de ventana
    Entonces las etiquetas del menú de ventana son "Exportar buffer", "Copiar selección", "Limpiar terminal", "Buscar en la terminal" y "Detener sesión"
    Y los ítems del menú de ventana están deshabilitados
    Y el tooltip del ítem "search" del menú de ventana es "Inicia una sesión para buscar en la salida."
    Y el tooltip del ítem "export" del menú de ventana es "Inicia una sesión para usar este control."
    Y el atajo del ítem "search" del menú de ventana es "Ctrl+F"

  Escenario: El menú de ventana con sesión habilita sus cinco acciones
    Dado el menú de ventana con sesión activa
    Cuando calculo los ítems del menú de ventana
    Entonces los ítems del menú de ventana están habilitados

  Escenario: Más comandos resuelve las etiquetas del catálogo fijo a textos ejecutables
    Cuando resuelvo el comando de Más comandos "Done"
    Entonces el texto ejecutable del comando es "done"
    Cuando resuelvo el comando de Más comandos "Go"
    Entonces el texto ejecutable del comando es "go"
    Cuando resuelvo el comando de Más comandos "aidlc --doctor"
    Entonces el texto ejecutable del comando es "aidlc --doctor"
    Cuando resuelvo el comando de Más comandos "/aidlc --status"
    Entonces el texto ejecutable del comando es "/aidlc --status"
    Cuando resuelvo el comando de Más comandos "/aidlc --version"
    Entonces el texto ejecutable del comando es "/aidlc --version"
    Cuando resuelvo el comando de Más comandos "Park"
    Entonces el texto ejecutable del comando es "/aidlc park"

  Escenario: Más comandos ignora textos fuera de la lista blanca y compone su aria-label
    Cuando resuelvo el comando de Más comandos "Desconocido"
    Entonces el texto ejecutable del comando es "Desconocido"
    Y el texto "Desconocido" no está permitido en la lista blanca de Más comandos
    Y el texto "go" está permitido en la lista blanca de Más comandos
    Y la etiqueta accesible del comando "Done" es "Enviar comando a la terminal: Done"
    Y las etiquetas por defecto de Más comandos son "Done", "Go", "aidlc --doctor", "/aidlc --status", "/aidlc --version" y "Park"

  Escenario: El diálogo de detener sesión usa el copy exacto del menú
    Cuando calculo el copy del diálogo de confirmación con origen "menu"
    Entonces el título del diálogo es "Detener sesión"
    Y el mensaje del diálogo es "¿Detener la sesión activa? Se cerrará el proceso de terminal."
    Y la confirmación del diálogo es "Detener sesión"
    Y la cancelación del diálogo es "Cancelar"
    Y el error de detención es "No se pudo detener la sesión. La sesión sigue activa."

  Escenario: El diálogo de cerrar ventana usa el copy exacto del cierre
    Cuando calculo el copy del diálogo de confirmación con origen "close"
    Entonces el título del diálogo es "Cerrar ventana"
    Y el mensaje del diálogo es "Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?"
    Y la confirmación del diálogo es "Cerrar y detener"
    Y la cancelación del diálogo es "Cancelar"

  Escenario: Las acciones de herramientas traducen sus resultados a toast o alerta exactos
    Cuando traduzco el resultado de la acción "export" con estado "success"
    Entonces el canal de la acción es "toast" y el mensaje es "Buffer exportado como archivo .txt."
    Cuando traduzco el resultado de la acción "export" con estado "error"
    Entonces el canal de la acción es "alert" y el mensaje es "No se pudo exportar el buffer. La sesión continúa activa."
    Cuando traduzco el resultado de la acción "copy" con estado "success"
    Entonces el canal de la acción es "toast" y el mensaje es "Selección copiada al portapapeles."
    Cuando traduzco el resultado de la acción "copy" con estado "no-selection"
    Entonces el canal de la acción es "toast" y el mensaje es "No hay texto seleccionado para copiar."
    Cuando traduzco el resultado de la acción "copy" con estado "error"
    Entonces el canal de la acción es "alert" y el mensaje es "No se pudo copiar la selección. Revisa los permisos del portapapeles."
    Cuando traduzco el resultado de la acción "clear" con estado "success"
    Entonces el canal de la acción es "toast" y el mensaje es "Terminal limpia. La sesión sigue activa."
    Cuando traduzco el resultado de la acción "clear" con estado "error"
    Entonces el canal de la acción es "alert" y el mensaje es "Ocurrió un error inesperado. Inténtalo de nuevo."

  Escenario: La búsqueda muestra el contador exacto y sin coincidencias
    Cuando calculo el contador de búsqueda para el término "foo" con 3 resultados y índice 1
    Entonces el contador de búsqueda es "1 de 3"
    Cuando calculo el contador de búsqueda para el término "foo" con 0 resultados y sin índice
    Entonces el contador de búsqueda es "0 resultados"
    Cuando calculo el contador de búsqueda para el término "" con 0 resultados y sin índice
    Entonces el contador de búsqueda no se muestra
    Y el error de búsqueda es "No se pudo inicializar la búsqueda en la terminal."

  Escenario: Los controles de ventana y PiP reflejan minimizado, maximizado y disponibilidad
    Dado el estado de controles de ventana con ventana "minimizada", maximizada "activa" y PiP "no soportado"
    Cuando calculo los controles de ventana
    Entonces la etiqueta del control minimizar es "Restaurar ventana"
    Y el icono del control minimizar es "fa-chevron-up"
    Y la etiqueta del control maximizar es "Restaurar tamaño"
    Y el icono del control maximizar es "fa-compress"
    Y el botón PiP está deshabilitado con el tooltip "Picture-in-Picture no está disponible en este navegador."
    Cuando el botón PiP está disponible y activo
    Entonces la etiqueta del botón PiP es "Cerrar Picture-in-Picture"
    Y el botón PiP está presionado con el icono "fa-window-restore"
    Cuando el botón PiP está disponible e inactivo
    Entonces la etiqueta del botón PiP es "Abrir en Picture-in-Picture"
    Y el botón PiP no está presionado con el icono "fa-clone"

  Escenario: Solo puede haber un menú abierto a la vez en la ventana de herramientas
    Dado todos los menús de herramientas cerrados
    Cuando alterno el menú "window" en la ventana de herramientas
    Entonces el estado de menús abiertos es "window"
    Cuando alterno el menú "more" en la ventana de herramientas
    Entonces el estado de menús abiertos es "more"
    Cuando alterno el menú "window" en la ventana de herramientas
    Entonces el estado de menús abiertos es "window"
    Cuando alterno el menú "window" en la ventana de herramientas
    Entonces el estado de menús abiertos es "closed"

  Escenario: La ventana flotante sin posición personalizada no está arrastrada y muestra el manejador
    Dado el estado de geometría de ventana sin posición personalizada, maximizada "no" y minimizada "no"
    Cuando calculo el estado de geometría de la ventana
    Entonces la ventana no está arrastrada
    Y el arrastre de la ventana está permitido
    Y el manejador de redimensionado está visible

  Escenario: La ventana flotante con posición personalizada queda marcada como arrastrada
    Dado el estado de geometría de ventana con posición 120, 90, maximizada "no" y minimizada "no"
    Cuando calculo el estado de geometría de la ventana
    Entonces la ventana está arrastrada
    Y el arrastre de la ventana está permitido
    Y el manejador de redimensionado está visible

  Escenario: La ventana maximizada no se arrastra y oculta el manejador de redimensionado
    Dado el estado de geometría de ventana con posición 120, 90, maximizada "sí" y minimizada "no"
    Cuando calculo el estado de geometría de la ventana
    Entonces la ventana no está arrastrada
    Y el arrastre de la ventana no está permitido
    Y el manejador de redimensionado está oculto

  Escenario: La ventana minimizada oculta el manejador de redimensionado
    Dado el estado de geometría de ventana sin posición personalizada, maximizada "no" y minimizada "sí"
    Cuando calculo el estado de geometría de la ventana
    Entonces el manejador de redimensionado está oculto

  Esquema del escenario: La posición de la ventana se acota dentro del viewport
    Dado una posición candidata de ventana con x <x> e y <y>, tamaño <ancho>x<alto> y viewport <vw>x<vh>
    Cuando acoto la posición de la ventana al viewport
    Entonces la posición acotada de la ventana es x <ex> e y <ey>

    Ejemplos:
      | x    | y    | ancho | alto | vw   | vh  | ex  | ey  |
      | 120  | 90   | 700   | 420  | 1200 | 800 | 120 | 90  |
      | -50  | -10  | 700   | 420  | 1200 | 800 | 0   | 0   |
      | 900  | 700  | 700   | 420  | 1200 | 800 | 500 | 380 |
      | 200  | 100  | 1200  | 800  | 900  | 600 | 0   | 0   |
      | 3000 | 2000 | 700   | 420  | 600  | 400 | 0   | 0   |

  Esquema del escenario: El tamaño de la ventana respeta los mínimos y el viewport disponible
    Dado un tamaño candidato de ventana <ancho>x<alto> desde x <px> e y <py> en un viewport <vw>x<vh>
    Cuando acoto el tamaño de la ventana al viewport
    Entonces el tamaño acotado de la ventana es <ew>x<eh>

    Ejemplos:
      | ancho | alto | px  | py  | vw   | vh  | ew   | eh  |
      | 800   | 470  | 100 | 80  | 1200 | 800 | 800  | 470 |
      | 300   | 200  | 100 | 80  | 1200 | 800 | 640  | 360 |
      | 2000  | 2000 | 100 | 80  | 1200 | 800 | 1100 | 720 |
      | 800   | 470  | 0   | 0   | 500  | 300 | 500  | 300 |
      | 800   | 470  | -40 | -20 | 1200 | 800 | 800  | 470 |
