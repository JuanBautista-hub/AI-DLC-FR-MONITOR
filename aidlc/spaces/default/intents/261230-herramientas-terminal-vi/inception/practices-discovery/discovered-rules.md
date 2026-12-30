# Reglas descubiertas — herramientas-terminal-vi

> Integración de `practices-discovery` tras la entrevista: la persona confirmó mantener solo las cuatro reglas duras `ALWAYS` ya afirmadas en `aidlc/spaces/default/memory/project.md#Mandated` y en las correcciones de `team.md`, y `## Forbidden` vacío (Q6 = A). Las exclusiones de alcance de este intent permanecen en `ideation/scope-definition/scope-document.md` y no se promueven a reglas duras. La promoción a `project.md` es un paso posterior del motor.

## Mandated

- ALWAYS mantener un piso de 80 % de cobertura de líneas antes de integrar un cambio a `main`, verificado en CI sobre la app Angular y sobre el servidor. (project.md, affirmed 2026-12-04; reconfirmado 2026-12-12)
- ALWAYS validar y formatear el código con ESLint + Prettier antes de integrar un cambio, con lint y `format:check` ejecutados en CI. (project.md, affirmed 2026-12-04; CI obligatorio confirmado 2026-12-12)
- ALWAYS construir el frontend del visor con Angular y componentes. (team.md, learned 2026-12-05; reconfirmado 2026-12-12)
- ALWAYS usar RFC 9457 (`application/problem+json`) para las respuestas de error de la API. (team.md, learned 2026-12-05; affirmed 2026-12-12)

## Forbidden

None.
