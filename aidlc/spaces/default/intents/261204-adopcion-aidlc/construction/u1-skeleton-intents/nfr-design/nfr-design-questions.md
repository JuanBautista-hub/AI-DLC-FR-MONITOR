# NFR Design — U1 (u1-skeleton-intents)

Diseño de los patrones NFR para la unidad de Intents. Ajusta cada `[Answer]:`.

## Q1. [Quality] Diseño de rendimiento

A. Lazy loading del detalle al seleccionar, actualización por SSE sin recarga, render incremental de la lista; sin caché persistente.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q2. [DevSecOps] Diseño de seguridad

A. Validación de entrada, escape de Markdown/HTML en el visor, CSP local, errores RFC 9457 sin internos, rutas confinadas.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Architecture] Componentes lógicos y dominios de fallo

A. La vista de Intents se aísla del backend por la API/SSE; un fallo de la API degrada solo la vista (error/reintento) sin tumbar el shell.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
