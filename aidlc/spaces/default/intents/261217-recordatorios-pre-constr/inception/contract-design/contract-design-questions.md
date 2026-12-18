# Preguntas de diseño de contratos

## Q1. [Arquitecto] ¿Qué superficie de API existe fuera del sistema?

¿La API de Pre-Construction tiene consumidores fuera del visor o es interna de la SPA Angular?

- A. La API `/api/pre-construction/...` es interna del visor y la consumen solo las unidades Angular U2/U3; no hay consumidores externos fuera del sistema.
- B. Se documenta además como API pública versionada para clientes externos.
- C. No se define contrato HTTP; solo un contrato de almacén compartido.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q2. [Arquitecto] ¿Qué mecanismo de integración usa cada frontera?

¿Qué contratos formales se definen entre las unidades?

- A. U1↔U2: contrato HTTP JSON síncrono (OpenAPI) más stream SSE nuevo de Pre-Construction (AsyncAPI); U2→U3: contrato de servicio Angular compartido (shared-schema) con los tipos/estado que consume la vista de Diseño.
- B. Solo HTTP síncrono con polling; sin SSE nuevo ni contrato de servicio compartido.
- C. U1↔U2 solo eventos SSE (AsyncAPI) y U2→U3 sin contrato documentado.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q3. [Arquitecto] ¿Qué unidad es dueña de cada contrato?

¿Quién define y mantiene los contratos entre U1, U2 y U3?

- A. U1 (backend) es dueño del contrato HTTP/SSE y del esquema de configuración/artefactos; U2 es dueño del contrato de servicio Angular que expone a U3; los cambios incompatibles se coordinan en el mismo intent actualizando contrato y pruebas.
- B. La SPA (U2/U3) define primero los contratos y U1 se adapta a ellos.
- C. No se asigna dueño a los contratos.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q4. [Arquitecto] ¿Qué política de versionado y cambios incompatibles se aplica?

¿Cómo se versionan los contratos en esta iteración local?

- A. Sin versión en la URL para esta iteración; los campos nuevos son aditivos y los consumidores ignoran campos desconocidos; un cambio incompatible se acuerda entre unidades en el mismo intent y actualiza contrato y pruebas.
- B. Versionado en la URL desde el inicio (`/api/pre-construction/v1/...`).
- C. Sin política definida para esta iteración.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q5. [Arquitecto] ¿Qué comportamiento de errores, timeout y reintentos hay en la frontera HTTP/SSE?

¿Cómo deben fallar y recuperarse las llamadas entre U1 y U2/U3?

- A. HTTP: errores RFC 9457 (`application/problem+json`); el cliente usa un timeout corto (5 s) y ante fallo muestra error y permite reintentar/recargar; las operaciones de configuración son idempotentes (GET/PUT). SSE nuevo: reconexión automática con backoff y estado visible de conexión.
- B. Sin timeouts ni reintentos definidos.
- C. Reintentos automáticos ilimitados en el cliente sin backoff.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q6. [Arquitecto] ¿Qué formato y seguridad tiene el stream SSE nuevo?

¿Cómo se expone y protege el stream SSE de Pre-Construction?

- A. `GET /api/pre-construction/events` (`text/event-stream`) con eventos JSON `reminders` y `artifacts`, heartbeat periódico, misma comprobación de mismo origen/token que la API y reconexión con `Last-Event-ID`.
- B. Un único evento genérico `change` sin datos.
- C. WebSocket en lugar de SSE.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q7. [Arquitecto] ¿Cómo protegemos el SSE nuevo con el token del visor?

En Q6 elegiste que el stream use la misma comprobación de mismo origen y token que la API. El `EventSource` nativo del navegador no permite enviar la cabecera `x-viewer-token`, así que hay que elegir cómo conservar esa protección sin dejar el contrato indefinido.

- A. Cambiar el cliente a streaming con `fetch`, enviar `x-viewer-token` y mismo origen, y gestionar reconexión y `Last-Event-ID` en el cliente.
- B. Mantener `EventSource` y pasar el token como parámetro de URL junto con `intent`, validando ambos en el servidor.
- C. Mantener `EventSource` y proteger el stream solo con la comprobación de mismo origen, como el SSE existente del visor.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A. Streaming fetch (Recommended)
