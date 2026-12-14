# language: es
Característica: Panel contextual de herramientas
  Para comparar artefactos y acceder a herramientas del visor
  Como persona usuaria
  Quiero que el panel respete el contexto y las selecciones explícitas

  Escenario: La comparación requiere una base y un destino seleccionados
    Dado que no hay identidades completas para comparar
    Cuando compruebo si la comparación está disponible
    Entonces la comparación no está disponible

  Escenario: Dos rutas y revisiones explícitas habilitan la comparación
    Dado que están seleccionadas las rutas "aidlc/base.md" y "aidlc/destino.md" con las revisiones "base-v1" y "destino-v2"
    Cuando compruebo si la comparación está disponible
    Entonces la comparación está disponible

  Escenario: La lista de artefactos excluye rutas no válidas
    Dado que el artefacto seleccionado está disponible en "aidlc/etapa/resultado.md"
    Cuando compruebo si el artefacto puede seleccionarse
    Entonces el artefacto es seleccionable

  Escenario: Una ruta fuera del árbol AI-DLC no puede seleccionarse
    Dado que el artefacto seleccionado está disponible en "../privado.md"
    Cuando compruebo si el artefacto puede seleccionarse
    Entonces el artefacto no es seleccionable

  Escenario: Una respuesta de ruta obsoleta no es vigente
    Dado que la solicitud "1" llega cuando ya está vigente la solicitud "2" para "aidlc/nuevo.md"
    Cuando compruebo si la respuesta de "aidlc/anterior.md" sigue vigente
    Entonces la respuesta se descarta por obsoleta

  Escenario: Las consultas rápidas se preparan sin enviarse
    Dado que el asistente no tiene una solicitud pendiente
    Cuando consulto si puede aceptar la consulta rápida
    Entonces la consulta rápida se acepta como borrador sin envío automático

  Escenario: Un asistente ocupado rechaza una consulta nueva
    Dado que el asistente ya tiene una solicitud pendiente
    Cuando consulto si puede aceptar la consulta rápida
    Entonces la consulta nueva se rechaza
