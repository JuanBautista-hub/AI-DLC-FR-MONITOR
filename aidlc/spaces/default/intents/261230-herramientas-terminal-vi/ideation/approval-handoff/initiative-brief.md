# Initiative Brief — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

## Intent and problem statement

El operador que usa el visor realiza trabajo manual repetido al responder gates, lanzar la terminal y monitorear sesiones largas sin aprobar a ciegas (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`). El cliente es el propio desarrollador u operador que usa el visor localmente en su máquina (`intent-statement.md`; `stakeholder-map.md`).

El trabajo busca integrar las mejoras aprobadas para `/app/terminal`: allowlist de lanzadores en `/api/agent/start`, chip de estado con CPU/RAM (módulo `os`), contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto", aviso de "esperando tu respuesta", búsqueda/enlaces de rutas/exportar buffer en xterm, historial y último launcher en `localStorage`, y pruebas E2E base con Playwright sin multi-sesión PTY (`intent-statement.md`).

Criterio de éxito: funciones integradas en Angular y backend con pruebas unitarias, E2E base, build y lint en verde, y piso de 80 % de líneas (`intent-statement.md`).

## Market validation summary

Market Research se omitió por tratarse de una herramienta interna para el único dueño/desarrollador, sin posicionamiento de mercado externo ni consideración build-vs-buy (condición de la etapa; confirmado en Q5 de `approval-handoff-questions.md`). No existen `competitive-analysis.md`, `market-trends.md` ni `build-vs-buy.md`; el alcance local queda confirmado.

## Feasibility and risk highlights

La evaluación de viabilidad (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/feasibility/feasibility-assessment.md`) concluye que la iniciativa es **técnicamente viable** dentro de estas restricciones (`constraint-register.md`):

- Entorno solo local en Windows con Node >= 18; degradación aceptada si el navegador no soporta una API como Picture-in-Picture (C-03).
- Se permite modificar `/api/agent/start` y añadir pruebas; la allowlist rechaza lanzadores no permitidos con RFC 9457 (C-01).
- Se pueden añadir `devDependencies` (Playwright, addons de xterm) (C-02).
- Sin requisitos regulatorios (C-07), sin bloqueos organizativos (C-08), sin AWS ni servicios cloud (C-06).
- Piso de 80 % de cobertura en Angular y servidor verificado en CI; ESLint + Prettier; BDD/TDD (C-05).
- Una sola persona full-stack Angular + Node, sin plazo ni presupuesto formal (C-09, C-10).

Riesgos principales (detalle en `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/feasibility/raid-log.md`): R-01 allowlist incompleta, R-02 addons de xterm, R-03 Picture-in-Picture no soportado, R-04 CI actual sin cobertura de servidor ni lint/formato, R-05 capacidad de una sola persona. Los riesgos y mitigaciones fueron reconocidos y aceptados en Q2 de `approval-handoff-questions.md`.

## Scope boundary

Según `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/scope-definition/scope-document.md` e `intent-backlog.md`:

- **En alcance (Must Have)**: allowlist de lanzadores en `/api/agent/start` con RFC 9457 (B-01); walking skeleton launcher permitido → validación → PTY → terminal → último launcher en `localStorage` (B-02); chip de estado CPU/RAM con módulo `os` (B-03); contexto AI-DLC en header con chips de Gate dinámicos y botón "Revisar artefacto" (B-04); aviso de "esperando tu respuesta" (B-05).
- **En alcance (Should)**: búsqueda/enlaces de rutas/exportar buffer en xterm (B-06), historial completo de comandos en `localStorage` (B-07), pruebas E2E base con Playwright (B-08).
- **Fuera de alcance**: multi-sesión/pestañas PTY en backend, migración completa de `public/` a Angular, despliegue/CI/contenedores nuevos, AWS o servicios cloud, requisitos regulatorios.

Secuenciación: **risk-first** (primero allowlist y pruebas) seguido del **walking skeleton** (Q4 y Q6 de `scope-definition-questions.md`).

## Concept visuals

Bocetos aprobados en `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/wireframes.md` y `user-flow.md`: ventana flotante "Terminal del agente" en `/app/terminal` con header consistente (Iniciar, estado CPU/RAM, chips de Gate, contexto AI-DLC, `[Revisar artefacto]` y controles de ventana `[-][#][PiP][x][⋮]`), Boceto 2b con dos Gates pendientes, barra de aviso `aria-live`, menú de inicio con historial de comandos, menú de ventana con Exportar buffer/Detener sesión, estados vacío/cargando/éxito/error/parcial y accesibilidad WCAG 2.1 AA. Confirmado en Q4 de `approval-handoff-questions.md`; pueden refinarse en Refined Mockups.

## Team plan

Team Formation se omitió por ser un proyecto de un solo desarrollador. El equipo es una sola persona (dueño/desarrollador full-stack Angular + Node), sin mob ni equipo adicional (C-10; Q6 de `approval-handoff-questions.md`).

## Go/no-go recommendation

**GO para Inception** con las restricciones registradas: mantener el alcance in/out acordado, empezar por la allowlist (risk-first) y luego el walking skeleton, sostener los gates de calidad (80 % de cobertura, lint/formato, BDD/TDD) y no introducir multi-sesión PTY, migración completa de `public/` ni despliegue/CI/contenedores nuevos. Confirmado por la persona en Q1–Q6 de `approval-handoff-questions.md`.

## Assumptions & Open Questions

- [assumption] El contrato de eventos y el manejo del PTY se mantienen estables al añadir la allowlist en `/api/agent/start`; a validar en diseño.
- [assumption] El módulo `os` de Node y `localStorage` están disponibles en el entorno local Windows con Node >= 18.
- [assumption] Las pruebas E2E base con Playwright pueden ejecutarse localmente sin servicios externos.
