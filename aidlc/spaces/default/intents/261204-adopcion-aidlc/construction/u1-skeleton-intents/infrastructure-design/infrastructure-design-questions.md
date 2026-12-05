# Infrastructure Design — U1 (u1-skeleton-intents)

Infraestructura de la unidad de Intents (deployment local). Ajusta cada `[Answer]:`.

## Q1. [Operations] Arquitectura de despliegue

A. Local-only: el backend Node sirve el build Angular en `127.0.0.1:5600`; sin contenedores, ni entornos cloud, ni base de datos externa.
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Q2. [Operations] Monitorización y observabilidad

A. Logs locales y estados de carga/error en la UI; sin stack cloud (CloudWatch/Prometheus/etc.).
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Operations] CI/CD

A. GitHub Actions: lint + tests (`node:test` + Cucumber) + cobertura ≥80% en PR; sin deploy automatizado (local).
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
