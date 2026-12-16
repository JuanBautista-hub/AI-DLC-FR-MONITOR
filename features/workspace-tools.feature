# language: es
Característica: Herramientas accesibles desde Angular
  Como operador del visor
  Quiero elegir proyecto, usar terminal e IA desde Angular
  Para no depender de la interfaz legacy

  Escenario: La navegación de Angular ofrece las herramientas
    Dado que la aplicación Angular inicia en su ruta principal
    Cuando consulto las secciones navegables
    Entonces puedo abrir las vistas de proyecto, terminal e IA

  Escenario: El enlace anterior de IA abre el asistente sobre el espacio de trabajo
    Dado el enlace de Angular "ai"
    Entonces el enlace abre el asistente flotante sobre "intents"

  Escenario: Selector de raíz muestra error ante una ruta inválida
    Dado que el servidor rechaza la raíz seleccionada con "carpeta inválida"
    Cuando intento aplicar esa raíz
    Entonces se conserva el error "carpeta inválida"

  Escenario: La terminal está visible aunque PTY no esté disponible
    Dado que el servicio PTY no está disponible con "node-pty no disponible"
    Cuando abro la vista de terminal
    Entonces la terminal permanece accesible y explica "node-pty no disponible"

  Escenario: IA permite conversación general y seguimiento con historial
    Dado que inicio una conversación sin documentos con el mensaje "¿Qué color?"
    Cuando continúo la conversación con "¿Y el tamaño?"
    Entonces el historial conserva ambos mensajes y la petición no requiere archivos

  Escenario: IA ofrece análisis con documentos seleccionados
    Dado que selecciono el documento "aidlc/requirements.md"
    Cuando solicito un análisis
    Entonces el documento seleccionado se envía como contexto

  Escenario: Windows Terminal se abre desde un visor sin consola integrada
    Dado que abro la vista de terminal Angular
    Cuando consulto el panel de archivos
    Entonces encuentro la lista, el visor y los accesos a Windows Terminal sin una consola integrada
