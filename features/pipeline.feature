# language: es
Característica: Pipeline de etapas y visor de documento
  Como desarrollador/operador de AI-DLC
  Quiero ver el timeline de etapas con su estado real y los artefactos de la etapa
  Para revisar el avance del flujo y el trabajo real de cada etapa sin abrir archivos

  Antecedentes:
    Dado un adaptador de pipeline y documento del visor

  Escenario: Timeline con el estado real de cada etapa (US2.1 · AC2.1.1)
    Dado un intent con etapas en las fases "inception" y "construction"
    Cuando agrupo las etapas del pipeline
    Entonces las fases del pipeline están en el orden "inception", "construction"
    Y la etapa "requirements-analysis" se etiqueta como "Completada"
    Y la etapa "code-generation" se etiqueta como "En curso"
    Y el estado del pipeline es "success"

  Escenario: Estado de etapa desconocido sin romper el timeline (US2.1 · AC2.1.3)
    Dado un intent con una etapa de estado "desconocido"
    Cuando agrupo las etapas del pipeline
    Entonces la etapa "mystery-stage" se etiqueta como "Desconocida"
    Y el estado del pipeline es "partial"
    Y el timeline sigue mostrando la etapa "code-generation"

  Escenario: Un evento SSE refresca el timeline (US2.1 · AC2.1.2)
    Dado un intent con la etapa activa "domain-design"
    Cuando llega un evento SSE de tipo "sync" y el audit registra la etapa "code-generation"
    Entonces la etapa activa del pipeline es "code-generation"
    Y el timeline se actualiza sin recargar la página

  Escenario: Artefactos de la etapa activa (US2.2 · AC2.2.1)
    Dado una etapa con los artefactos:
      | name                   | path                                                                                         |
      | functional-spec.md     | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/functional-design/functional-spec.md |
      | frontend-components.md | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/functional-design/frontend-components.md |
    Cuando adapto los artefactos de la etapa
    Entonces veo 2 artefactos en la etapa
    Y el artefacto "functional-spec.md" es de tipo "markdown"
    Y el estado de los artefactos es "success"

  Escenario: Etapa sin artefactos (US2.2 · AC2.2.2)
    Dado una etapa sin archivos
    Cuando adapto los artefactos de la etapa
    Entonces veo 0 artefactos en la etapa
    Y el estado de los artefactos es "empty"

  Escenario: Apertura y render escapado de un documento Markdown (US2.2 · AC2.2.3)
    Dado un documento Markdown con contenido:
      """
      <script>alert('x')</script>

      # Título

      **negrita**
      """
    Cuando abro el documento "aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/functional-design/functional-spec.md"
    Entonces el documento se marca como "success"
    Y el HTML renderizado contiene "<h1>Título</h1>"
    Y el HTML renderizado contiene "<strong>negrita</strong>"
    Y el HTML renderizado escapa el script como "&lt;script&gt;"

  Escenario: Documento no disponible sin bloquear (US2.2 · NFR4.3)
    Dado un documento en una ruta no permitida "../secreto.md"
    Cuando intento abrir el documento
    Entonces el documento se marca como "error"
    Y el aviso indica que el documento no está disponible

  Escenario: Duración transcurrida de etapa abierta y tiempo total
    Dado un historial de auditoría con una etapa activa y un workflow iniciado
      | time                 | event            | phase       | stage                 |
      | 2026-12-11T10:00:00Z | WORKFLOW_STARTED |             |                       |
      | 2026-12-11T10:02:00Z | STAGE_STARTED    | construction | code-generation       |
    Cuando calculo las métricas del pipeline a las "2026-12-11T10:05:00Z"
    Entonces la etapa "construction:code-generation" lleva 180000 milisegundos transcurridos
    Y el workflow lleva 300000 milisegundos transcurridos

  Escenario: Duración congelada de una etapa completada
    Dado un historial de auditoría con una etapa completada y un workflow cerrado
      | time                 | event             | phase        | stage                    |
      | 2026-12-11T10:00:00Z | WORKFLOW_STARTED  |              |                          |
      | 2026-12-11T10:02:00Z | STAGE_STARTED     | construction | code-generation          |
      | 2026-12-11T10:04:00Z | STAGE_COMPLETED   | construction | code-generation          |
      | 2026-12-11T10:06:00Z | WORKFLOW_COMPLETED|              |                          |
    Cuando calculo las métricas del pipeline a las "2026-12-11T10:09:00Z"
    Entonces la etapa "construction:code-generation" lleva 120000 milisegundos transcurridos
    Y el workflow lleva 360000 milisegundos transcurridos

  Escenario: No inventar duración con marcas faltantes o ambiguas
    Dado un historial de auditoría con marcas ambiguas para la etapa "code-generation"
    Cuando calculo las métricas del pipeline a las "2026-12-11T10:05:00Z"
    Entonces la duración de la etapa "construction:code-generation" está "unavailable"

  Escenario: Mostrar el último archivo de la misma fila sin llamarlo archivo en curso
    Dado un historial de auditoría con una mención de archivo sin operación explícita
      | time                 | event          | phase        | stage          | file                                      | unit |
      | 2026-12-11T10:04:00Z | ARTIFACT_UPDATED | construction | code-generation | aidlc/spaces/default/intents/demo/output.md | u1-demo |
    Cuando calculo las métricas del pipeline a las "2026-12-11T10:05:00Z"
    Entonces el último archivo registrado es "aidlc/spaces/default/intents/demo/output.md"
    Y el contexto del último archivo pertenece a "construction:code-generation"
    Y no hay archivo en curso verificado

  Escenario: La ruta Angular monta el selector de su componente raíz
    Dado que el componente raíz Angular se registra con el selector "app-shell"
    Cuando verifico el elemento raíz en "src/index.html"
    Entonces el documento monta el selector "app-shell"
