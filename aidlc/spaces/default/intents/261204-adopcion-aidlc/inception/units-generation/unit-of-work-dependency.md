# Unit Dependency DAG — Observabilidad del visor

Topología de dependencias entre unidades. **Esta etapa describe qué puede depender de qué; la secuencia de entrega (Bolt) la decide Delivery Planning.**

## DAG (prosa)

- `u2-pipeline-document` **depende de** `u1-skeleton-intents`.
- `u3-approvals` **depende de** `u1-skeleton-intents` y `u2-pipeline-document`.
- `u4-activity-toasts` **depende de** `u1-skeleton-intents`.

`u1-skeleton-intents` no depende de ninguna otra.

## Grafo

```mermaid
flowchart LR
  U1[u1-skeleton-intents] --> U2[u2-pipeline-document]
  U1 --> U3[u3-approvals]
  U2 --> U3
  U1 --> U4[u4-activity-toasts]
```

**Texto de respaldo**: U1 es la base (shell y servicios). U2 y U4 pueden construirse en paralelo tras U1; U3 requiere U1 y U2 (reutiliza el visor de documento).

## Oportunidades de paralelismo

- Tras U1: **U2 y U4** no dependen entre sí y pueden construirse en paralelo.
- **U3** espera a U2 (por `DocumentViewerComponent`).

## Puntos de integración entre unidades

- `ViewerDataService` / `ViewerStateService` (definidos en U1) son consumidos por U2, U3 y U4.
- `DocumentViewerComponent` (definido en U2) es consumido por U3.
- La API HTTP/SSE (`/api/*`, `/api/events`) es el contrato con el backend; no cambia.

## Walking skeleton

`u1-skeleton-intents` es el slice integrado: scaffold + shell + servicios + vista de Intents funcionando de punta a punta sobre la API real. Puede ejecutarse antes de las demás unidades.

## Bloque de aristas (fuente de verdad)

```yaml
units:
  - name: u1-skeleton-intents
    kind: ui
    depends_on: []
  - name: u2-pipeline-document
    kind: ui
    depends_on: [u1-skeleton-intents]
  - name: u3-approvals
    kind: ui
    depends_on: [u1-skeleton-intents, u2-pipeline-document]
  - name: u4-activity-toasts
    kind: ui
    depends_on: [u1-skeleton-intents]
```
