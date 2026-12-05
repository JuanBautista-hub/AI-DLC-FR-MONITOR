# Infrastructure Specification — U1 (u1-skeleton-intents)

Infraestructura de la unidad de Intents. Modelo local-only (Q1 = A).

Fuentes: `performance-design.md`, `security-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` y `contract-summary.md`.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Proceso Node.js local que sirve el build Angular | Local-first (NFR4) |
| Networking | Loopback `127.0.0.1:5600` | Sin exposción externa |
| Storage | Sistema de archivos local (sin DB externa) | Sin persistencia nueva |
| Environments | Solo local (dev) | Q1 = A; sin staging/prod |
| IaC | npm scripts + GitHub Actions; sin IaC cloud | Local-only |
| Resource sizing | Proceso único | Herramienta de escritorio |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| — | — | — | No hay servicios cloud (DB, cache, queue, CDN). El backend sirve estáticos y la API/SSE localmente. |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Build Angular (estáticos servidos por el backend) | U1 (scaffold/build) | U2, U3, U4 | Solo lectura vía HTTP local |

## Notas

- No se introducen contenedores ni entornos cloud (coherente con `team.md` → Deployment y NFR4).
- El único artefacto de build es el de Angular (más el CSS de Tailwind).
