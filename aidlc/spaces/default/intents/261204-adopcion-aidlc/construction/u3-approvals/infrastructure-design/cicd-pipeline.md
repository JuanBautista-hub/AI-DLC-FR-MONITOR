# CI/CD Pipeline — U3 (u3-approvals)

Pipeline de entrega local (Q3 = A): GitHub Actions para calidad en PR; sin deploy automatizado.

## Etapas (GitHub Actions)

| Stage | Command | Gate |
|---|---|---|
| Install | `npm ci` | falla el run si falla |
| Lint | `npm run lint` (ESLint) | bloquea |
| Format | `npx prettier --check .` | bloquea |
| Type check | `npx tsc --noEmit` | bloquea |
| Unit tests | pruebas unitarias de `ApprovalsPanelComponent` y `ApprovalHistoryComponent` (TestBed) | bloquea |
| BDD | `npx cucumber-js` (escenarios de US3.1 y US3.2) | bloquea |
| Coverage | cobertura ≥ 80 % de líneas en código nuevo | bloquea |
| Build | build Angular (`ng build`) | bloquea |

## Deployment strategy

- **No deploy automatizado**: la herramienta es local. El merge a `main` (PR) es el «release».
- **Rollback**: no aplica (local); se revierte con git.
- **Cambio de backend**: la ampliación de `GET /api/approvals/history` con `limit`/`offset` viaja en el mismo PR que la vista y sale del mismo proceso Node; no hay despliegue separado ni coordinated release.

## Secrets management

- Sin secretos en CI (no hay proveedores ni deploys). Las claves de IA del visor viven en el store local, fuera de CI.
- El token de escritura que entrega `GET /api/overview` no se usa ni se persiste en el bundle de la vista.

## Mapeo stage → gate

- Todos los gates de calidad bloquean el merge del PR a `main`.
- Coherente con `team.md` (`## Testing Posture`: 80 %, `## Code Style`: ESLint + Prettier) y `requirements.md` (FR3/FR4).
