# Intent Backlog — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

## Contexto y fuentes

Backlog priorizado a partir de `scope-document.md`, del `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`), de la evaluación de viabilidad (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/feasibility/feasibility-assessment.md`) y del registro de restricciones (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/feasibility/constraint-register.md`). Las respuestas confirmadas están en `scope-definition-questions.md` (Q1–Q8).

## Backlog priorizado (proto-Units)

| ID | Proto-Unit | Prioridad (MoSCoW) | Depende de | Fuente |
|---|---|---|---|---|
| B-01 | Allowlist de lanzadores en `/api/agent/start` con rechazo RFC 9457 y pruebas | Must Have | — | Q1, Q2, Q4; C-01 |
| B-02 | Walking skeleton: lanzar launcher permitido desde el botón de inicio → validación de allowlist → apertura del PTY → la terminal muestra la sesión y guarda el último launcher en `localStorage` | Must Have | B-01 | Q1, Q6, Q7 |
| B-03 | Chip de estado enriquecido con métricas CPU/RAM del sistema (módulo `os`) | Must Have | — | Q2 |
| B-04 | Contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto" | Must Have | Datos de gates/artefactos del backend o SSE (Q5-D) | Q2 |
| B-05 | Aviso de "esperando tu respuesta" | Must Have | Datos de gates/artefactos del backend o SSE (Q5-D) | Q2 |
| B-06 | Búsqueda, enlaces de rutas y exportar buffer en xterm | Should / Could | Pantallas y flujos de terminal (Q5-C) | Q3 |
| B-07 | Historial completo de comandos en `localStorage` | Should Have | B-01, B-02; lista aprobada de launchers (Q5-B) | Q3, Q7 |
| B-08 | Pruebas E2E base con Playwright | Should Have | Pantallas y flujos listos (Q5-C) | Q8; Q2 de `feasibility-questions.md` |

## Orden de prioridad (risk-first / walking skeleton)

1. **B-01** — Allowlist en `/api/agent/start` y sus pruebas: cierra primero el riesgo de seguridad (Q4; R-01 del RAID log).
2. **B-02** — Walking skeleton de extremo a extremo sobre la allowlist (Q6; Q7; `team.md#Walking Skeleton`).
3. **B-03, B-04, B-05** — Resto de Must Have: estado CPU/RAM, contexto AI-DLC en el header y aviso de espera (Q2).
4. **B-06, B-07, B-08** — Should/Could: herramientas de xterm, historial completo y E2E base con Playwright (Q3, Q7, Q8).

## Criterios de aceptación de alto nivel

- B-01: un launcher no permitido se rechaza con error RFC 9457 y existe prueba que lo verifica (Q1, Q2, Q4).
- B-02: el recorrido launcher permitido → `/api/agent/start` → PTY → terminal funciona de extremo a extremo y el último launcher persiste en `localStorage` (Q6, Q7).
- B-03: el chip muestra métricas CPU/RAM reales mediante el módulo `os` (Q2).
- B-04: el header muestra el contexto AI-DLC con chips de Gate dinámicos y el botón "Revisar artefacto" (Q2).
- B-05: se muestra el aviso de "esperando tu respuesta" cuando corresponde (Q2).
- B-06: xterm permite búsqueda, enlaces de rutas y exportar buffer (Q3).
- B-07: el historial completo de comandos se conserva en `localStorage` (Q3, Q7).
- B-08: existe una base de pruebas E2E con Playwright que recorre el flujo en navegador (Q8).

## Fuera del backlog (primera versión)

- Multi-sesión / pestañas PTY en backend (Map de sesiones).
- Migración completa de `public/` a Angular.
- Despliegue, CI o contenedores nuevos; AWS o servicios cloud.
- Requisitos regulatorios (ninguno).

## Assumptions & Open Questions

- [assumption] El contrato de eventos y el manejo del PTY se mantienen estables al añadir la allowlist; a validar en el diseño.
- [assumption] El módulo `os` de Node y `localStorage` están disponibles en el entorno local Windows con Node >= 18.
- [assumption] Las pruebas E2E base con Playwright pueden ejecutarse localmente sin servicios externos.
