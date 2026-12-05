# Infrastructure Specification — U2 (u2-pipeline-document)

Infraestructura de la unidad (local-only).

Fuentes: `performance-design.md`, `security-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` y `contract-summary.md`.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Node.js local sirviendo el build Angular | Local-first |
| Networking | Loopback `127.0.0.1:5600` | Sin exposición |
| Storage | Sistema de archivos local | Sin DB externa |
| Environments | Solo local | Sin staging/prod |
| IaC | npm scripts + GitHub Actions | Local-only |
| Sizing | Proceso único | Escritorio |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| — | — | — | Sin servicios cloud; el backend sirve estáticos + API/SSE. |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Build Angular | U1 (scaffold) | U2, U3, U4 | Solo lectura vía HTTP local |
| Servicios `ViewerDataService`/`ViewerStateService` | U1 | U2, U3, U4 | Uso en código (shared schema C3) |
