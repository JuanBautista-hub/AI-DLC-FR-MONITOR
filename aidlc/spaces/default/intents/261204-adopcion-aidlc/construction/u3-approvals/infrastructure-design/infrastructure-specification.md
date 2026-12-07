# Infrastructure Specification — U3 (u3-approvals)

Infraestructura de la vista de aprobaciones. Modelo local-only (Q1 = A).

Fuentes: `performance-design.md`, `security-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` y `contract-summary.md`.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Proceso Node.js local que sirve el build Angular | Local-first (NFR4) |
| Networking | Loopback `127.0.0.1:5600` | Sin exposición externa |
| Storage | Sistema de archivos local (sin DB externa) | U3 no persiste nada |
| Environments | Solo local (dev) | Q1 = A; sin staging/prod |
| IaC | npm scripts + GitHub Actions; sin IaC cloud | Local-only |
| Resource sizing | Proceso único | Herramienta de escritorio |
| Endpoint amplification | `GET /api/approvals/history` amplía su contrato con `limit`/`offset` en el **mismo proceso** | Decisión de NFR Design (Q1 = A); no hay servicio nuevo ni dueño nuevo del backend |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| — | — | — | No hay servicios cloud (DB, cache, queue, CDN). El backend existente sirve los estáticos y la API/SSE localmente. |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Build Angular (estáticos servidos por el backend) | U1 (scaffold/build) | U2, U3, U4 | Solo lectura vía HTTP local |
| API local `GET /api/approvals` y `GET /api/approvals/history` | Backend (C1) | U1, U3 | HTTP local, solo lectura |
| Stream SSE `/api/events` | Backend (C2) | U1, U2, U3, U4 | HTTP local, solo lectura |

## Notas

- No se introducen contenedores ni entornos cloud (coherente con `team.md` → `## Deployment` y NFR4).
- El único artefacto de build es el de Angular (más el CSS de Tailwind).
- La ampliación de `limit`/`offset` en C1 no tiene dueño asignado en el plan: hasta que lo tenga, es una dependencia pendiente y no un recurso nuevo.
