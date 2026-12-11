# Plan de incidentes

## Severidades

- **Alta**: el visor no inicia o el flujo principal está bloqueado.
- **Media**: una funcionalidad importante está degradada, pero el sistema inicia.
- **Baja**: defecto menor sin impacto en el flujo principal.

## Respuesta

Diagnosticar, conservar evidencia, aplicar rollback si procede, ejecutar pruebas y documentar la resolución. Un incidente que impida validar el flujo principal requiere postmortem.

## Alcance

No hay producción, usuarios externos, on-call ni servicios cloud en el alcance actual.
