# Infrastructure Design — U2 (u2-pipeline-document)

Infraestructura de la unidad (deployment local).

## Q1. [Operations] Arquitectura de despliegue

A. Local-only: el backend Node sirve el build Angular en `127.0.0.1:5600`; sin contenedores, cloud ni base de datos externa.
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Q2. [Operations] Monitorización y observabilidad

A. Logs locales y estados de carga/error en la UI; sin stack cloud.
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Operations] CI/CD

A. GitHub Actions: lint + tests (`node:test`/TestBed + Cucumber) + cobertura ≥80% en PR; sin deploy automatizado.
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A
