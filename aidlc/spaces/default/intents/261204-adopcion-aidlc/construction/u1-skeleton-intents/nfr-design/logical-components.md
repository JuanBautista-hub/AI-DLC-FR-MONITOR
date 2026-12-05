# Logical Components — U1 (u1-skeleton-intents)

Componentes lógicos, dominios de fallo y blast radius de la vista de Intents.

## Componentes lógicos

- **AppShell / IntentsView** (UI): navegación y vista de Intents.
- **ViewerDataService** (cliente): ACL de la API/SSE.
- **ViewerStateService** (cliente): estado en memoria.
- **API/SSE del backend** (existente): superficie de datos.

## Dominios de fallo y blast radius

| Fallo | Afecta | No afecta | Mitigación |
|---|---|---|---|
| API no responde | vista de Intents (error/reintento) | shell y otras pestañas | estado de error + reintento; degradación local |
| SSE cae | actualizaciones en vivo | datos ya cargados | reconexión; recarga manual |
| Intent ilegible | ese intent | resto de la lista | marca de no disponible (parcial) |

## Aislamiento

- La vista se aísla del backend por la API/SSE: un fallo del backend degrada solo esta vista, sin tumbar el shell.
- Sin recursos compartidos mutables entre unidades en el cliente más allá de los servicios de U1.
