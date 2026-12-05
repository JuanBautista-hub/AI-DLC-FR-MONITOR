# NFR Requirements — U1 (u1-skeleton-intents)

Requisitos no funcionales de la vista de Intents (unidad `ui`). Ajusta cada `[Answer]:`.

## Q1. [Quality] Objetivos de rendimiento de la vista de Intents

A. Respuesta local < 200 ms; render inicial < 1 s; actualizaciones por SSE visibles < 1 s.
B. Otros objetivos (describir).
X. Other (please specify)

[Answer]:A

## Q2. [DevSecOps] Seguridad y exposición de datos

A. Datos de solo lectura; sin secretos en la UI; errores RFC 9457 sin detalles internos; rutas de documento confinadas a la raíz AI-DLC.
B. Otra política (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Architecture] Decisión de stack para el frontend

A. Angular standalone + Tailwind + Angular CDK; `node:test` para unitarias y Cucumber.js para BDD.
B. Otro stack (describir).
X. Other (please specify)

[Answer]:A

## Q4. [Quality] Observabilidad de la UI

A. Registrar errores en cliente; exponer estados de carga/error; sin datos personales en logs.
B. Otra política (describir).
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
