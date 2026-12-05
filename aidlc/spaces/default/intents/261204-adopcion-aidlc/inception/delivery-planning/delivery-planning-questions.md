# Delivery Planning — Preguntas

Planificación de los Bolts (cada Bolt es una pasada de construcción sobre una o más unidades que termina en algo que funciona). Ajusta cada `[Answer]:`.

## Q1. [Delivery] ¿Qué construimos primero?

A. Walking skeleton primero: el primer Bolt es U1 (Intents de punta a punta), luego el resto.
B. Lo más valioso primero.
C. Lo más arriesgado primero.
D. Other (please specify)

[Answer]:A

## Q2. [Delivery] ¿Usamos un modelo de puntuación formal (WSJF: valor y urgencia frente a tamaño)?

A. Sí, WSJF con peso equilibrado (riesgo, valor y tamaño).
B. No; orden por criterio cualitativo (skeleton primero, luego topológico).
C. Other (please specify)

[Answer]:A

## Q3. [Delivery] ¿Qué tamaño tiene un Bolt?

A. Un Bolt por unidad (U1, U2, U3, U4), pequeños y de feedback rápido.
B. Varias unidades relacionadas por Bolt.
C. Slices finos que cruzan unidades.
D. Other (please specify)

[Answer]:A

## Q4. [Delivery] ¿Los Bolts se construyen a la vez o en serie?

A. En serie (uno tras otro), respetando el DAG.
B. En paralelo cuando no hay dependencia.
C. Other (please specify)

[Answer]:A

## Q5. [Delivery] ¿Hay algo externo que nos bloquee (APIs, datos, aprobaciones, otro equipo)?

A. No; todo es local y contenido en el equipo/IA.
B. Sí (describir en Other).
C. Other (please specify)

[Answer]:A

## Q6. [Delivery] ¿Qué te preocupa más de esta construcción?

A. La introducción de Angular y su build.
B. La fiabilidad del estado real (reconciliación estado/audit).
C. La vista de documento y su render.
D. Other (please specify)

[Answer]:B

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
