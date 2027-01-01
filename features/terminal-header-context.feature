# language: es
@terminal-header-context
Característica: Header enriquecido, aviso y comandos rápidos de la terminal del agente
  Para operar el intent activo sin salir de la terminal
  Como operador local
  Quiero ver CPU/RAM, contexto AI-DLC, Gates pendientes, aviso y comandos rápidos con estados accesibles

  Escenario: Sin sesión activa el header no muestra Gates ni aviso y deshabilita controles
    Dado una terminal sin sesión activa con los Gates "rough-mockups" y "requirements"
    Cuando calculo el estado de la cabecera
    Entonces el texto de Gates es "Gate: sin gates"
    Y el aviso no está visible
    Y las respuestas rápidas están deshabilitadas con el tooltip "Inicia una sesión para usar este control."
    Y "Revisar artefacto" está deshabilitado con el tooltip "Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado."

  Escenario: Con sesión y sin Gates el header muestra Gate: sin gates y respuestas deshabilitadas
    Dado una terminal con sesión activa y sin Gates pendientes
    Cuando calculo el estado de la cabecera
    Entonces el texto de Gates es "Gate: sin gates"
    Y el aviso no está visible
    Y las respuestas rápidas están deshabilitadas con el tooltip "Disponible cuando haya un Gate pendiente."

  Escenario: Con sesión y Gates muestra contexto, un chip por Gate y selección por defecto del primero
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Y el contexto AI-DLC del intent "261230-herramientas-terminal-vi" con fase "CONSTRUCTION" y etapa "code-generation"
    Cuando calculo el estado de la cabecera
    Entonces la selección efectiva de Gate es "rough-mockups"
    Y los chips de Gate son "Gate: rough-mockups" y "Gate: requirements"
    Y la etiqueta del chip del Gate "rough-mockups" es "Gate: rough-mockups"
    Y el tooltip del chip del Gate "rough-mockups" es "Gate pendiente: rough-mockups"
    Y la línea principal del contexto es "Contexto AI-DLC: intent 261230-herramientas-terminal-vi"
    Y la línea secundaria del contexto es "Fase: CONSTRUCTION  Etapa: code-generation"
    Y el aviso visible tiene el texto "El agente espera tu respuesta: 2 Gates pendientes"

  Escenario: La selección explícita de un segundo chip persiste y vuelve al primero si desaparece
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Cuando selecciono explícitamente el Gate "requirements"
    Y calculo la selección efectiva de Gate
    Entonces la selección efectiva de Gate es "requirements"
    Cuando los Gates pasan a ser "requirements" y "delivery-planning"
    Y calculo la selección efectiva de Gate
    Entonces la selección efectiva de Gate es "requirements"
    Cuando los Gates pasan a ser "rough-mockups" y "delivery-planning"
    Y calculo la selección efectiva de Gate
    Entonces la selección efectiva de Gate es "rough-mockups"

  Escenario: gateState manual muestra Gate no detectado y aviso de modo manual con respuestas habilitadas
    Dado una terminal con sesión activa y los Gates "requirements" y "delivery-planning"
    Y el estado de Gates es "manual"
    Cuando calculo el estado de la cabecera
    Entonces el texto de Gates es "Gate no detectado"
    Y el aviso visible tiene el texto "Modo manual: responde con los comandos rápidos"
    Y las respuestas rápidas están habilitadas
    Y "Revisar artefacto" está deshabilitado con el tooltip "Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado."

  Escenario: gateState unreadable muestra Gate: error, aviso de error y Revisar artefacto deshabilitado
    Dado una terminal con sesión activa y los Gates "requirements" y "delivery-planning"
    Y el estado de Gates es "unreadable"
    Cuando calculo el estado de la cabecera
    Entonces el texto de Gates es "Gate: error"
    Y el aviso visible tiene el texto "No se pudo leer el estado de Gates (aidlc-state.md)."
    Y las respuestas rápidas están habilitadas
    Y "Revisar artefacto" está deshabilitado con el tooltip "Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md)."

  Escenario: Revisar artefacto se habilita con sesión, estado ok y artefacto existente
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Cuando calculo el estado de la cabecera
    Entonces "Revisar artefacto" está habilitado con la etiqueta "Revisar artefacto de rough-mockups"

  Escenario: Revisar artefacto se deshabilita si el Gate seleccionado no tiene artefacto
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Y el Gate "rough-mockups" no tiene artefacto asociado
    Cuando calculo el estado de la cabecera
    Entonces "Revisar artefacto" está deshabilitado con el tooltip "Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar."

  Escenario: Revisar artefacto se deshabilita si el archivo del Gate no existe en disco
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Y el artefacto del Gate "rough-mockups" no existe en disco
    Cuando calculo el estado de la cabecera
    Entonces "Revisar artefacto" está deshabilitado con el tooltip "Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar."

  Escenario: Abrir el artefacto del segundo Gate usa su ruta y navega a /workspace con retorno a /terminal
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Y el contexto AI-DLC del intent "int-1" con fase "CONSTRUCTION" y etapa "code-generation"
    Cuando selecciono explícitamente el Gate "requirements"
    Y calculo el estado de la cabecera
    Y intento abrir el artefacto del Gate seleccionado
    Entonces "Revisar artefacto" está habilitado con la etiqueta "Revisar artefacto de requirements"
    Y la ruta abierta es "aidlc/spaces/default/intents/261230-demo/construction/requirements/requirements.md"
    Y la navegación es a "/workspace" con retorno a "/terminal"
    Y los parámetros de navegación incluyen intent "int-1", fase "CONSTRUCTION" y etapa "requirements"

  Escenario: Una ruta de artefacto no confinada muestra la alerta de rutas del proyecto
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Y el Gate "rough-mockups" tiene la ruta de artefacto "../secreto.md"
    Cuando calculo el estado de la cabecera
    Y intento abrir el artefacto del Gate seleccionado
    Entonces la ruta no está permitida y no hay navegación

  Escenario: El aviso con un Gate muestra las opciones por defecto
    Dado una terminal con sesión activa y el Gate "rough-mockups"
    Cuando calculo el aviso
    Entonces el aviso visible tiene el texto "El agente espera tu respuesta: Approve / Request Changes"

  Escenario: El aviso con dos Gates muestra el recuento
    Dado una terminal con sesión activa y los Gates "rough-mockups" y "requirements"
    Cuando calculo el aviso
    Entonces el aviso visible tiene el texto "El agente espera tu respuesta: 2 Gates pendientes"

  Escenario: El aviso en modo manual explica los comandos rápidos
    Dado una terminal con sesión activa y el Gate "rough-mockups"
    Y el estado de Gates es "manual"
    Cuando calculo el aviso
    Entonces el aviso visible tiene el texto "Modo manual: responde con los comandos rápidos"

  Escenario: El aviso con Gates ilegibles muestra el error de lectura
    Dado una terminal con sesión activa y el Gate "rough-mockups"
    Y el estado de Gates es "unreadable"
    Cuando calculo el aviso
    Entonces el aviso visible tiene el texto "No se pudo leer el estado de Gates (aidlc-state.md)."

  Escenario: Las respuestas rápidas están habilitadas con un Gate pendiente
    Dado una terminal con sesión activa y el Gate "rough-mockups"
    Cuando calculo la habilitación de las respuestas rápidas
    Entonces las respuestas rápidas están habilitadas

  Escenario: Las respuestas rápidas están habilitadas en modo manual
    Dado una terminal con sesión activa y el Gate "rough-mockups"
    Y el estado de Gates es "manual"
    Cuando calculo la habilitación de las respuestas rápidas
    Entonces las respuestas rápidas están habilitadas

  Escenario: Las respuestas rápidas están habilitadas con Gates ilegibles
    Dado una terminal con sesión activa y el Gate "rough-mockups"
    Y el estado de Gates es "unreadable"
    Cuando calculo la habilitación de las respuestas rápidas
    Entonces las respuestas rápidas están habilitadas

  Escenario: Approve, Looks correct y Continue envían su literal y Request Changes solo inserta el prefijo
    Dados los comandos rápidos del catálogo
    Cuando consulto el comando rápido "Approve"
    Entonces el comando rápido envía "Approve" con la etiqueta accesible "Responder: Approve"
    Cuando consulto el comando rápido "Looks correct"
    Entonces el comando rápido envía "Looks correct" con la etiqueta accesible "Responder: Looks correct"
    Cuando consulto el comando rápido "Continue"
    Entonces el comando rápido envía "continue" con la etiqueta accesible "Responder: Continue"
    Cuando consulto el comando rápido "Request Changes"
    Entonces el comando rápido inserta el prefijo "Request Changes: " con la etiqueta accesible "Insertar prefijo Request Changes en la terminal"

  Escenario: Request Changes solo confirma cuando hay texto tras el prefijo
    Cuando compruebo la línea "Request Changes: " como envío de Request Changes
    Entonces la línea no es un envío de Request Changes
    Cuando compruebo la línea "Request Changes: revisa el plan" como envío de Request Changes
    Entonces la línea es un envío de Request Changes

  Escenario: El contexto sin intent activo muestra Sin intent activo
    Dado una terminal sin sesión activa
    Cuando el contexto AI-DLC está sin intent activo
    Y calculo el contexto
    Entonces la línea principal del contexto es "Sin intent activo"

  Escenario: El contexto ilegible muestra Contexto no disponible
    Dado una terminal sin sesión activa
    Cuando el contexto AI-DLC es ilegible
    Y calculo el contexto
    Entonces la línea principal del contexto es "Contexto no disponible"

  Escenario: El chip CPU/RAM muestra CPU y RAM en ancho amplio
    Dado unas métricas disponibles de CPU 37% y RAM 62%
    Y una ventana de 1024 píxeles de ancho
    Cuando calculo el chip de estado
    Entonces el texto del chip de estado es "CPU 37%  RAM 62%"
    Y la etiqueta accesible del chip de estado es "Estado del sistema: CPU 37%, RAM 62%"

  Escenario: El chip CPU/RAM acorta el texto en ancho compacto con tooltip completo
    Dado unas métricas disponibles de CPU 37% y RAM 62%
    Y una ventana de 768 píxeles de ancho
    Cuando calculo el chip de estado
    Entonces el texto del chip de estado es "CPU 37%"
    Y el tooltip del chip de estado es "CPU 37% · RAM 62%"

  Escenario: Sin métricas el chip CPU/RAM muestra No disponible
    Dado unas métricas no disponibles
    Cuando calculo el chip de estado
    Entonces el texto del chip de estado es "CPU/RAM: No disponible"
    Y la etiqueta accesible del chip de estado es "Estado del sistema no disponible"
    Y el tooltip del chip de estado es "No se pudieron leer las métricas de CPU y RAM."

  Escenario: El ancho de 640 píxeles es compacto
    Dado una ventana de 640 píxeles de ancho
    Entonces la clase de ancho es "compact"

  Escenario: El ancho de 1023 píxeles es compacto
    Dado una ventana de 1023 píxeles de ancho
    Entonces la clase de ancho es "compact"

  Escenario: El ancho de 1024 píxeles es amplio
    Dado una ventana de 1024 píxeles de ancho
    Entonces la clase de ancho es "wide"
