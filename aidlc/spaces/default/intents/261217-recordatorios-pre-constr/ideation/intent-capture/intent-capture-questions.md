# Intent Capture Questions

## Sources

- [desc] Initial description: "Contexto: Estamos evolucionando el AI-DLC Viewer (Angular + TypeScript) para integrar recordatorios configurables y opcionales de Pre-Construction: diseño de Base de Datos (ERD con Mermaid) y Refined Mockups (Penpot, Figma, HTML Prototype o Excalidraw).Regla principal: Ninguna de estas dos etapas es obligatoria ni debe bloquear el avance. Ambas son opcionales/sugeridas (optional / next) para recordar al usuario si desea pedirlas a la IA antes de pasar a Construction.1. Modelo de configuración (JSON/YAML por intent o proyecto){\n  \"optionalPreConstructionReminders\": {\n    \"database\": {\n      \"enabled\": true,\n      \"mode\": \"optional\",\n      \"artifact\": \"database-schema.md\",\n      \"format\": \"mermaid-er\",\n      \"status\": \"pending\"\n    },\n    \"uiMockups\": {\n      \"enabled\": true,\n      \"mode\": \"optional\",\n      \"tool\": \"penpot\",\n      \"artifact\": \"ui-mockups.md\",\n      \"externalUrl\": \"\",\n      \"status\": \"pending\"\n    }\n  }\n}\nValores permitidos:status: \"pending\" | \"drafted\" | \"approved\" | \"skipped\".enabled: true (muestra el recordatorio sugerido) | false (lo oculta completamente).tool (solo para uiMockups): \"penpot\" | \"figma\" | \"html-prototype\" | \"excalidraw\".2. Reglas de transición (Inception → Construction)Al intentar avanzar a Construction:Nunca bloquees la transición.Si algún recordatorio está con enabled: true y status === \"pending\", muestra un banner ligero o popover no intrusivo con la etiqueta Opcional / Sugerido y tres acciones en un clic:\"Copiar prompt para la IA\" (para generar el artefacto antes de codificar).\"Continuar a Construction\" (permite avanzar de inmediato y marca status: \"skipped\").\"No volver a recordar en este intent\" (cambia enabled: false).Si enabled === false o status es \"approved\" / \"skipped\", la transición ocurre de forma limpia sin mostrar avisos.3. Prompts autogenerados (botón \"Copiar prompt\")Base de Datos (database):\"(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones).\"Refined Mockups (uiMockups):Si tool es penpot o figma: \"(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en [tool].\"Si tool es html-prototype: \"(Opcional) Antes de pasar al código definitivo, genera un prototipo navegable (HTML/CSS) con las pantallas principales y sus estados.\"4. Pasos de implementación solicitadosRevisa la estructura actual del viewer y lista los componentes y servicios que se crearán o modificarán.Implementa el estado/configuración de optionalPreConstructionReminders (respetando la protección de archivos de solo lectura como memory.md, aidlc-state.md y audit/).Agrega una vista/pestaña opcional de Diseño (Pre-Construction) que renderice bloques ```mermaid (erDiagram) como SVG con zoom/pan, y muestre ui-mockups.md junto al enlace externo si existe externalUrl.Conecta el banner no bloqueante a la transición hacia Construction.Verifica que el usuario pueda: (a) copiar el prompt y generar el artefacto, (b) omitir y avanzar directo a Construction (skipped), o (c) desactivar el recordatorio (enabled: false).Regla de entrega: Preséntame primero el plan de componentes y cambios de estado para validarlo antes de tocar el código."
- [scope] Workflow-selected scope: `refactor`.

## Q1. [Producto] ¿Cuál es el problema principal que resuelve este cambio?

¿Qué dolor o necesidad concreta motiva añadir recordatorios opcionales de Pre-Construction al AI-DLC Viewer?

- A. Evitar que se pase a Construction sin haber considerado antes el diseño de la base de datos y los mockups refinados, recordándolo sin bloquear el avance.
- B. Reducir el trabajo de diseño pidiendo solo los artefactos que el usuario realmente necesita en cada intent.
- C. Hacer visible dentro del visor el contenido de diseño (ERD y mockups) que hoy no tiene una vista propia.
- D. Unificar en un solo archivo de configuración las etapas opcionales de Pre-Construction.
- E. Not yet defined.
- X. Other (please specify)

