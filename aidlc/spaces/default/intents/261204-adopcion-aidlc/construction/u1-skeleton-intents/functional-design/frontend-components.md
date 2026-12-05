# Frontend Components — U1 (u1-skeleton-intents)

Jerarquía de componentes, props/estado, flujos de interacción e integración con la API para la vista de Intents (US1.1, US1.2). Frontend Angular con componentes standalone y servicios de estado (signals).

## Jerarquía

```
AppShellComponent
└── IntentsView (ruta /intents)
    ├── IntentListComponent
    └── IntentDetailComponent
```

Servicios: `ViewerDataService` (ACL HTTP/SSE) y `ViewerStateService` (estado con signals).

## AppShellComponent

- **Props**: ninguna (raíz).
- **Estado**: pestaña activa (routing).
- **Interacción**: navegación por pestañas; `router-outlet`.
- **API**: no llama directamente.

## ViewerDataService

- **Responsabilidad**: adaptar `/api/*` y `/api/events` a view models; anti-corruption layer.
- **Métodos**: `getIntents()`, `getIntentState(id)`, `subscribeEvents()`.
- **Errores**: propaga errores tipados (RFC 9457) al estado.

## ViewerStateService

- **Estado**: `intents`, `selectedIntent`, `loading`, `error`.
- **Signals**: `intents()`, `selected()`, `status()`.
- **Flujo**: unidireccional; los componentes leen signals y despachan acciones de carga/selección.

## IntentListComponent

- **Props**: `intents` (desde el servicio de estado), `query`.
- **Estado**: filtro de búsqueda local.
- **Interacción**: seleccionar un intent (emite el id); búsqueda con validación de entrada (texto libre, recortar espacios).
- **Estados**: vacío, carga, éxito, error, parcial.
- **API**: suscrito a `ViewerStateService`; el refresco llega por SSE.

## IntentDetailComponent

- **Props**: `intent` (seleccionado).
- **Estado**: ninguno propio; deriva del servicio.
- **Interacción**: solo lectura; resalta la etapa activa real.
- **Estados**: vacío (sin etapas), carga, éxito, error, parcial.

## Flujo de interacción

1. `AppShellComponent` monta `IntentsView`.
2. `ViewerDataService.getIntents()` → `ViewerStateService` (carga → éxito/error/vacío).
3. Usuario busca (filtro local) y selecciona un intent → se piden sus etapas (`getIntentState`).
4. `ViewerDetail` muestra fases y etapa activa real; si hay discrepancia estado/audit, gana el audit.
5. Eventos SSE (`sync`/`change`) actualizan el estado sin recargar.

## Validación

- **Búsqueda**: recorta espacios; no hay validación de formato (texto libre).
- **Selección**: id válido del listado.

## Integración con la API

- Contratos C1 (REST de estado reconciliado) y C2 (SSE) de `contract-summary.md`.
- Errores con RFC 9457 (`application/problem+json`).
