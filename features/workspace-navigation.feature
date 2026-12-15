# language: es
Característica: Acceso interactivo al workspace
  Como persona que revisa artefactos AI-DLC
  quiero abrir los Markdown en el workspace interactivo desde Intents o Pipeline
  para leerlos con sus herramientas y volver al listado de origen

  Escenario: Navegar al workspace, abrir Markdown con contexto y conservar el lector para otros formatos
    Dado que la navegación del workspace tiene pruebas de regresión
    Cuando ejecuto los specs integrados de navegación en ChromeHeadless
    Entonces las regresiones del workspace pasan
