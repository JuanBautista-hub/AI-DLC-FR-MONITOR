# Documento de Alcance — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

## Contexto y fuentes

Este alcance parte del `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`), de la evaluación de viabilidad (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/feasibility/feasibility-assessment.md`) y del registro de restricciones (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/feasibility/constraint-register.md`). Las respuestas confirmadas están en `scope-definition-questions.md` (Q1–Q8).

## Límite de alcance (In / Out)

### En alcance — primera versión (Must Have)

- Allowlist de lanzadores en `/api/agent/start`, con rechazo de lanzadores no permitidos mediante error RFC 9457 (Q2; C-01).
- Chip de estado enriquecido con métricas CPU/RAM del sistema mediante el módulo `os` (Q2).
- Contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto" (Q2).
- Aviso de "esperando tu respuesta" (Q2).
- Walking skeleton: lanzar un launcher permitido desde el botón de inicio → `/api/agent/start` valida la allowlist y abre el PTY → la terminal muestra la sesión y el último launcher queda en `localStorage` (Q6; Q7).

### En alcance — deseable, no bloqueante (Should/Could)

- Búsqueda, enlaces de rutas y exportar buffer en xterm (Q3).
- Historial completo de comandos en `localStorage` (Q3; Q7).
- Pruebas E2E base con Playwright (Q8).

### Fuera de alcance — primera versión

- Multi-sesión / pestañas PTY en backend (Map de sesiones) (`intent-statement.md`, Initial Scope Signal).
- Migración completa de `public/` a Angular (`intent-statement.md`, Initial Scope Signal).
- Despliegue, CI o contenedores nuevos; sin AWS ni servicios cloud (C-06; Q8 de `feasibility-questions.md`).
- Requisitos regulatorios o de cumplimiento (ninguno; C-07).

## Priorización (MoSCoW)

| ID | Capacidad | Prioridad | Fuente |
|---|---|---|---|
| SC-01 | Allowlist de lanzadores en `/api/agent/start` con error RFC 9457 | Must Have | Q1, Q2, Q4; C-01 |
| SC-02 | Walking skeleton: launcher permitido → `start` valida y abre PTY → terminal muestra sesión → último launcher en `localStorage` | Must Have | Q6, Q7 |
| SC-03 | Chip de estado enriquecido con CPU/RAM (módulo `os`) | Must Have | Q2 |
| SC-04 | Contexto AI-DLC en header con chips de Gate dinámicos y botón "Revisar artefacto" | Must Have | Q2 |
| SC-05 | Aviso de "esperando tu respuesta" | Must Have | Q2 |
| SC-06 | Búsqueda, enlaces de rutas y exportar buffer en xterm | Should / Could | Q3 |
| SC-07 | Historial completo de comandos en `localStorage` | Should Have | Q3, Q7 |
| SC-08 | Pruebas E2E base con Playwright | Should Have | Q8 |

## Secuenciación

1. **Risk-first**: cerrar primero el riesgo de seguridad con la allowlist de lanzadores en `/api/agent/start` y sus pruebas (Q4; R-01 del RAID log).
2. **Walking skeleton**: construido sobre esa allowlist, el slice mínimo de extremo a extremo (launcher permitido → validación → PTY → terminal → último launcher en `localStorage`) (Q6, Q7; `team.md#Walking Skeleton`).
3. **Resto de Must Have**: chip de estado CPU/RAM, contexto AI-DLC con chips de Gate y botón "Revisar artefacto", aviso de "esperando tu respuesta" (Q2).
4. **Should Have**: herramientas de xterm, historial completo de comandos y pruebas E2E base con Playwright (Q3, Q7, Q8).

## Dependencias entre capacidades

- La allowlist en `/api/agent/start` es requisito previo para los lanzadores seguros (`opencode`/`claude`/`kiro-cli`) y para el historial/último launcher (Q5-A).
- El historial/último launcher en `localStorage` depende de identificar cada launcher y de la lista aprobada (Q5-B).
- Las pruebas E2E con Playwright dependen de que existan las pantallas y flujos a recorrer (Q5-C).
- El contexto AI-DLC en el header depende de datos de gates/artefactos ya disponibles en el backend o por SSE (Q5-D).

## Value stream map

Flujo de valor del operador: **abrir `/app/terminal` → elegir un launcher permitido → el backend valida la allowlist → se abre el PTY → la terminal muestra la sesión y recuerda el último launcher → el operador ve estado, contexto AI-DLC y el aviso de "esperando tu respuesta" → responde gates sin aprobar a ciegas**.

| Etapa del flujo | Capacidad | Valor para el operador | Fuente |
|---|---|---|---|
| Abrir la terminal con seguridad | Allowlist en `/api/agent/start` | Evita lanzar comandos no permitidos | Q1, Q2, Q4; `intent-statement.md` |
| Iniciar la sesión | Selector de launcher + último launcher | Retomar el agente habitual con un clic | Q1, Q6, Q7 |
| Operar la sesión | Chip de estado + aviso de espera + contexto AI-DLC | Monitorear y responder gates sin aprobar a ciegas | Q2; `intent-statement.md` |
| Trabajar en la terminal | Búsqueda/enlaces/exportar buffer en xterm | Revisar y compartir salida de la sesión | Q3 |
| Validar el flujo | E2E base con Playwright | Confirmar el recorrido real en navegador | Q8 |

## Assumptions & Open Questions

- [assumption] El contrato de eventos y el manejo del PTY se mantienen estables al añadir la allowlist en `/api/agent/start`; a validar en el diseño.
- [assumption] El módulo `os` de Node y `localStorage` están disponibles en el entorno local Windows con Node >= 18.
- [assumption] Las pruebas E2E base con Playwright pueden ejecutarse localmente sin servicios externos.
