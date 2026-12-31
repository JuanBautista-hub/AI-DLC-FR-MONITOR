# Infrastructure Design — Preguntas (u1-terminal-skeleton)

Contexto: diseño de infraestructura de U1 `u1-terminal-skeleton` a partir de los diseños NFR (`nfr-design/`), `components.md`, `functional-spec.md` y `contract-summary.md`. El proyecto es una herramienta local (Windows, Node >= 18, Chrome/Edge) sin despliegue, contenedores ni cloud (`requirements.md` NFR6 y `team.md ## Deployment`). Estas preguntas confirman las decisiones de infraestructura que quedan abiertas.

## Q1. [Infraestructura] ¿Confirmamos que la infraestructura de U1 es solo local y sin recursos nuevos?

El proyecto ya se ejecuta en local con `npm start` (compila Tailwind y Angular, compila el servidor y ejecuta `node dist/server.js` en `127.0.0.1:5600`, `PORT` configurable) y la configuración local del visor vive en `data/`.

- A. Sí: un proceso Node/Express local + SPA Angular servida en `/app/`; sin contenedores, sin cloud, sin IaC ni servicios gestionados nuevos; los únicos recursos son el proceso local, `node-pty` del sistema y la configuración local existente en `data/`. (Recomendada)
- B. Añadir un contenedor Docker local para desarrollo/ejecución.
- C. Añadir infraestructura cloud o gestionada nueva (indicar cuál en X).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sí: un proceso Node/Express local + SPA Angular en `/app/`; sin contenedores, cloud, IaC ni servicios gestionados nuevos; solo el proceso local, `node-pty` del sistema y `data/` existente).

## Q2. [Infraestructura] ¿Mantenemos sin cambios el pipeline de CI actual para U1?

`.github/workflows/ci.yml` (Node 22) ya ejecuta en `pull_request` y push a `main`: `npm ci`, lint, `format:check:all`, BDD (`npx cucumber-js`), unitarias Angular, cobertura Angular (80 % con `verify:coverage`), cobertura del servidor (80 % con `test:server:coverage`) y builds Angular/CSS, sin etapas de despliegue.

- A. Sí: mantener el workflow tal cual, sin etapas nuevas ni de despliegue; U1 solo añade pruebas y código que pasan esos gates. (Recomendada)
- B. Añadir una etapa nueva al workflow (indicar cuál y para qué en X).
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Mantener `.github/workflows/ci.yml` tal cual, sin etapas nuevas ni de despliegue; U1 solo añade pruebas y código que pasan esos gates).

## Q3. [Operación] ¿Confirmamos que no se añade monitorización externa y cómo se registran/consultan los errores de U1?

La observabilidad acordada es mínima local (errores al console con el patrón `sendFailure`, estado visible por `GET /api/agent`, sin telemetría ni infraestructura nueva).

- A. Sí: sin APM, Sentry, CloudWatch, Prometheus, dashboards ni alertas; errores del servidor a la consola local (causa interna, sin secretos), estado de salud en `GET /api/agent` y mensajes accesibles en la UI. (Recomendada)
- B. Añadir un servicio de monitorización externo (indicar cuál en X).
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sin monitorización externa: errores del servidor a consola local sin secretos, estado de salud en `GET /api/agent` y mensajes accesibles en la UI).

## Consolidated Summary Confirmation

- Q1: Infraestructura solo local: proceso Node/Express + SPA Angular en `/app/`; sin contenedores, cloud, IaC ni servicios gestionados nuevos; solo el proceso local, `node-pty` del sistema y `data/` existente.
- Q2: Mantener `.github/workflows/ci.yml` sin cambios (sin etapas nuevas ni de despliegue); U1 solo añade pruebas y código que pasan los gates.
- Q3: Sin monitorización externa: errores del servidor a consola local sin secretos, estado de salud en `GET /api/agent` y mensajes accesibles en la UI.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
