# Registro de Restricciones — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

Fuentes: `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`), respuestas confirmadas en `feasibility-questions.md` (Q1–Q8) y prácticas del espacio (`aidlc/spaces/default/memory/team.md#Testing Posture`, `project.md#Mandated`).

| ID | Tipo | Restricción | Impacto | Fuente |
|---|---|---|---|---|
| C-01 | Técnica | Se permite modificar `/api/agent/start` y añadir pruebas; la allowlist rechaza lanzadores no permitidos con error RFC 9457. | Habilita el cambio de seguridad acordado en el backend. | Q1 |
| C-02 | Técnica | Se pueden añadir `devDependencies` nuevas (Playwright, addons de xterm) si se necesitan en local y CI. | Habilita las pruebas E2E base y características de xterm. | Q2 |
| C-03 | Técnica | Solo local en Windows con Node >= 18; se acepta degradación si el navegador no soporta una API como Picture-in-Picture. | Define el entorno objetivo y el comportamiento de degradación. | Q7 |
| C-04 | Técnica | Una sola sesión PTY en backend; multi-sesión/pestañas PTY fuera de la primera versión. | Acota el alcance del manejo de terminales. | `intent-statement.md`, Initial Scope Signal |
| C-05 | Técnica | Piso de 80 % de cobertura de líneas en Angular y servidor verificado en CI; lint/formato con ESLint + Prettier; BDD/TDD. | Aumenta el trabajo de pruebas y calidad antes de integrar. | `aidlc/spaces/default/memory/team.md#Testing Posture`; `project.md#Mandated` |
| C-06 | Técnica | Sin migración completa de `public/` a Angular, sin despliegue/CI/contenedores nuevos y sin AWS ni servicios cloud. | Limita el alcance a la integración en el repo local. | Q8; `intent-statement.md`, Initial Scope Signal |
| C-07 | Regulatoria | Ninguna; es una herramienta local de un solo usuario. | No añade controles de cumplimiento. | Q3 |
| C-08 | Organizativa | Sin bloqueos organizativos; solo depende del dueño del proyecto. | No hay dependencias externas de aprobación. | Q6 |
| C-09 | Organizativa / Presupuesto | Sin plazo ni presupuesto formal; se prioriza calidad y orden. | Permite secuenciar el trabajo por calidad en vez de fecha. | Q4 |
| C-10 | Equipo | Una sola persona (dueño/desarrollador) con perfil full-stack Angular + Node. | Limita la capacidad de ejecución simultánea. | Q5 |

## Assumptions & Open Questions

- [assumption] El contrato de eventos y el manejo del PTY pueden mantenerse estables al añadir la allowlist; a validar en el diseño.
- [assumption] El módulo `os` de Node está disponible para las métricas CPU/RAM en Windows con Node >= 18.
- [assumption] `localStorage` está disponible y es aceptable para historial y último launcher en un visor local de un solo usuario.
