# language: es
Característica: Analizar invariantes y filtrar líneas del workspace
  Como operador del visor
  Quiero contar y validar marcas, y enfocar tareas e invariantes
  Para localizar rápidamente contenido pendiente sin modificar el Markdown

  Escenario: El contador incluye marcas válidas e inválidas y cero es explícito
    Dado un documento Markdown con invariantes:
      """
      # Registro
      <!-- INVARIANT: conservar el total -->
      <!-- INVARIANT: -->
      """
    Cuando analizo el documento con revisión "1"
    Entonces el total de invariantes es 2
    Y la marca de la línea 2 es válida
    Y la marca de la línea 3 es inválida por "texto vacío"

  Escenario: El filtro de tareas pendientes excluye las tareas completadas
    Dado un documento Markdown con tareas:
      """
      - [ ] pendiente
      - [x] terminada
      - [X] también terminada
      """
    Cuando analizo el documento con revisión "1"
    Entonces las líneas de tareas pendientes son 1

  Escenario: Una marca multilínea o sin cierre se informa en su línea de apertura
    Dado un documento Markdown con invariantes:
      """
      <!-- INVARIANT: multilínea
      segunda línea -->
      <!-- INVARIANT: sin cierre
      texto restante
      """
    Cuando analizo el documento con revisión "1"
    Entonces el total de invariantes es 2
    Y las líneas de apertura de invariantes inválidas son 1, 3
    Y las marcas inválidas tienen un motivo

  Escenario: Con ambos filtros activos se intersectan las líneas fuente
    Dado un documento Markdown con una tarea y una marca inválida en la misma línea:
      """
      - [ ] <!-- INVARIANT: -->
      - [ ] solo tarea
      <!-- INVARIANT: solo marca -->
      """
    Cuando analizo el documento con revisión "1"
    Y activo los filtros de tareas e invariantes
    Entonces las líneas resaltadas son 1

  Escenario: Sin líneas coincidentes ambos filtros producen estado vacío
    Dado un documento Markdown con una tarea y una marca inválida en líneas distintas:
      """
      - [ ] tarea
      <!-- INVARIANT: -->
      """
    Cuando analizo el documento con revisión "1"
    Y activo los filtros de tareas e invariantes
    Entonces las líneas resaltadas están vacías

  Escenario: Cambiar la revisión reemplaza los identificadores de análisis
    Dado un documento Markdown con invariantes:
      """
      <!-- INVARIANT: regla -->
      """
    Cuando analizo el documento con revisión "1"
    Y vuelvo a analizar el mismo contenido con revisión "2"
    Entonces los identificadores de invariantes cambian con la revisión
