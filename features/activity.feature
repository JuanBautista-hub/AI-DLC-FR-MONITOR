# language: es
Característica: Actividad y notificaciones del visor
  Como desarrollador/operador de AI-DLC
  Quiero ver el feed de actividad y recibir toasts de eventos notables
  Para entender qué hizo el flujo, quién y cuándo, sin recargar la página

  Antecedentes:
    Dado un feed de actividad del visor

  Escenario: Feed con el actor y la hora de cada evento (US4.1 · AC4.1.1)
    Dado un audit con los eventos:
      | id | timestamp                | event             | stage           | actor           |
      | a1 | 2026-12-05T10:00:00.000Z | STAGE_COMPLETED   | code-generation | developer-agent |
      | a2 | 2026-12-05T10:05:00.000Z | REVIEW_REQUESTED  | code-generation | architect-agent |
    Cuando adapto el feed de actividad
    Entonces veo 2 eventos en el feed
    Y el evento "a1" muestra el actor "developer-agent"
    Y el evento "a1" muestra la hora "10:00:00"
    Y el estado del feed es "success"

  Escenario: Un evento nuevo aparece sin recargar (US4.1 · AC4.1.2)
    Dado un feed con el evento "a1"
    Cuando llega por SSE el evento "a2" del actor "architect-agent"
    Entonces el feed contiene 2 eventos
    Y el primer evento del feed es "a2"
    Y el feed se actualiza sin recargar la página

  Escenario: Audit vacío muestra un estado claro (US4.1 · AC4.1.3)
    Dado un audit sin eventos
    Cuando adapto el feed de actividad
    Entonces veo 0 eventos en el feed
    Y el estado del feed es "empty"

  Escenario: Un evento ilegible se omite sin romper el feed (US4.1 · parcial)
    Dado un audit con un evento ilegible y uno legible
    Cuando adapto el feed de actividad
    Entonces veo 1 evento en el feed
    Y el estado del feed es "partial"

  Escenario: Un evento notable genera un toast con su nivel (US5.1 · AC5.1.1)
    Dado el evento notable "STAGE_AWAITING_APPROVAL" de la etapa "code-generation"
    Cuando ocurre el evento
    Entonces aparece un toast de nivel "warning"
    Y el toast indica "code-generation"

  Escenario: Una ráfaga de eventos idénticos se agrupa (US5.1 · AC5.1.2)
    Dado 5 eventos notables idénticos
    Cuando se encolan como toasts
    Entonces hay 1 toast agrupado
    Y el toast agrupado muestra 5 avisos

  Escenario: Una ráfaga de eventos distintos se limita (US5.1 · AC5.1.2)
    Dado 6 eventos notables distintos
    Cuando se encolan como toasts
    Entonces la cola de toasts no supera 3
