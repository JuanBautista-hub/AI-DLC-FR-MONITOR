# Logical Components — U4 (u4-activity-toasts)

Componentes lógicos, dominios de fallo y blast radius.

## Componentes

- **ActivityView** (UI) — feed.
- **ActivityFeedComponent** (presentacional).
- **ToastComponent** (CDK Overlay, cola limitada).
- Reutiliza `ViewerDataService`/`ViewerStateService` de U1.

## Dominios de fallo

| Fallo | Afecta | No afecta | Mitigación |
|---|---|---|---|
| SSE caído | feed en vivo | datos ya cargados | reconexión; recarga manual |
| Evento ilegible | ese evento | resto del feed | se omite |
| Ráfaga de eventos | toasts | shell | agrupar/limitar |

## Aislamiento

- `ActivityFeedComponent` y `ToastComponent` aislados; un fallo no afecta al shell ni a otras vistas.
