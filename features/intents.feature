# language: es
Característica: Estado real de los intents en el visor
  Como desarrollador/operador de AI-DLC
  Quiero ver la lista de intents y su progreso por etapa con el estado real
  Para saber en qué está trabajando el flujo sin abrir archivos

  Antecedentes:
    Dado un servicio de datos que adapta la API del visor

  Escenario: Lista de intents con estado reconciliado (US1.1 · AC1.1.1)
    Dado un workspace con intents:
      | id                    | title          | current         | done | total |
      | 261204-adopcion-aidlc | Adopcion aidlc | code-generation | 5    | 10    |
    Cuando adapto la respuesta de la lista de intents
    Entonces veo 1 intent en la lista
    Y el intent "261204-adopcion-aidlc" muestra la etapa actual "code-generation"
    Y el intent "261204-adopcion-aidlc" muestra un progreso de 5 de 10 (50%)
    Y el estado de la lista es "success"

  Escenario: Workspace sin intents (US1.1 · AC1.1.3)
    Dado un workspace sin intents
    Cuando adapto la respuesta de la lista de intents
    Entonces veo 0 intents en la lista
    Y el estado de la lista es "empty"
    Y no hay error de carga

  Escenario: Intent ilegible sin romper la lista (US1.1 · AC1.1.4)
    Dado un workspace con un intent legible y otro ilegible:
      | id                    | title          | unreadable |
      | 261204-adopcion-aidlc | Adopcion aidlc | false      |
      | 261204-roto           | Roto           | true       |
    Cuando adapto la respuesta de la lista de intents
    Entonces veo 2 intents en la lista
    Y el intent "261204-roto" se marca como no disponible
    Y el intent "261204-adopcion-aidlc" sigue disponible
    Y el estado de la lista es "partial"

  Escenario: El audit gana sobre el estado declarado (US1.1 · AC1.1.5)
    Dado un intent cuyo estado declara la etapa "code-generation" pero el audit registra "domain-design"
    Cuando adapto el detalle del intent
    Entonces la etapa activa es "domain-design"
    Y la etapa "code-generation" se muestra como "declared"
    Y el detalle marca una discrepancia estado/audit

  Escenario: Progreso por etapa y etapa activa (US1.2 · AC1.2.1, AC1.2.2)
    Dado un intent con etapas en varias fases
    Cuando adapto el detalle del intent
    Entonces el detalle contiene las fases "inception" y "construction"
    Y la etapa activa es "code-generation"
    Y la etapa "code-generation" está resaltada

  Escenario: Intent sin etapas registradas (US1.2 · AC1.2.3)
    Dado un intent sin etapas registradas
    Cuando adapto el detalle del intent
    Entonces el detalle no contiene etapas
    Y el estado del detalle es "empty"

  Escenario: Un evento SSE de cambio refresca la vista (US1.1 · AC1.1.2)
    Dado una vista conectada a los eventos SSE
    Cuando llega un evento de tipo "change"
    Entonces la vista solicita refrescar los intents
    Y no se recarga la página

  Escenario: Un evento notable informa actividad sin recargar
    Dado una vista conectada a los eventos SSE
    Cuando llega un evento notable de tipo "STAGE_COMPLETED"
    Entonces se muestra un aviso de éxito para la actividad "Etapa completada"
    Y no se recarga la página