[Answer]: A

## Q2. [Producto] ¿Quiénes son los clientes o usuarios y qué les duele hoy?

¿Para quién se construye esto y qué fricción experimentan actualmente?

- A. Desarrolladores que usan el AI-DLC Viewer para conducir sus intents y que a veces omiten el diseño antes de codificar.
- B. El equipo del AI-DLC Viewer que mantiene las etapas y quiere recordatorios configurables.
- C. Usuarios que piden diseños a la IA pero pierden tiempo si no se les recuerda pedirlos.
- D. Not identified.
- X. Other (please specify)

[Answer]: A

## Q3. [Producto] ¿Qué éxito medible tendría esta funcionalidad?

¿Cómo sabremos que los recordatorios opcionales funcionan? Elige o describe la señal más importante.

- A. La transición a Construction nunca se bloquea por un recordatorio y el usuario siempre puede elegir copiar el prompt, continuar (skipped) o no volver a recordar (enabled: false).
- B. Los recordatorios desaparecen limpiamente cuando enabled es false o el status es approved o skipped.
- C. La vista de Diseño (Pre-Construction) muestra el ERD en Mermaid con zoom/pan y los mockups con su enlace externo cuando existe.
- D. Not yet defined.
- X. Other (please specify)

[Answer]: A

## Q4. [Producto] ¿Qué dispara esta iniciativa ahora?

¿Por qué se aborda este cambio en este momento?

- A. Es una mejora incremental del AI-DLC Viewer para mejorar la calidad de lo que se construye sin añadir obligatoriedad.
- B. Hay intents recientes donde faltó el diseño de base de datos o los mockups antes de Construction.
- C. Se quiere alinear el visor con el modelo opcional de Pre-Construction que ya se está usando en el flujo.
- D. Not yet defined.
- X. Other (please specify)

[Answer]: B

## Q5. [Producto] ¿Quiénes son los stakeholders y quién decide alcance y prioridad?

¿Quién debe aprobar o influir en el alcance de este cambio y quién tiene la última palabra?

- A. El owner del AI-DLC Viewer (quien pide el cambio) decide alcance y prioridad; el equipo de desarrollo influye con la factibilidad técnica.
- B. El equipo completo del AI-DLC Viewer decide en conjunto; no hay un único responsable.
- C. Not identified.
- X. Other (please specify)

[Answer]: B

## Q6. [Producto] ¿Qué debe quedar fuera de esta primera versión?

El plan de trabajo ya está fijado (plan personalizado sobre `refactor`); respecto al producto, ¿qué límites de alcance debe respetar esta primera versión?

- A. Fuera: editar la configuración desde la interfaz, autenticación, multiusuario y edición de los archivos de solo lectura del intent (memory.md, aidlc-state.md, audit/).
- B. Fuera: generar automáticamente el ERD o los mockups; solo se copia el prompt para que lo pida a la IA.
- C. Fuera: nuevas herramientas de mockups más allá de las cuatro indicadas (penpot, figma, html-prototype, excalidraw).
- D. Fuera: todo lo anterior.
- E. Not applicable.
- X. Other (please specify)

[Answer]: D

## Assumption Confirmation

Assumptions to confirm:

- No definido en esta etapa: requisitos de comunicación y cadencia de reporte con el equipo del AI-DLC Viewer [assumption].

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: B. Convert to follow-up questions

## Q7. [Producto] ¿Hay requisitos de comunicación o cadencia de reporte con el equipo del AI-DLC Viewer?

Pregunta de seguimiento para resolver el supuesto abierto sobre comunicación: ¿qué comunicación o cadencia de reporte, si alguna, debe tener esta iniciativa con el equipo del AI-DLC Viewer?

- A. Ninguno; no se requieren comunicaciones ni cadencia de reporte para esta iniciativa.
- B. Reportar al equipo al completar cada etapa del plan.
- C. Coordinar una sincronización breve al inicio y al cierre del trabajo.
- D. Not yet defined.
- X. Other (please specify)

[Answer]: A
