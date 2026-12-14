# Tech Stack Decisions — u8-ci-quality

> Unit `u8-ci-quality` (packaging). Fuentes: `team.md ## Testing Posture`/`## Deployment`, `project.md ## Mandated`, `technology-stack.md`.

## Pipeline

| Área | Decisión | Motivo |
|------|----------|--------|
| CI | GitHub Actions (`.github/workflows/ci.yml`, Node 22) | Ya existe; se amplía. |
| Instalación | `npm ci` | Reproducible con el lockfile. |
| Cobertura servidor | `npm run test:server:coverage` (piso 80 % líneas) | team.md/project.md. |
| Cobertura Angular | `ng test --code-coverage` con umbral 80 % (karma coverage threshold) | team.md/project.md. |
| Lint | `npm run lint` (ESLint, flat config) | project.md Mandated. |
| Formato | `npm run format:check` (Prettier) | project.md Mandated. |
| BDD | `npm run test:bdd` (Cucumber) | team.md. |
| Build | `npm run build:app` + `npm run build:css` | gates actuales. |

## Cambios a `ci.yml`

- Añadir pasos `npm run test:server:coverage`, `npm run lint`, `npm run format:check`.
- Fijar umbral de cobertura Angular (80 %) en la configuración de Karma/`angular.json`.
- Añadir `permissions: contents: read` al workflow.

## Restricciones

- No añadir despliegue ni entornos.
- No relajar umbrales para que pase.
