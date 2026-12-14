# Delivery Planning — Preguntas

> Un **Bolt** es una pasada de construcción sobre una o más Units of Work, que termina en algo que corre. La DAG (de 2.7) fija la topología; aquí elegimos el orden económico (valor/riesgo). Recomendaciones basadas en el walk-through previo. Un solo desarrollador, `main` + PR, una sola repo.

## S1. ¿Qué construimos primero?

- A. **Walking skeleton primero, luego lo más arriesgado, con CI temprano (recomendado)**: U1 (slice E2E), luego U8 (CI: cobertura/lint), luego U4 (historial/diff, mayor riesgo), y después el resto.
- B. Lo más valioso primero (esquema/filtros y edición).
- C. Solo un mix sin orden fijo.

[Answer]:A

## S2. ¿Modelo de puntuación?

- A. **WSJF-ligero (valor + urgencia + reducción de riesgo ÷ tamaño), con peso a riesgo y valor (recomendado)**.
- B. Sin modelo formal; a juicio.
- C. Solo risk-first puro.

[Answer]:A

## S3. Tamaño de un Bolt

- A. **Mayormente una Unit por Bolt; agrupar solo Units relacionadas o independientes que conviene entregar juntas (p. ej. U2+U3) (recomendado)**.
- B. Siempre una Unit.
- C. Bolts grandes de varias Units.

[Answer]:A

## S4. ¿Paralelismo?

- A. **Serial (recomendado)**: un solo desarrollador, un solo artefacto; unit-major serial.
- B. Algunos Bolts en paralelo.

[Answer]:A

## S5. Bloqueos externos

- A. **Ninguno (recomendado)**: todo AI-contained; Penpot/Docker se aplazó.
- B. Hay bloqueos externos (descríbelos).

[Answer]:A

## S6. ¿Qué te preocupa más?

- A. **La corrección del endpoint de historial/diff (C2/C2b) y la seguridad/cobertura del render y del CI (recomendado)** → atacar U4 y U8 temprano.
- B. El rendimiento del render/índice en artefactos largos.
- C. Otro.

[Answer]:A

## Consolidated Summary Confirmation

- **Orden**: walking skeleton (U1) → CI (U8) → historial/diff (U4) → resto.
- **Puntuación**: WSJF-ligero con peso a riesgo y valor.
- **Tamaño de Bolt**: mayormente una Unit por Bolt; agrupar relacionadas (U2+U3).
- **Paralelismo**: serial (solo dev, un artefacto).
- **Bloqueos externos**: ninguno (AI-contained).
- **Riesgo principal**: corrección de historial/diff (C2/C2b) y seguridad/cobertura de U4/U8 → atacar temprano.

[Answer]: Looks correct
