# Personas — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

Derivado de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`, del mapa de interesados y del alcance del intent, y contrastado con el CodeKB (`aidlc/spaces/default/codekb/aidlc-viewer/business-overview.md` y `aidlc/spaces/default/codekb/aidlc-viewer/component-inventory.md`) y con las prácticas del equipo (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`).

## Persona principal

### Alex — operador-desarrollador local

- **Nombre**: Alex, operador-desarrollador local (dueño del proyecto).
- **Rol**: único dueño y desarrollador full-stack de AI-DLC-FR-MONITOR (`aidlc-viewer`), que usa el visor en su máquina para operar agentes AI-DLC sobre el proyecto.
- **Contexto**: trabaja en local en Windows con Node >= 18 y Chrome/Edge, contra el servidor en `127.0.0.1:5600` (`PORT` configurable). Es la única persona del proyecto (confirmado en alcance, viabilidad, formación de equipo y mapa de interesados) y acumula las responsabilidades de operación diaria, mantenimiento del servidor Angular/Node y calidad (CI, cobertura, lint/formato, Playwright).
- **Objetivos**:
  - Iniciar el agente habitual con un lanzador permitido sin escribir comandos a mano y sin abrir sesiones inseguras.
  - Ver de un vistazo el estado de la sesión (CPU/RAM), el contexto AI-DLC (intent, fase, etapa) y los Gates pendientes en el header de `/app/terminal`.
  - Darse cuenta de que el agente espera su respuesta y responder (`Approve`, `Request Changes`, `Looks correct`, `Continue`) o revisar el artefacto asociado sin aprobar a ciegas.
  - Revisar la salida de la sesión (búsqueda, rutas clicables, exportar buffer), recordar el último launcher y los comandos recientes, y mantener una ventana con menús y controles consistentes.
  - Validar el flujo crítico de extremo a extremo con Playwright en local sin romper el CI actual.
- **Dolores**:
  - Repite trabajo manual al responder Gates, lanzar la terminal y monitorear sesiones largas de agentes.
  - Hoy el backend acepta cualquier `command` en `/api/agent/start`, sin allowlist.
  - No ve CPU/RAM ni el contexto AI-DLC completo en el header, y no hay aviso de "esperando tu respuesta" ni chips de Gate.
  - xterm solo tiene ajuste de tamaño: no hay búsqueda, enlaces de rutas ni exportación de buffer.
  - `localStorage` no guarda el último launcher ni el historial de comandos, y la ventana mezcla/omite controles y menús esperados.
- **Comodidad técnica**: alta (full-stack Angular + Node, usa terminal, Git, CI y Playwright).
- **Frecuencia**: uso diario, varias sesiones por jornada de trabajo, a menudo con sesiones largas en segundo plano.
- **Necesidades de accesibilidad**: navegación completa por teclado, foco visible, contraste WCAG 2.1 AA, roles/etiquetas ARIA, estados no comunicados solo por color y región `aria-live="polite"` para el aviso de espera.

## Relaciones y prioridad

- **Relaciones**: Alex es la única persona usuaria. El agente/CLI que corre dentro del PTY y el servidor Node/Express son actores del sistema, no personas de producto; sus interacciones se recogen en los flujos y en los criterios de aceptación de las historias.
- **Ranking de prioridad**: P1 (única persona; todas las historias de `stories.md` la referencian como `operador-desarrollador local`).
- **Trazabilidad con requisitos**: los objetivos y dolores provienen de `requirements.md` (FR1–FR8, NFR1–NFR6); el estado actual del componente `AgentTerminalComponent` y de la cadena PTY se toma de `business-overview.md` y `component-inventory.md`; la postura de pruebas y calidad (BDD, TDD, 80 % de cobertura, ESLint + Prettier, Playwright) proviene de `team-practices.md`.
