# language: es
@terminal-preferences
Característica: Preferencias de la terminal del agente
  Para retomar los lanzadores y comandos usados sin exponer información sensible
  Como operador local
  Quiero que el último lanzador y el historial reciente se guarden por proyecto

  Escenario: Clave namespaced por space y proyecto
    Dado que el space es "default" y el proyecto es "C:\Proyectos\Mi Visor"
    Cuando calculo la clave de preferencias
    Entonces la clave es "aidlc-viewer:terminal:default:C-Proyectos-Mi-Visor"

  Escenario: Space y proyecto ausentes usan el valor por defecto
    Dado que el space está ausente y el proyecto también
    Cuando calculo la clave de preferencias
    Entonces la clave es "aidlc-viewer:terminal:default:default"

  Escenario: El historial conserva los 20 comandos más recientes con el nuevo primero
    Dado un historial con 20 comandos numerados del 1 al 20
    Cuando añado el comando "comando-21"
    Entonces el historial tiene 20 entradas
    Y la primera entrada es "comando-21"
    Y la última entrada es "comando-2"

  Escenario: Las líneas vacías no se añaden al historial
    Dado un historial vacío
    Cuando añado el comando "   "
    Entonces el historial tiene 0 entradas

  Escenario: Un JSON corrupto degrada a estado vacío
    Dado el contenido almacenado "{no-json"
    Cuando analizo las preferencias
    Entonces el último lanzador es nulo y el historial está vacío

  Escenario: Un historial corrupto no borra el último lanzador válido
    Dado el contenido almacenado con último lanzador "claude" e historial inválido
    Cuando analizo las preferencias
    Entonces el último lanzador es "claude"
    Y el historial está vacío

  Escenario: Nunca se persisten salida ni archivos
    Dado unas preferencias con último lanzador "opencode", salida "salida-secreta" y archivos
    Cuando serializo las preferencias
    Entonces el contenido serializado no incluye "salida-secreta" ni "archivo.md"
    Y el último lanzador serializado es "opencode"
