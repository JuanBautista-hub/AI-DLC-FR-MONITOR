# Logical Components — U3 (u3-approvals)

Componentes lógicos, dominios de fallo y blast radius.

Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

## Componentes

- **ApprovalsView** (UI) — ruta `/approvals`.
- **ApprovalsPanelComponent** — lista de pendientes, con estados vacío, carga, éxito, error y parcial.
- **ApprovalHistoryComponent** — historial de decisiones, con estados vacío, carga, éxito, error y **parcial** (tramo cargado frente al total pendiente).
- **Control «ver más»** del historial — pide la siguiente página sobre `GET /api/approvals/history` con `limit`/`offset`.
- Reutiliza `ViewerDataService`/`ViewerStateService` de U1 (C3) y `DocumentViewerComponent` de U2 (C4).

## Dominios de fallo y blast radius

| Fallo | Afecta | No afecta | Mitigación |
|---|---|---|---|
| API de pendientes cae | lista de pendientes | historial, shell, otras vistas | estado de error + reintento en la lista |
| API de historial cae | lista de historial | pendientes, shell, otras vistas | estado de error propio; la vista no se desmonta |
| Documento ausente (`documentPath` vacío) | fila de la aprobación | resto de la lista, historial | aviso en la fila, sin bloquear |
| Documento ilegible (error al abrir) | visor de U2 | panel, historial | error del propio visor (C4); el panel sigue operativo |
| SSE caído | actualización en vivo | contenido ya cargado | reconexión a cargo de U1; la lista conserva lo cargado |
| Fila malformada en la respuesta | esa fila | resto de la lista | fallo localizado, sin estado global de error |

## Aislamiento

- Cada lista es un componente aislado con su propio ciclo de carga y error (Q2 = A): un fallo en una no afecta a la otra ni al shell de navegación.
- `DocumentViewerComponent` queda aislado por el contrato C4 y es reutilizable; su error no bloquea el panel.
- El historial se monta en modo solo lectura: ninguna decisión se edita desde la vista.

## Radios de impacto

- **Vista**: confinado a la pestaña de aprobaciones.
- **Unidad**: confinado a U3; ninguna otra unidad depende de componentes de U3 (U1 aporta los servicios de datos y estado, U2 el visor de documentos).
- **Workspace**: ninguno; U3 no escribe en el workspace AI-DLC.
