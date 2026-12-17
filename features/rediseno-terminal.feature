# language: es
Característica: Terminal y archivos compactos
  Para trabajar con archivos sin perder cambios
  Como persona usuaria del visor
  Quiero controles accesibles y una zona de lectura aprovechable

  Escenario: Consultar actividad histórica sin impedir el trabajo
    Dado que existe actividad histórica de agentes
    Cuando despliego y minimizo el detalle de actividad
    Entonces se identifica como histórica y el espacio del detalle se recupera

  Escenario: Comunicar actividad vacía o fallida
    Dado que la actividad está vacía o su consulta falla
    Cuando consulto la franja de agentes
    Entonces se informa el estado y los archivos siguen disponibles

  Escenario: Acceder a los controles de ruta y terminal
    Dado que hay una ruta de trabajo abreviada
    Cuando activo con teclado copiar ruta o selecciono el modo de terminal
    Entonces se copia la ruta completa o se solicita el modo elegido con errores visibles

  Escenario: Mantener una franja compacta de agentes y terminal
    Dado que hay una ruta de trabajo abreviada
    Cuando consulto la distribución de la franja
    Entonces los controles accesibles comparten una fila compacta sin etiquetas innecesarias

  Escenario: Alinear el espacio de trabajo con la franja superior
    Dado que hay una ruta de trabajo abreviada
    Cuando consulto la fila superior de espacio y franja
    Entonces el enlace de espacio y la franja comparten la fila superior sin título redundante

  Escenario: Distribuir la ruta debajo de la franja compacta
    Dado que hay una ruta de trabajo abreviada
    Cuando consulto la posición de ruta y terminal
    Entonces la ruta y su copia aparecen debajo y la terminal al extremo derecho

  Escenario: Confirmar el cambio de espacio sin perder un borrador al cancelar
    Dado que existen cambios sin guardar en la vista
    Cuando abro la confirmación de cambio de espacio y la cancelo
    Entonces se conserva el borrador y confirmar permite llegar al selector

  Escenario: Abrir, seleccionar y cerrar pestañas
    Dado que abro varios archivos y vuelvo a abrir uno de ellos
    Cuando selecciono y cierro una pestaña
    Entonces existe una pestaña por ruta y las demás se conservan

  Escenario: Proteger un borrador al cambiar o cerrar
    Dado que un archivo abierto tiene cambios sin guardar
    Cuando intento cambiarlo o cerrar su pestaña
    Entonces puedo guardar, descartar o cancelar sin perder el borrador ante errores

  Escenario: Proteger borradores al recargar o cambiar de proyecto
    Dado que existen cambios sin guardar en la vista
    Cuando intento recargar o cambiar de proyecto
    Entonces se advierte antes de perder los cambios

  Escenario: Leer Markdown de forma segura
    Dado que abro un archivo Markdown con contenido no confiable
    Cuando alterno lectura, fuente y edición
    Entonces veo el contenido sin ejecutar código y puedo seguir referencias permitidas

  Escenario: Conservar acciones y formatos del visor
    Dado que hay un archivo compatible abierto
    Cuando utilizo las acciones del visor
    Entonces permanecen disponibles edición, recarga, zoom, pantalla completa e IA

  Escenario: Desplazarse por la página y un archivo largo
    Dado que abro un archivo largo en una ventana de escritorio
    Cuando desplazo la página y después el contenido del archivo
    Entonces puedo subir el panel y llegar al final del archivo
