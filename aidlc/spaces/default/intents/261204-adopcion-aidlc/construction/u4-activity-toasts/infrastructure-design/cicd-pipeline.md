# CI/CD Pipeline — U4 (u4-activity-toasts)

Pipeline local (GitHub Actions), sin deploy automatizado.

## Etapas

| Stage | Command | Gate |
|---|---|---|
| Install | `npm ci` | bloquea |
| Lint / Format | ESLint + Prettier | bloquea |
| Type check | `npx tsc --noEmit` | bloquea |
| Unit tests | `npm test` | bloquea |
| BDD | `npx cucumber-js` | bloquea |
| Coverage | ≥ 80% de líneas en código nuevo | bloquea |
| Build | `npm run build:app` | bloquea |

## Deployment

- Sin deploy automatizado (local); el merge a `main` es el release.
- Rollback: git.

## Secrets

- Sin secretos en CI. Las claves de IA viven en el store local, fuera de CI.
