# Units Generation — Preguntas

Descomposición del cambio en unidades de trabajo (DAG de dependencias). Ajusta cada `[Answer]:`.

## Q1. [Architecture] ¿Qué estrategia de fronteras de unidades usamos?

A. Vertical por vista de observabilidad: una unidad por vista (Intents, Pipeline, Aprobaciones, Actividad), cada una con su vista Angular y su parte de estado/datos.
B. Por capa: scaffold Angular + servicios, luego vistas, luego documento.
C. Por servicio/despliegue (backend vs frontend).
D. Other (please specify)

[Answer]:A

## Q2. [Architecture] ¿Qué granularidad?

A. Gruesa: 3–4 unidades.
B. Fina: una unidad por historia (8).
C. Other (please specify)

[Answer]:A

## Q3. [Architecture] ¿Cómo tratamos dependencias y paralelismo?

A. Topológico estricto: dependencias explícitas y permitir paralelismo entre unidades independientes.
B. Estrictamente secuencial: una unidad tras otra.
C. Other (please specify)

[Answer]:A

## Q4. [Delivery] ¿Aplicamos walking skeleton en la primera unidad?

El equipo afirmó construir primero un slice mínimo end-to-end. ¿Cuál es?
A. La primera unidad es el slice mínimo: scaffold Angular + shell + servicio de datos/estado + vista de Intents funcionando de punta a punta sobre la API real.
B. No aplicar aquí; construir por capas.
C. Other (please specify)

[Answer]:A

## Q5. [Architecture] ¿Qué modelo de despliegue?

A. Un solo deployable: el backend Node sirve el build Angular (monolito).
B. Frontend y backend desplegados por separado (dos artefactos).
C. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
