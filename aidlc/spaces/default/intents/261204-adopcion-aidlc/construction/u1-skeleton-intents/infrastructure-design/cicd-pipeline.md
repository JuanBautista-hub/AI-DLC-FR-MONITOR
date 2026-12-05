# CI/CD Pipeline — U1 (u1-skeleton-intents)

Pipeline de entrega local (Q3 = A): GitHub Actions para calidad en PR; sin deploy automatizado.

## Etapas (GitHub Actions)

| Stage | Command | Gate |
|---|---|---|
| Install | `npm ci` | falla el run si falla |
| Lint | `npm run lint` (ESLint) | bloquea |
| Format | `npx prettier --check .` | bloquea |
| Type check | `npx tsc --noEmit` | bloquea |
| Unit tests | `npm test` (`node:test`) | bloquea |
| BDD | `npx cucumber-js` | bloquea |
| Coverage | cobertura ≥ 80% de líneas en código nuevo | bloquea |
| Build | build Angular (`ng build`) | bloquea |

## Deployment strategy

- **No deploy automatizado**: la herramienta es local. El merge a `main` (PR) es el "release".
- **Rollback**: no aplica (local); se revierte con git.

## Secrets management

- Sin secretos en CI (no hay proveedores ni deploys). Las claves de IA del visor viven en el store local, fuera de CI.

## Mapeo stage → gate

- Todos los gates de calidad bloquean el merge del PR (`main`).
- Coherente con `team.md` (Testing Posture 80%, ESLint+Prettier) y `requirements.md` (FR3/FR4).
