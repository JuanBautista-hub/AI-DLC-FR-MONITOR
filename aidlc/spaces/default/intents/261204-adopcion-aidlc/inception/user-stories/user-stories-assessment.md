# User Stories — Evaluación

## Decisión

**Execute** (ejecutar la etapa de historias de usuario).

## Rationale

El primer cambio adoptado es una **mejora de observabilidad del propio visor**: representar el estado real de los intents, etapas y aprobaciones. Es un cambio **visible para el usuario** de la herramienta (el desarrollador/operador), con varios perfiles de usuario y lógica de presentación no trivial. Las historias de usuario aportan valor al fijar el "para qué" de cada vista y criterios de aceptación verificables.

Además, la adopción de AI-DLC se apoya en la validación del flujo sobre trabajo brownfield; historias claras y trazables a los requisitos (FR/NFR) forman parte de esa evidencia de adopción.

## Factores considerados

- **Tipo de proyecto**: brownfield; monolito modular Node.js (`code-structure.md`).
- **Superficie de usuario**: la UI web del visor (`public/index.html`) y sus componentes de estado (intents, pipeline, actividad, aprobaciones).
- **Complejidad**: media; múltiples vistas y datos derivados del audit y del estado, con SSE.
- **Perfiles**: desarrollador/operador de AI-DLC, equipo/mob en pantalla compartida, agentes/integraciones locales por MCP.

## Áreas donde las historias aportan más valor

- Claridad del "para qué" de cada vista de observabilidad (estado real de intents, etapas y aprobaciones).
- Criterios de aceptación BDD (Given/When/Then) que alimentan las pruebas Cucumber.js.
- Priorización MoSCoW para acotar la frontera del primer cambio y su MVP.
