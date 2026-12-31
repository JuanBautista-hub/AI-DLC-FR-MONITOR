# Asignación de equipo por Bolt — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-dependency.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/mockups.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/bolt-plan.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/delivery-planning-questions.md`

## Contexto de equipo

- **Bolt**: una pasada de construcción sobre una o varias Units de trabajo (piezas implementables del plan) que termina en algo que se ejecuta y se verifica.
- **Mob**: el grupo que construye un Bolt. La etapa de formación de equipo (Team Formation, 1.5) se omitió por condición: el proyecto lo lleva una sola persona full-stack Angular + Node, sin plazo ni presupuesto formal (`team-practices.md`, `requirements.md`, Q4 de `delivery-planning-questions.md`).
- **Program Board**: el tablero que coordina varios equipos cuando hay más de uno. Aquí el conteo de equipos es 1, así que no aplica: este documento es una asignación simple Bolt → mob y no un Program Board.
- **Modo de trabajo**: al no haber equipos múltiples, todos los Bolts planes al agente de desarrollo AI (`aidlc-developer-agent`) como ejecutor, con la persona como operadora/revisora que aprueba el gate de cada etapa y los checkpoints de construcción (walking skeleton y cada Unit). La construcción es en serie, `unit-major`, con checkpoints habilitados (Q4 = A; estado de construcción actual).

## Asignación Bolt → mob

| Bolt | Slug | Unit(s) | Mob planificado | Persona (rol humano) | Notas |
|---|---|---|---|---|---|
| Bolt 1 | `b1-terminal-skeleton` | U1 `u1-terminal-skeleton` (service, L) | `aidlc-developer-agent` (AI) | Operadora, revisora y aprobadora del checkpoint de walking skeleton | Único Bolt con checkpoint de skeleton (skeleton-on en el alcance `feature` y afirmado en `team.md`). |
| Bolt 2 | `b2-header-context` | U2 `u2-header-context` (ui, M) | `aidlc-developer-agent` (AI) | Operadora, revisora y aprobadora del checkpoint de Unit | Consume el contrato C1/C3 de U1 y produce C4. |
| Bolt 3 | `b3-e2e-playwright` | U4 `u4-e2e-playwright` (library, S) | `aidlc-developer-agent` (AI) | Operadora; ejecuta la suite E2E en local y aprueba el checkpoint | Entregable de pruebas no-runtime; consume el contrato C6 de U1/U2. |
| Bolt 4 | `b4-window-tools` | U3 `u3-window-tools` (ui, L) | `aidlc-developer-agent` (AI) | Operadora, revisora y aprobadora del checkpoint de Unit | Extiende `TerminalWindow`, `TerminalXtermArea`, `AgentTerminalHeader` y `QuickCommandBar`; produce C5. |

## Reparto de propiedad por contrato

| Contrato (ver `contract-summary.md`) | Proveedor | Consumidor | Bolt responsable del proveedor |
|---|---|---|---|
| C1 — API HTTP interna `/api/agent*` | U1 (`TerminalHttpApi`) | U2/U3 (`TerminalApiClient`) | Bolt 1 |
| C2 — Eventos SSE `agent`/`change` | U1 (`TerminalSession`/store SSE + watcher existente) | U2/U3 (`TerminalApiClient` vía `SharedEventStream`) | Bolt 1 |
| C3 — Estado base y preferencias (shared-schema) | U1 (`TerminalWindow` base, `TerminalApiClient`, `TerminalPreferencesStore`) | U2/U3 | Bolt 1 |
| C4 — Extensión header/contexto/feedback/comandos rápidos | U2 | U3 y `TerminalWindow` final | Bolt 2 |
| C5 — Extensión búsqueda/ventana/menús/PiP/herramientas de xterm | U3 | U1/U2 (`TerminalWindow` final) | Bolt 4 |
| C6 — Selectores y flujo E2E (shared-schema) | U1/U2 | U4 | Bolts 1 y 2 |

## Capacidad y carga

- Un solo ejecutor (AI) y una sola persona revisora; sin reparto geográfico ni husos horarios que coordinar.
- La carga sigue el tamaño de los Bolts: Bolt 1 (L) y Bolt 4 (L) son los más pesados; Bolt 2 (M) y Bolt 3 (S) aligeran la secuencia entre ellos.
- No hay roles de facilitador de mob ni rotación de driver: el mob es un solo ejecutor AI con revisión humana en cada gate/checkpoint.
- La persona conserva las decisiones que no se delegan: aprobación de cada etapa, confirmación del resumen, Plan Approval de Code Generation, selección del comando de verificación y aprobación de los checkpoints de construcción.
