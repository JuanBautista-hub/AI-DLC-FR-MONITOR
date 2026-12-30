# User Stories — Memory

## Interpretations

- 2026-12-30T15:15:25Z — Se modela una sola persona principal (operador-desarrollador local); el alcance, la viabilidad y el mapa de interesados ya confirman un único dueño/desarrollador full-stack, así que no se vuelve a preguntar el número de personas y sus responsabilidades técnicas se describen en la misma persona.
- 2026-12-30T15:23:08Z — Respuestas Q1–Q5 (todas A): agrupación por capacidad funcional FR1–FR8; granularidad de una historia por capacidad dividiendo solo capacidades heterogéneas; walking skeleton como historia independiente después de la allowlist; criterios dados/cuando/entonces con escenario feliz y de error/borde y referencia FR/NFR; NFR como criterios transversales y preguntas abiertas como notas de diseño. Se generaron 19 historias US1.1–US8.1 y 1 persona.

## Deviations

## Tradeoffs

- 2026-12-30T15:23:08Z — Se dividieron FR1, FR3, FR4, FR5, FR6 y FR7 en historias separadas por tener resultados heterogéneos o capas distintas (backend/UI, chip/contexto/artefacto, aviso/comandos, búsqueda/enlaces/exportación, último lanzador/historial, header/menús/detención/PiP), manteniendo una sección por capacidad para conservar trazabilidad con `requirements.md`.

## Open questions

- 2026-12-30T15:23:08Z — Pendientes para etapas de diseño/construcción según `requirements.md`: texto exacto de mensajes de error y avisos de UI, configuración concreta de Playwright (navegador, puerto y datos de prueba) y confirmación del estado preexistente de lint/formato en `main`.
- 2026-12-30T15:37:49Z — Revisión de gate (Request Changes): resueltos R-01–R-07 con criterios nuevos (US7.2, US7.1, US3.2, US1.1, US2.1, US8.1), límite fijo de 20 comandos en US6.2, alineación de trazabilidad y justificación de prioridad de FR7; la revisión posterior agotó el presupuesto de pases y el gate muestra los 3 puntos menores como Changed after review.
