# Contract Design — Preguntas

Contratos entre unidades y con la superficie externa (API del backend). Ajusta cada `[Answer]:`.

## Q1. [Architecture] ¿Qué superficie externa fijamos como contrato?

A. El contrato HTTP/SSE actual del backend (`/api/*`, `/api/events`), sin cambios de API.
B. Añadir/ajustar endpoints para exponer el estado reconciliado (cierre de etapa incluido).
C. Other (please specify)

[Answer]:B

## Q2. [Architecture] ¿Qué mecanismo de integración usamos por frontera?

A. La UI Angular consume HTTP/SSE existente; entre unidades, servicios de estado compartidos (shared schema); sin gRPC ni eventos nuevos.
B. Otra combinación (describir).
C. Other (please specify)

[Answer]:A

## Q3. [Architecture] ¿Quién posee cada contrato?

A. El backend (`HttpServerRouter`/`AidlcDomainReader`) es dueño del contrato API; U1 es dueño del schema compartido de estado/view models.
B. Other (please specify)

[Answer]:A

## Q4. [Architecture] ¿Política de versionado y cambios rompientes?

A. Cambios aditivos; los consumidores ignoran campos desconocidos; un cambio rompiente de API se coordina con el backend y se versiona.
B. Other (please specify)

[Answer]:A

## Q5. [Architecture] ¿Comportamiento de errores, timeouts y reintentos?

A. Errores HTTP con `{ error: string }`; SSE reconecta; sin reintentos de escrituras; timeouts en llamadas salientes.
B. Other (please specify)

[Answer]:B RFC 9457

## Q6. [Architecture] Aclaración: formato de errores (RFC 9457 frente a `{ error: string }`)

Tu Q5 = B pide RFC 9457 (Problem Details), pero la práctica del equipo dice "Errores HTTP: cuerpo `{ error: string }` con códigos 400/403/404/409/500". ¿Qué hacemos?

A. Adoptar RFC 9457 (`application/problem+json`) para las respuestas de error de la API nueva/reconciliada y actualizar la práctica del equipo.
B. Mantener `{ error: string }` como en la práctica; no adoptar RFC 9457.
C. RFC 9457 solo para los endpoints nuevos/reconciliados; `{ error: string }` para los existentes.
X. Other (please specify)

[Answer]:

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
