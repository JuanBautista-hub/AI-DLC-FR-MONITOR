# Frontend Components — U4 (u4-activity-toasts)

Componentes, props/estado e integración de actividad y toasts (US4.1, US5.1).

## Jerarquía

```
ActivityView (ruta /activity)
└── ActivityFeedComponent
AppShell (overlay)
└── ToastComponent (CDK overlay)
```

## ActivityFeedComponent

- **Props**: `events` (de `ViewerStateService`).
- **Estado**: ninguno propio.
- **Interacción**: solo lectura; `aria-live="polite"` para actualizaciones.
- **Estados**: vacío, carga, éxito, error, parcial.

## ToastComponent

- **Props**: `level` (`info|success|warning|error`), `message`.
- **Estado**: cola de toasts (agrupado/limitado).
- **Interacción**: cerrar con Escape; no roba el foco.
- **Accesibilidad**: `role="status"`/`role="alert"`, icono + texto.

## Integración

- `ViewerDataService`/`ViewerStateService` de U1 (C2/C3).
