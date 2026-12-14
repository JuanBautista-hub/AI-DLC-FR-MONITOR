# Functional Design — Preguntas (u2-schema-filters)

> Unit `u2-schema-filters` (kind `ui`): contador y validación local de invariantes, más filtros de tareas pendientes e invariantes. Fuentes: US1.2, US1.3 y US3.3.

## Q1. [Producto] Composición de filtros

Cuando los filtros «Tareas pendientes» e «Invariantes» están activos al mismo tiempo, ¿qué elementos deben resaltarse? La historia define cada filtro por separado, pero no establece cómo se combinan.

- A. **Cumplen ambos filtros (AND, recomendado)**: resaltar elementos que sean tareas pendientes y tengan una marca de invariante.
- B. Cumplen cualquiera de los filtros (OR): resaltar tareas pendientes o líneas de invariantes.
- C. X. Other (please specify)

[Answer]: A (recomendación aplicada para continuar)
