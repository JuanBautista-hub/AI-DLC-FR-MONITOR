# language: es
Característica: Aprobaciones pendientes e historial de decisiones
  Como desarrollador/operador de AI-DLC
  Quiero ver las aprobaciones pendientes con su documento y el historial de decisiones
  Para decidir sin buscar archivos y tener contexto de lo ya decidido

  Antecedentes:
    Dado un servicio de datos de aprobaciones

  Escenario: Aprobación pendiente con título, etapa y documento (US3.1 · AC3.1.1)
    Dado las aprobaciones pendientes:
      | id    | title               | stage           | document            |
      | a1    | Aprobación del plan | code-generation | aidlc/plan.md       |
    Cuando adapto la lista de aprobaciones pendientes
    Entonces veo 1 aprobación pendiente
    Y la aprobación "a1" muestra el título "Aprobación del plan"
    Y la aprobación "a1" muestra la etapa "code-generation"
    Y la aprobación "a1" muestra el documento "aidlc/plan.md"
    Y el estado de las pendientes es "success"

  Escenario: Aprobación con todos sus documentos y opciones (US3.1 · AC3.1.1)
    Dado una aprobación pendiente con varios documentos y opciones
    Cuando adapto la lista de aprobaciones pendientes
    Entonces la aprobación "a-multi" muestra 3 documentos asociados
    Y la aprobación "a-multi" muestra las opciones "Approve,Request Changes"

  Escenario: La aprobación resuelta pasa de pendientes al historial (US3.1 · AC3.1.2)
    Dado las aprobaciones pendientes:
      | id    | title               | stage           | document      |
      | a1    | Aprobación del plan | code-generation | aidlc/plan.md |
    Y el historial tras la resolución:
      | id    | title               | decision | date                     |
      | a1    | Aprobación del plan | approved | 2026-12-05T10:00:00.000Z |
    Cuando se resuelve la aprobación "a1" y llega el evento SSE
    Entonces veo 0 aprobaciones pendientes
    Y veo 1 decisión en el historial
    Y la decisión "a1" muestra la decisión "approved"
    Y la vista solicita refrescar las aprobaciones
    Y la vista de aprobaciones no se recarga

  Escenario: No hay aprobaciones pendientes (US3.1 · AC3.1.3)
    Dado no hay aprobaciones pendientes
    Cuando adapto la lista de aprobaciones pendientes
    Entonces veo 0 aprobaciones pendientes
    Y el estado de las pendientes es "empty"
    Y no hay error de carga en las aprobaciones

  Escenario: Una aprobación sin documento no bloquea el resto (US3.1 · AC3.1.4)
    Dado las aprobaciones pendientes:
      | id    | title                   | stage           | document      |
      | a1    | Aprobación sin archivo  | code-generation |               |
      | a2    | Aprobación con plan     | code-generation | aidlc/plan.md |
    Cuando adapto la lista de aprobaciones pendientes
    Entonces veo 2 aprobaciones pendientes
    Y la aprobación "a1" no tiene documento disponible
    Y la aprobación "a2" muestra el documento "aidlc/plan.md"
    Y el estado de las pendientes es "partial"

  Escenario: El historial muestra la decisión y la fecha (US3.2 · AC3.2.1)
    Dado el historial de decisiones:
      | id    | title                    | decision | date                     |
      | h1    | Aprobación del plan      | approved | 2026-12-05T10:00:00.000Z |
      | h2    | Aprobación de la etapa   | rejected | 2026-12-04T09:30:00.000Z |
    Cuando adapto el historial de decisiones
    Entonces veo 2 decisiones en el historial
    Y la decisión "h1" muestra la decisión "approved"
    Y la decisión "h1" muestra la fecha "2026-12-05T10:00:00.000Z"
    Y la decisión "h2" muestra la decisión "rejected"
    Y el estado del historial es "success"

  Escenario: El historial está vacío (US3.2 · AC3.2.2)
    Dado no hay decisiones en el historial
    Cuando adapto el historial de decisiones
    Entonces veo 0 decisiones en el historial
    Y el estado del historial es "empty"

  Escenario: El historial se acota y ofrece cargar el tramo pendiente (NFR4.2)
    Dado un historial de 2 decisiones cargadas de 5 en total:
      | id    | title                  | decision | date                     |
      | h1    | Aprobación del plan    | approved | 2026-12-05T10:00:00.000Z |
      | h2    | Aprobación de la etapa | rejected | 2026-12-04T09:30:00.000Z |
    Cuando adapto el historial de decisiones
    Entonces veo 2 decisiones en el historial
    Y el estado del historial es "partial"
    Y quedan 3 decisiones por cargar

  # ---- Reparación (loop-back 1): historial durable y error RFC 9457 ----

  Escenario: El historial del backend se deriva del audit del motor (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time | event | stage | decision | answer |
      | 2026-12-06T02:53:26Z | DECISION_RECORDED | nfr-requirements | Q1-Q3: alcance de las listas | |
      | 2026-12-06T02:55:02Z | QUESTION_ANSWERED | nfr-requirements | | Q1: A; Q2: B; Q3: A |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                         |
      | title     | Q1-Q3: alcance de las listas  |
      | stage     | nfr-requirements              |
      | status    | approved                      |
      | decidedAt | 2026-12-06T02:55:02Z          |
    Y la decisión 0 del historial adaptado muestra la decisión "approved"
    Y la decisión 0 del historial adaptado muestra la fecha "2026-12-06T02:55:02Z"

  Escenario: Una decisión rechazada queda registrada en el historial (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time | event | stage | decision | answer |
      | 2026-12-06T03:00:00Z | DECISION_RECORDED | code-generation | ¿Todo correcto? | |
      | 2026-12-06T03:01:00Z | QUESTION_ANSWERED | code-generation | | Request changes |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo  | valor    |
      | status | rejected |
    Y la decisión 0 del historial adaptado muestra la decisión "rejected"

  Escenario: Una decisión sin responder no aparece en el historial (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time | event | stage | decision | answer |
      | 2026-12-06T03:00:00Z | DECISION_RECORDED | code-generation | ¿Todo correcto? | |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 0 decisiones

  Escenario: El historial del backend se pagina con `limit`/`offset` (NFR4.2)
    Dado un audit del motor con 5 decisiones resueltas
    Cuando el backend sirve el historial con límite 2 y desplazamiento 2
    Entonces el historial del backend tiene 2 decisiones en el tramo
    Y el total del historial del backend es 5
    Y la decisión 0 del historial del backend tiene:
      | campo | valor      |
      | title | Decisión 3 |

  Escenario: El historial del backend sirve las 100 decisiones más recientes (NFR4.2)
    Dado un audit del motor con 150 decisiones resueltas
    Cuando el backend sirve el historial con el límite por defecto
    Entonces el historial del backend tiene 100 decisiones en el tramo
    Y el total del historial del backend es 150
    Y la decisión 0 del historial del backend tiene:
      | campo | valor       |
      | title | Decisión 150 |

  Escenario: El error de la API de aprobaciones responde como problema RFC 9457 (C1 · NFR4.4)
    Dado un fallo interno de la API de aprobaciones
    Cuando el backend responde al fallo de las aprobaciones
    Entonces la respuesta de error usa el tipo de contenido "application/problem+json; charset=utf-8"
    Y la respuesta de error tiene el estado 500
    Y el cuerpo del error de las aprobaciones tiene el tipo "/problems/internal-error"
    Y el cuerpo del error de las aprobaciones tiene el título "Error interno"
    Y el cuerpo del error de las aprobaciones tiene el estado 500
    Y el cuerpo del error de las aprobaciones no expone el mensaje interno
    Y el mensaje interno quedó registrado en el log del servidor

  # ---- Reparación (loop-back 2): fuente completa del workspace y decisiones de puerta ----

  Escenario: El historial del backend incluye las decisiones de puerta del motor (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event         | stage             | unit          | decision | answer |
      | 2026-12-06T04:10:21Z | GATE_APPROVED | functional-design | u3-approvals  |          |        |
      | 2026-12-06T04:38:40Z | GATE_REJECTED | code-generation   | u3-approvals  |          |        |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 2 decisiones
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                                         |
      | title     | Aprobación de etapa: code-generation · u3-approvals |
      | stage     | code-generation                               |
      | status    | rejected                                      |
      | decidedAt | 2026-12-06T04:38:40Z                          |
    Y la decisión 1 del historial del backend tiene:
      | campo     | valor                                            |
      | title     | Aprobación de etapa: functional-design · u3-approvals |
      | stage     | functional-design                                 |
      | status    | approved                                         |
      | decidedAt | 2026-12-06T04:10:21Z                             |
    Y la decisión 0 del historial adaptado muestra la decisión "rejected"
    Y la decisión 1 del historial adaptado muestra la decisión "approved"

  Escenario: Una decisión de puerta ya emparejada con su respuesta no se duplica (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event             | stage             | unit         | checkpoint                 | options              | decision        | answer        |
      | 2026-12-06T04:10:10Z | DECISION_RECORDED | functional-design | u3-approvals | Construction Unit Approval | Approve,Request Changes | ¿Todo correcto? |               |
      | 2026-12-06T04:10:15Z | QUESTION_ANSWERED | functional-design | u3-approvals |                           |                      |                 | Looks correct |
      | 2026-12-06T04:10:21Z | GATE_APPROVED      | functional-design | u3-approvals |                           |                      |                 |               |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                |
      | title     | ¿Todo correcto?      |
      | stage     | functional-design    |
      | status    | approved             |
      | decidedAt | 2026-12-06T04:10:21Z |
    Y la decisión 0 del historial adaptado muestra la fecha "2026-12-06T04:10:21Z"

  Escenario: El veredicto de la puerta prevalece sobre la respuesta ya emparejada (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event             | stage             | unit         | checkpoint                 | options              | decision        | answer        |
      | 2026-12-06T04:10:10Z | DECISION_RECORDED | functional-design | u3-approvals | Construction Unit Approval | Approve,Request Changes | ¿Todo correcto? |               |
      | 2026-12-06T04:10:15Z | QUESTION_ANSWERED | functional-design | u3-approvals |                           |                      |                 | Looks correct |
      | 2026-12-06T04:10:21Z | GATE_REJECTED      | functional-design | u3-approvals |                           |                      |                 |               |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo  | valor   |
      | status | rejected |

  Escenario: Una pregunta ordinaria y la puerta de su etapa son dos decisiones distintas (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event             | stage             | decision      | answer |
      | 2026-12-06T04:10:10Z | DECISION_RECORDED | functional-design | Q1: alcance? |        |
      | 2026-12-06T04:10:15Z | QUESTION_ANSWERED | functional-design |              | Q1: A  |
      | 2026-12-06T04:10:21Z | GATE_APPROVED      | functional-design |              |        |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 2 decisiones
    Y la decisión 0 del historial del backend tiene:
      | campo  | valor                                |
      | title  | Aprobación de etapa: functional-design |
      | status | approved                             |
    Y la decisión 1 del historial del backend tiene:
      | campo  | valor         |
      | title  | Q1: alcance?  |
      | status | approved      |

  Escenario: El historial del backend agrega las decisiones de todos los intents del workspace (US3.2 · AC3.2.1)
    Dado el audit de 2 intents del workspace:
      | intent               | time                  | event             | stage            | decision                  | answer        |
      | 261204-adopcion-aidlc | 2026-12-06T02:53:26Z | DECISION_RECORDED | nfr-requirements | Q1-Q3: alcance de las listas |               |
      | 261204-adopcion-aidlc | 2026-12-06T02:55:02Z | QUESTION_ANSWERED | nfr-requirements |                           | Q1: A         |
      | 261205-otro-intent    | 2026-12-06T03:00:00Z | DECISION_RECORDED | code-generation  | ¿Todo correcto?           |               |
      | 261205-otro-intent    | 2026-12-06T03:01:00Z | QUESTION_ANSWERED | code-generation  |                           | Request changes |
    Cuando el backend agrega el historial de todos los intents
    Entonces el historial del backend tiene 2 decisiones
    Y la decisión 0 del historial del backend tiene:
      | campo  | valor              |
      | title  | ¿Todo correcto?    |
      | stage  | code-generation    |
      | status | rejected           |
    Y la decisión 1 del historial del backend tiene:
      | campo  | valor                     |
      | title  | Q1-Q3: alcance de las listas |
      | stage  | nfr-requirements          |
      | status | approved                  |

  Escenario: El historial agregado del workspace se pagina con `limit`/`offset` (NFR4.2)
    Dado el audit de 2 intents del workspace:
      | intent               | time                  | event             | stage | decision   | answer |
      | 261204-adopcion-aidlc | 2026-12-06T01:00:00Z | DECISION_RECORDED | s1    | Decisión 1 |        |
      | 261204-adopcion-aidlc | 2026-12-06T01:01:00Z | QUESTION_ANSWERED | s1    |            | Q1: A  |
      | 261204-adopcion-aidlc | 2026-12-06T01:02:00Z | DECISION_RECORDED | s2    | Decisión 2 |        |
      | 261204-adopcion-aidlc | 2026-12-06T01:03:00Z | QUESTION_ANSWERED | s2    |            | Q1: A  |
      | 261205-otro-intent    | 2026-12-06T02:00:00Z | DECISION_RECORDED | s3    | Decisión 3 |        |
      | 261205-otro-intent    | 2026-12-06T02:01:00Z | QUESTION_ANSWERED | s3    |            | Q1: A  |
      | 261205-otro-intent    | 2026-12-06T02:02:00Z | DECISION_RECORDED | s4    | Decisión 4 |        |
      | 261205-otro-intent    | 2026-12-06T02:03:00Z | QUESTION_ANSWERED | s4    |            | Q1: A  |
      | 261205-otro-intent    | 2026-12-06T02:04:00Z | DECISION_RECORDED | s5    | Decisión 5 |        |
      | 261205-otro-intent    | 2026-12-06T02:05:00Z | QUESTION_ANSWERED  | s5    |            | Q1: A  |
    Cuando el backend sirve el historial con límite 2 y desplazamiento 2
    Entonces el historial del backend tiene 2 decisiones en el tramo
    Y el total del historial del backend es 5
    Y la decisión 0 del historial del backend tiene:
      | campo | valor      |
      | title | Decisión 3 |

  # ---- Reparación (loop-back 3): alcance de los pendientes y filas del motor ----

  Escenario: La lista de pendientes abarca todo el espacio de trabajo (US3.1 · AC3.1.1)
    Dado las aprobaciones pendientes del workspace:
      | id | intent        | title                    | stage             | document      |
      | a1 | intent-activo | Aprobación del plan      | code-generation   | aidlc/plan.md |
      | a2 | otro-intent   | Aprobación de otra etapa | functional-design |               |
    Cuando el backend filtra las aprobaciones por el ámbito del workspace
    Entonces veo 2 aprobaciones pendientes
    Y la aprobación "a2" aparece en la lista de pendientes
    Y la aprobación "a2" muestra la etapa "functional-design"

  Escenario: El ámbito de un intent concreto acota la lista de pendientes (US3.1 · AC3.1.1)
    Dado las aprobaciones pendientes del workspace:
      | id | intent        | title                    | stage             |
      | a1 | intent-activo | Aprobación del plan      | code-generation   |
      | a2 | otro-intent   | Aprobación de otra etapa | functional-design |
    Cuando el backend filtra las aprobaciones por el ámbito "otro-intent"
    Entonces veo 1 aprobación pendiente
    Y la aprobación "a2" aparece en la lista de pendientes

  Escenario: La reapertura de etapa escrita por el motor no aparece en el historial (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event             | stage             | unit         | reopen | decision     | answer        |
      | 2026-12-06T04:10:10Z | DECISION_RECORDED | functional-design | u3-approvals |        | ¿Todo correcto? |               |
      | 2026-12-06T04:10:15Z | QUESTION_ANSWERED  | functional-design | u3-approvals |        |                 | Looks correct |
      | 2026-12-06T04:38:40Z | GATE_REJECTED       | code-generation   | u3-approvals | jump  |                 |               |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                |
      | title     | ¿Todo correcto?      |
      | stage     | functional-design    |
      | status    | approved             |
      | decidedAt | 2026-12-06T04:10:15Z |

  Escenario: Una reapertura de etapa no cuenta como decisión de la persona (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event          | stage           | unit         | reopen | decision | answer |
      | 2026-12-06T04:38:40Z | GATE_REJECTED  | code-generation | u3-approvals | jump  |          |        |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 0 decisiones

  # ---- Reparación (loop-back 4): paginación por decisiones, valor de `Reopen`,
  #      decisiones de plan y de resumen, y origen de cada fila ----

  Escenario: El historial se pagina sobre las decisiones y no sobre las entradas del audit (NFR4.2)
    Dado un audit del motor con 5 decisiones resueltas y 1200 entradas de ruido posteriores
    Cuando el backend sirve el historial con límite 2 y desplazamiento 2
    Entonces el historial del backend tiene 2 decisiones en el tramo
    Y el total del historial del backend es 5
    Y la decisión 0 del historial del backend tiene:
      | campo | valor      |
      | title | Decisión 3 |

  Escenario: El total del historial es el número real de decisiones (NFR4.2)
    Dado un audit del motor con 5 decisiones resueltas y 1200 entradas de ruido posteriores
    Cuando el backend sirve el historial con el límite por defecto
    Entonces el historial del backend tiene 5 decisiones en el tramo
    Y el total del historial del backend es 5
    Y la decisión 0 del historial del backend tiene:
      | campo | valor      |
      | title | Decisión 5 |

  Escenario: La petición de cambios de la persona sí aparece en el historial (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event         | stage           | unit         | reopen | decision | answer |
      | 2026-12-06T04:38:40Z | GATE_REJECTED | code-generation | u3-approvals | change |          |        |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                                             |
      | title     | Aprobación de etapa: code-generation · u3-approvals |
      | stage     | code-generation                                   |
      | status    | rejected                                          |
      | decidedAt | 2026-12-06T04:38:40Z                              |

  Escenario: La reentrada escrita por el motor no cuenta como decisión de la persona (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event         | stage           | unit         | reopen | decision | answer |
      | 2026-12-06T04:38:40Z | GATE_REJECTED | code-generation | u3-approvals | redo   |          |        |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 0 decisiones

  Escenario: La aprobación del plan de la persona aparece en el historial (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event                   | stage           | unit              | checkpoint | decision | answer      |
      | 2026-12-05T17:00:41Z | PLAN_APPROVAL_RECORDED | code-generation | u1-skeleton-intents | plan-approval |      | Approve Plan |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                                                    |
      | title     | Aprobación del plan: code-generation · u1-skeleton-intents |
      | stage     | code-generation                                          |
      | status    | approved                                                 |
      | decidedAt | 2026-12-05T17:00:41Z                                    |

  Escenario: La confirmación del resumen de la persona aparece en el historial (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event                          | stage              | unit | checkpoint                       | questionType        | decision                                                 | answer        |
      | 2026-12-04T18:49:54Z | DECISION_RECORDED             | practices-discovery |      |                                  | summary-confirmation | Does this all look correct before I generate the artifact? |                |
      | 2026-12-04T19:14:26Z | SUMMARY_CONFIRMATION_RECORDED | practices-discovery |      | Consolidated Summary Confirmation |                     |                                                          | Looks correct |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo     | valor                                        |
      | title     | Confirmación del resumen: practices-discovery |
      | stage     | practices-discovery                          |
      | status    | approved                                     |
      | decidedAt | 2026-12-04T19:14:26Z                        |

  Escenario: La confirmación del resumen rechazada aparece como rechazo (US3.2 · AC3.2.1)
    Dado un audit del motor con las decisiones:
      | time                  | event                          | stage              | checkpoint                       | answer         |
      | 2026-12-04T19:14:26Z | SUMMARY_CONFIRMATION_RECORDED | practices-discovery | Consolidated Summary Confirmation | Request changes |
    Cuando el backend construye el historial de decisiones
    Entonces el historial del backend tiene 1 decisión
    Y la decisión 0 del historial del backend tiene:
      | campo  | valor    |
      | status | rejected |

  Escenario: La fila del historial declara el intent y el workspace de origen (C3 · US3.2 · AC3.2.1)
    Dado el audit de 2 intents del workspace:
      | intent               | time                  | event             | stage            | decision   | answer |
      | 261204-adopcion-aidlc | 2026-12-06T01:00:00Z | DECISION_RECORDED | nfr-requirements | Decisión 1 |        |
      | 261204-adopcion-aidlc | 2026-12-06T01:01:00Z | QUESTION_ANSWERED  | nfr-requirements |            | Q1: A  |
      | 261205-otro-intent    | 2026-12-06T02:00:00Z | DECISION_RECORDED | code-generation  | Decisión 2 |        |
      | 261205-otro-intent    | 2026-12-06T02:01:00Z | QUESTION_ANSWERED  | code-generation  |            | Q1: A  |
    Cuando el backend agrega el historial de todos los intents
    Entonces el historial del backend tiene 2 decisiones
    Y la decisión 0 del historial del backend tiene:
      | campo  | valor               |
      | intent | 261205-otro-intent  |
    Y la decisión 1 del historial del backend tiene:
      | campo  | valor                |
      | intent | 261204-adopcion-aidlc |
    Y la decisión 0 del historial del backend declara el workspace del visor
