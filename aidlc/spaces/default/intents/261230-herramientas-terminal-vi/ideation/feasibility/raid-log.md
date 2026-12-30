# RAID Log — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

Entradas basadas en `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`), las respuestas confirmadas de `feasibility-questions.md` (Q1–Q8) y las prácticas del espacio (`aidlc/spaces/default/memory/team.md#Testing Posture`).

## Risks

| ID | Riesgo | Probabilidad | Impacto | Mitigación | Fuente |
|---|---|---|---|---|---|
| R-01 | La allowlist en `/api/agent/start` no cubra todos los caminos de invocación y deje una vía para lanzar comandos no permitidos. | Media | Alto | Validar contra un catálogo de lanzadores permitidos, rechazar con error RFC 9457 y añadir pruebas de rechazo. | Q1 |
| R-02 | Las mejoras sobre xterm (búsqueda, enlaces de rutas, exportar buffer) dependan de addons o versiones no disponibles. | Media | Medio | Declarar los addons necesarios como `devDependencies` y verificar compatibilidad en local y CI. | Q2 |
| R-03 | El navegador no soporte Picture-in-Picture u otra API y la terminal falle. | Media | Medio | Degradar la función (control deshabilitado o alternativa) sin afectar la terminal. | Q7 |
| R-04 | El CI actual no ejerce el piso de 80 % en servidor ni el lint/formato, y existen fallos de formato preexistentes. | Alta | Medio | Mantener lint/formato y cobertura como gates antes de integrar; corregir la brecha en el trabajo previsto. | `team.md#Testing Posture` |
| R-05 | Una sola persona con un alcance amplio de mejoras puede retrasar la integración. | Media | Medio | Construir primero un walking skeleton de extremo a extremo y priorizar por orden de calidad. | Q5; `team.md#Walking Skeleton` |

## Assumptions

- A-01: El contrato de eventos y el manejo del PTY pueden mantenerse estables al añadir la allowlist en `/api/agent/start`; a validar en el diseño.
- A-02: El módulo `os` de Node está disponible para métricas CPU/RAM en Windows con Node >= 18.
- A-03: `localStorage` está disponible y es aceptable para historial y último launcher en un visor local de un solo usuario.
- A-04: Las pruebas E2E base con Playwright pueden ejecutarse localmente sin servicios externos.

## Issues

- Ninguno identificado al inicio de la evaluación.

## Dependencies

| ID | Dependencia | Estado | Fuente |
|---|---|---|---|
| D-01 | Estado actual del proyecto y las mejoras recientes de terminal sobre las que se integra. | Disponible | `intent-statement.md`; Q4 de `intent-capture-questions.md` |
| D-02 | Aprobación para añadir `devDependencies` (Playwright, addons de xterm). | Confirmada | Q2 |
| D-03 | Entorno local del dueño: Windows, Node >= 18, navegador compatible. | Confirmada | Q7 |
| D-04 | Modificación de `/api/agent/start` con pruebas y error RFC 9457. | Confirmada | Q1 |
