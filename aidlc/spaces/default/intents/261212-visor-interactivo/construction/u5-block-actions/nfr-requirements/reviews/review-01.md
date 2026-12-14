## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-14T02:22:38Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-requirements/security-requirements.md > NFR3.1, línea y motivo | El flujo 4 de `functional-spec.md` lee `reason` del analizador U2 para cumplir AC3.3.2, pero el modelo `Invariant` publicado en C5 (`contract-summary.md`, línea 324) solo expone `id`, `text`, `line` y `valid`. U5 no puede obtener el motivo a través de la interfaz documentada sin adivinar la forma del resultado o volver a validar el Markdown. | Identificar la interfaz tipada que entrega el motivo y acordarla con el propietario del modelo y del analizador. Verificar, con resultados del analizador, que la UI presenta la línea y el motivo de marcas inválidas sin duplicar el parser. | New |
| R-02 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-requirements/security-requirements.md > NFR2.1, Verificación | Las comprobaciones enumeradas pueden pasar aunque la superficie contextual deje de mostrar Markdown y mensajes como texto o por el render sanitizado. Tampoco observan la entrega al consumidor de IA: que una consulta local no haga una petición no demuestra que no se haya entregado texto al consumidor. | Añadir comprobaciones de render seguro del contenido y los mensajes, y observar la salida en el consumidor simulado: ninguna entrega al seleccionar, validar o invalidar el contexto; solo la instantánea del bloque vigente al activar explícitamente `Preguntar IA` o `Resumir`. Mantener C4 sin cambios. | New |
| R-03 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-requirements/tech-stack-decisions.md > NFR4.1 | La aceptación remite a los «comandos de CI existentes», pero el baseline afirmado no exige el 80 % en Angular, no ejecuta cobertura del servidor ni ejecuta lint o `format:check`. Ese CI puede pasar sin satisfacer FR6.1. `unit-of-work.md` asigna la corrección a U8, no a U5. | Separar las pruebas propias de U5 de la evidencia de integración a `main`: exigir que el CI corregido por U8 haga cumplir el 80 % de líneas por separado en Angular y servidor y ejecute lint y `format:check`. No dar por satisfecho ese requisito con el CI actual ni trasladar la corrección a U5. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-requirements/security-requirements.md > NFR3.1 y NFR6.1, estados accesibles | No se comprueba que la superficie contextual preserve las regiones landmark de NFR3. Tampoco se exige comprobar el anuncio del estado sin marcas que el flujo 4 de `functional-spec.md` distingue explícitamente. | Comprobar que las acciones y sus resultados son localizables en las regiones existentes tanto en Previa como en el panel; incluir un caso sin marcas que verifique el mensaje y su anuncio sin desplazar el foco. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u5-block-actions/nfr-requirements/performance-requirements.md > NFR1.1, Verificación | Se conserva el umbral de menos de 3 s, pero «ejecutar la comprobación del índice» no identifica una prueba previa ni define la muestra, el inicio y el fin de la medición. Distintas mediciones pueden excluir el tiempo de localizar la sección que sí exige NFR1. | Referenciar la comprobación compartida del índice o definir un recorrido reproducible de localización y salto, indicando documento, condiciones e hitos de medición. Mantener el límite existente sin introducir umbrales de carga o Diff. | New |

### Validación

Revisión estática de los cuatro artefactos frente al diseño funcional, los requisitos y los contratos compartidos. Los seis destinos de `traceability.json` existen; eso comprueba las referencias, no que los criterios cubran por completo los requisitos enlazados. La definición compilada no prescribe un comando de validación para el revisor; no se ejecutaron pruebas de aplicación ni se certificaron resultados de sensores.

### Resumen

Antes de implementar, hace falta acordar de dónde sale el motivo de una marca inválida, comprobar el render seguro y el límite de entrega a IA, y separar las pruebas de U5 de los controles de integración que U8 debe habilitar.
