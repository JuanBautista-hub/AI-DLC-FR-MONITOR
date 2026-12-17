# Intención: recordatorios opcionales de Pre-Construction

## Problema

El AI-DLC Viewer debe recordar de forma opcional y sugerida al usuario, antes de pasar a Construction, que puede pedir a la IA el diseño lógico de la base de datos (ERD con Mermaid) y los mockups refinados (Penpot, Figma, HTML Prototype o Excalidraw), sin que ninguna de estas dos etapas sea obligatoria ni bloquee el avance. [desc] [Q1]

La transición nunca se bloquea: si un recordatorio está activo y pendiente se muestra un banner ligero o popover no intrusivo etiquetado como Opcional / Sugerido con tres acciones —copiar el prompt para la IA, continuar a Construction (marca status skipped) y no volver a recordar en este intent (cambia enabled a false)—; si enabled es false o el status es approved o skipped, la transición ocurre limpia sin avisos. [desc]

## Persona usuaria

Los desarrolladores que usan el AI-DLC Viewer para conducir sus intents y que a veces omiten el diseño antes de codificar son quienes sufren la fricción y reciben el recordatorio. [Q2] [Q1]

El equipo del AI-DLC Viewer decide en conjunto el alcance y la prioridad de este cambio, sin un único responsable. [Q5]

## Criterios de éxito

- La transición a Construction nunca se bloquea por un recordatorio y el usuario siempre puede elegir entre copiar el prompt, continuar (skipped) o no volver a recordar (enabled: false). [Q3] [desc]
- Los recordatorios desaparecen limpiamente cuando enabled es false o el status es approved o skipped. [desc]
- La vista o pestaña opcional de Diseño (Pre-Construction) renderiza los bloques mermaid (erDiagram) como SVG con zoom/pan y muestra ui-mockups.md junto al enlace externo si existe externalUrl. [desc]

Alcance de medición: el éxito de esta iniciativa se evaluará únicamente por el comportamiento funcional descrito; no se define una métrica de resultado de negocio para esta iteración. [Q3]

## Disparador de la iniciativa

Hay intents recientes en los que faltó el diseño de base de datos o los mockups antes de Construction; la iniciativa busca recordar al usuario, sin bloquear el avance, que puede pedir esos diseños antes de codificar. [Q4] [Q1] [desc]

## Initial Scope Signal

- **Initial Scope Signal:** workflow-selected `refactor` (plan personalizado `recordatorios-pre-construction`). [scope]
- **Límites del producto para la primera versión:** quedan fuera la edición de la configuración desde la interfaz, la autenticación, el multiusuario, la edición de los archivos de solo lectura del intent (memory.md, aidlc-state.md y audit/), la generación automática del ERD o de los mockups (solo se copia el prompt) y nuevas herramientas de mockups más allá de penpot, figma, html-prototype y excalidraw. [Q6]

## Assumptions & Open Questions

None.
