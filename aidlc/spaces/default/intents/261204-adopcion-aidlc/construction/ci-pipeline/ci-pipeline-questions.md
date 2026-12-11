# Preguntas y respuestas — CI Pipeline

## Preguntas

1. ¿Qué herramienta de CI se utilizará?
2. ¿Cuál es la estrategia de ramas?
3. ¿Qué gates son obligatorios antes de integrar a `main`?
4. ¿Dónde se publican los artefactos?

## Respuestas derivadas de decisiones vigentes

- Herramienta: no se habilita CI/CD en esta etapa; el proyecto permanece local.
- Ramas: GitHub Flow; `main` es la única rama de larga vida y los cambios llegan mediante pull request.
- Gates: ESLint, Prettier, `npm test`, BDD, build y cobertura mínima de líneas del 80%.
- Artefactos: no se publica ningún artefacto remoto mientras el despliegue siga siendo local.

## Sources

- `aidlc/spaces/default/memory/team.md`
- `aidlc/spaces/default/memory/project.md`
- `aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/build-and-test/build-and-test-summary.md`
