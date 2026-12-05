# Domain Design — Preguntas

Diseño de los bloques lógicos del cambio (observabilidad del visor con frontend Angular). Ajusta cada `[Answer]:`.

## Q1. [Architecture] ¿Qué componentes entran en este diseño?

A. Solo los bloques del cambio: vistas Angular de observabilidad (intents, pipeline, aprobaciones, actividad) y los servicios de datos que consumen; el backend existente se trata como dependencia.
B. Re-documentar todos los componentes del visor (frontend Angular + backend existente).
C. Other (please specify)

[Answer]:B

## Q2. [Architecture] ¿Cómo obtiene datos la UI Angular y quién reconcilia el estado real?

A. La UI Angular consume la API HTTP/SSE existente (`/api/*`, `/api/events`); la reconciliación estado/audit sigue en el backend.
B. Añadir endpoints/servicios nuevos para exponer el estado reconciliado (cierre de etapa incluido).
C. Other (please specify)

[Answer]:A

## Q3. [Architecture] ¿Dónde vive la vista de documento (hallazgo crítico R-01)?

A. `DocumentViewerComponent` en Angular, reutilizando un renderizador Markdown del frontend.
B. Reutilizar la `public/viewer.html` actual abierta/embebida desde la UI Angular.
C. Other (please specify)

[Answer]:A

## Q4. [Architecture] ¿Dónde viven las entidades (Intent, Stage, Approval, ActivityEvent, Document)?

A. El backend es dueño de las entidades; el frontend Angular las consume como view models (sin duplicar el modelo de dominio).
B. Modelos de dominio propios en el frontend Angular.
C. Other (please specify)

[Answer]:A

## Q5. [Architecture] ¿Estilo de interacción entre componentes del frontend?

A. Componentes presentacionales + servicios de estado Angular (signals/RxJS) con flujo unidireccional y un servicio de datos que adapta la API (anti-corruption layer).
B. Componentes que llaman directamente a `HttpClient` y gestionan su propio estado.
C. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
