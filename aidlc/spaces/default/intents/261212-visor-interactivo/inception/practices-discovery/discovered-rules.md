# Reglas descubiertas — visor-interactivo

> Solo restricciones duras ya declaradas por la persona: las afirmadas en la memoria
> del space (`project.md` y las correcciones de `team.md`) y las reconfirmadas en la
> entrevista de este intent (Q1 = A, Q2 = B con Q4 = A, Q3 = A). No se añaden reglas
> nuevas aquí: la memoria es la fuente y la promoción es un paso posterior del motor.

## Mandated

- ALWAYS mantener un piso de 80 % de cobertura de líneas antes de integrar un cambio a `main`, verificado en CI sobre la app Angular y sobre el servidor. (project.md, affirmed 2026-12-04; reconfirmado en la entrevista Q2 = B con Q4 = A)
- ALWAYS validar y formatear el código con ESLint + Prettier antes de integrar un cambio, con lint y `format:check` ejecutados en CI. (project.md, affirmed 2026-12-04; CI obligatorio confirmado en la entrevista Q4 = A)
- ALWAYS construir el frontend del visor con Angular y componentes. (team.md, learned 2026-12-05; reconfirmado en la entrevista Q3 = A)
- ALWAYS usar RFC 9457 (`application/problem+json`) para las respuestas de error de la API. (team.md, learned 2026-12-05)

## Forbidden

None.
