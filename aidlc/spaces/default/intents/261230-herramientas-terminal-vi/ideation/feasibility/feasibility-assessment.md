# Evaluación de Viabilidad — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

## Contexto y entradas

Esta evaluación parte de `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`) y de las respuestas confirmadas en `feasibility-questions.md` (Q1–Q8). El alcance es integrar las mejoras aprobadas para `/app/terminal` en AI-DLC-FR-MONITOR: allowlist de lanzadores en `/api/agent/start`, chip de estado con CPU/RAM, contexto AI-DLC en el header con chips de Gate y botón "Revisar artefacto", aviso de "esperando tu respuesta", búsqueda/enlaces de rutas/exportar buffer en xterm, historial y último launcher en `localStorage`, y pruebas E2E base con Playwright sin multi-sesión PTY.

La investigación de mercado no aplica: es una herramienta interna para el único dueño/desarrollador que usa el visor localmente, y esa etapa se omitió.

## Viabilidad técnica

- **Backend `/api/agent/start`**: se permite modificar el endpoint y añadir pruebas; la allowlist debe rechazar lanzadores no permitidos con error RFC 9457 (Q1). El servicio actual mantiene una sola sesión PTY, lo que encaja con la exclusión de multi-sesión de la primera versión.
- **Dependencias**: se permite añadir `devDependencies` nuevas, incluidas Playwright y addons de xterm, si se necesitan en local y CI (Q2). Hoy Playwright no está declarado en `package.json`.
- **Entorno**: solo local en Windows con Node >= 18; se acepta degradación cuando el navegador no soporta una API como Picture-in-Picture (Q7).
- **Integraciones externas**: ninguna; solo el repositorio AI-DLC-FR-MONITOR y la máquina local, sin AWS ni servicios cloud (Q8).
- **Cumplimiento**: sin requisitos regulatorios; herramienta local de un solo usuario (Q3).
- **Calidad**: el proyecto exige piso de 80 % de cobertura de líneas en Angular y servidor verificado en CI, lint/formato con ESLint + Prettier y pruebas BDD/TDD (`aidlc/spaces/default/memory/team.md#Testing Posture`, `project.md#Mandated`).

## Restricciones clave

- Una sola persona (dueño/desarrollador) con perfil full-stack Angular + Node asume la implementación (Q5).
- Sin plazo ni presupuesto formal; se prioriza calidad y orden (Q4).
- Sin bloqueos organizativos: solo depende del dueño del proyecto (Q6).
- Modificar `/api/agent/start` y añadir pruebas está permitido; el rechazo de lanzadores no permitidos debe usar RFC 9457 (Q1).
- Se pueden añadir `devDependencies` (Q2).
- La primera versión no incluye multi-sesión PTY en backend, migración completa de `public/` a Angular ni despliegue/CI/contenedores nuevos (`intent-statement.md`, Initial Scope Signal).

## Análisis de riesgos

- El riesgo principal es que la allowlist no cubra todos los caminos de invocación de `/api/agent/start`; se mitiga con pruebas de rechazo y revisión del endpoint (riesgo R-01 del RAID log).
- Los cambios en xterm dependen de la disponibilidad de addons compatibles; se mitiga declarando las dependencias necesarias como `devDependencies` (R-02).
- Picture-in-Picture puede no estar disponible en el navegador; se degrada el control sin afectar la terminal (R-03).
- El esfuerzo recae en una sola persona y el alcance agrupa varias mejoras; se mitiga con el walking skeleton y la priorización del equipo (R-05).

## Conclusión

La iniciativa es **técnicamente viable** dentro de las restricciones registradas: es una herramienta interna local, sin integraciones externas ni requisitos regulatorios, con cambios acotados al repositorio existente y a sus pruebas. No requiere AWS ni servicios cloud, y las limitaciones de alcance (sin multi-sesión PTY, sin migración completa de `public/` ni nuevos despliegues/CI/contenedores) quedan explícitas.

## Assumptions & Open Questions

- [assumption] El contrato de eventos y el manejo del PTY pueden mantenerse estables al añadir la allowlist en `/api/agent/start`, limitando el cambio al endpoint y sus pruebas; a validar en el diseño.
- [assumption] El módulo `os` de Node está disponible para las métricas CPU/RAM en el entorno local (Windows, Node >= 18).
- [assumption] `localStorage` del navegador está disponible y es aceptable para el historial y el último launcher, dado que es un visor local de un solo usuario.
