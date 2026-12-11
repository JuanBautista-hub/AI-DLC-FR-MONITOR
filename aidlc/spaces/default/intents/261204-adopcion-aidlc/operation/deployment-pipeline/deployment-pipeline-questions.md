# Preguntas y respuestas — Deployment Pipeline

## Preguntas

1. ¿Qué estrategia de despliegue se utilizará?
2. ¿Qué entornos se promocionarán?
3. ¿Qué aprobaciones se requieren para producción?
4. ¿Cuál es el procedimiento de rollback?
5. ¿Qué estrategia de feature flags se utilizará?

## Respuestas confirmadas

- No se habilita CD en el alcance actual.
- Solo existe el entorno local del desarrollador en `127.0.0.1:5600`.
- No existen promociones, aprobaciones de producción ni feature flags operativas.
- La reversión se realiza mediante Git y la reinstalación local de dependencias si aplica.

## Sources

- `aidlc/spaces/default/memory/team.md`
- `aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/ci-pipeline/ci-config.md`

## Consolidated Summary Confirmation

El despliegue permanece exclusivamente local, sin CD remoto, sin promoción entre entornos y sin feature flags operativas. El rollback local se realiza mediante Git y las verificaciones de pruebas, build y disponibilidad local.

Does this all look correct?

[Answer]: Looks correct
