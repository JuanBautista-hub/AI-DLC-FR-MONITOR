# Infrastructure Design — U3 (u3-approvals)

Infraestructura de la vista de aprobaciones (deployment local). Ajusta cada `[Answer]:`.

## Q1. [Operations] Arquitectura de despliegue

La vista consume `GET /api/approvals`, `GET /api/approvals/history` y el stream SSE de C2, y el historial necesita `limit`/`offset` (decidido en NFR Design). Hay que fijar la arquitectura de despliegue de esta unidad.

A. Local-only: el backend Node ya en ejecución sirve el build Angular en `127.0.0.1:5600`; U3 no añade ningún recurso nuevo (ni contenedor, ni base de datos, ni cola, ni servicio cloud); la ampliación de `GET /api/approvals/history` con `limit`/`offset` se entrega en ese mismo proceso.
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Q2. [Operations] Monitorización y observabilidad

La vista tiene estados que antes no existían, sobre todo el historial a medias (estado parcial cuando queda un tramo por cargar). Hay que decidir qué se mide y cómo se avisa, sin stack cloud.

A. Logs locales y estados visibles en la UI; métricas de cliente para el render (< 1 s) y la latencia de API (< 200 ms); aviso en consola cuando el historial queda en estado parcial por un fallo del endpoint; sin stack cloud (CloudWatch/Prometheus).
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Operations] CI/CD

U3 se integra en el mismo deployable que U1 y U2. Hay que fijar qué etapas bloquean el merge.

A. GitHub Actions sobre el PR: lint (ESLint) + formato (Prettier) + type check + pruebas unitarias (TestBed) + BDD (Cucumber) + cobertura ≥ 80 % del código nuevo + build de Angular; sin deploy automatizado (la herramienta es local).
B. Otro modelo (describir).
X. Other (please specify)

[Answer]:A
