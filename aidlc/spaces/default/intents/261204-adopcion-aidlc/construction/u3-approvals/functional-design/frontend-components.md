# Frontend Components — U3 (u3-approvals)

Componentes, props/estado e integración de aprobaciones (US3.1, US3.2).

## Jerarquía

```
ApprovalsView (ruta /approvals)
├── ApprovalsPanelComponent
│   └── DocumentViewerComponent (U2, C4)
└── ApprovalHistoryComponent
```

## ApprovalsPanelComponent

- **Props**: `approvals` (de `ViewerStateService`).
- **Estado**: ninguno propio.
- **Interacción**: "Ver documento" abre `DocumentViewerComponent`.
- **Estados**: vacío, carga, éxito, error, parcial (documento no disponible).

## ApprovalHistoryComponent

- **Props**: `decisions` (historial).
- **Estado**: ninguno propio.
- **Estados**: vacío, carga, éxito, error.

## Integración

- Reutiliza `ViewerDataService`/`ViewerStateService` (U1) y `DocumentViewerComponent` (U2, C4).
- Contratos C1 (REST), C3 (view models), C4 (DocumentViewer).
