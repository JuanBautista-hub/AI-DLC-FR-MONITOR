## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-14T12:48:42Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u6-ai-actions/functional-design/frontend-components.md > Jerarquía e interfaces | Se afirma que U6 abre y alimenta el asistente existente, pero no se define cómo llegan la intención y la consulta desde el workspace a la instancia del shell. `src/app/app-shell/app-shell.component.ts:115-116` crea `app-ai-view` diferido y controla el flotante; `src/app/ai/ai-view/ai-view.component.ts:136-145,272` solo acepta texto desde su formulario y no expone entrada de apertura o consulta. Reutilizarlo tal como está no implementa ni la acción de bloque ni AC4.3.1. | Definir la interfaz compartida entre workspace, shell y vista IA: quién abre el flotante, cómo se entrega y consume una intención incluso durante la carga diferida, cómo se precarga o envía la consulta y quién posee conversación y streaming, sin crear una segunda instancia aislada. | New |
| R-02 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u6-ai-actions/functional-design/functional-spec.md > Flujos > Preguntar IA | Se promete enviar únicamente el bloque sin recuperar el documento completo, pero también se exige reutilizar el estado y cliente existentes sin especificar qué hacer con el contexto previo. `AiViewComponent.send` envía siempre `paths: this.paths` y el historial completo previo (`src/app/ai/ai-view/ai-view.component.ts:282-292`); una selección anterior puede provocar el envío de documentos completos o contenido de otras conversaciones al proveedor. | Especificar el cuerpo efectivo de las acciones de bloque, la política de aislamiento de `paths` e historial y cómo conservar o restaurar las selecciones previas sin enviarlas inadvertidamente; incluir casos con documentos seleccionados e historial previo. | New |
| R-03 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u6-ai-actions/functional-design/functional-spec.md > Flujos > Respuesta | El contrato C4 incluye el evento terminal `aborted`, pero el flujo solo define `done`, `error`, cierre y cancelación local; tampoco establece las transiciones al seleccionar otra acción durante streaming, al cerrar el flotante o al reintentar. C5 solo ofrece `idle`, `streaming`, `done` y `error`, mientras se requiere distinguir cancelación y conservar respuesta parcial. La vista actual ignora `done` y `aborted` y elimina la respuesta parcial al fallar (`ai-view.component.ts:302-323`), por lo que la reutilización no proporciona ese comportamiento. | Definir transiciones y efectos para `start`, `delta`, `done`, `error`, `aborted`, cancelación, cierre, nueva selección y reintento; indicar cómo representar cancelación y respuesta parcial respetando C5 y cómo evitar que una respuesta tardía modifique otra acción. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Herramientas de validación de la etapa | La definición no enumera comandos de validación para el revisor. | Se contrastaron manualmente los artefactos con C4/C5, las historias y la implementación Angular existente; no se ejecutaron sensores ni pruebas. |

### Summary

La integración con la instancia real del asistente y el aislamiento del contexto no están definidos. También faltan transiciones necesarias para interpretar correctamente los eventos terminales y preservar los resultados parciales.
