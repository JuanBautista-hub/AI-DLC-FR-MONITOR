# Infrastructure Design — Preguntas (u1-workspace-skeleton)

> Unit de UI. La infraestructura es local (sin nube ni contenedores).

## I1. Modelo de despliegue

- A. **Local en `127.0.0.1:5600`, sin nube ni contenedores; servidor Express existente sirve el build Angular (recomendado)**.
- B. Introducir contenedores.
- C. Introducir entornos staging/producción.

[Answer]:A

## I2. Propiedad del CI

- A. **U1 no edita `ci.yml`; solo satisface los gates (lint, formato, cobertura 80%, BDD). La corrección del workflow es de U8 `u8-ci-quality` (recomendado)**.
- B. U1 edita el workflow de CI.
- C. Sin gates de CI.

[Answer]:A

## Consolidated Summary Confirmation

- **Despliegue**: local en `127.0.0.1:5600`, sin nube ni contenedores; el Express existente sirve el build Angular.
- **CI**: U1 no edita `ci.yml`; solo satisface los gates (lint, formato, 80 % cobertura, BDD). La corrección del workflow es de U8.

[Answer]: Looks correct
