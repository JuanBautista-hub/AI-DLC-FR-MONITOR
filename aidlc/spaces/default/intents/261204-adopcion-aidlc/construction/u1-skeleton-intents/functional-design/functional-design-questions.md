# Functional Design — U1 (u1-skeleton-intents)

Diseño funcional de la unidad U1 (vista de Intents, US1.1/US1.2). Ajusta cada `[Answer]:`.

## Q1. [Product] Flujo principal de la vista de Intents

A. Cargar la lista → seleccionar un intent → ver el detalle con progreso por etapa; refrescar por SSE sin recargar.
B. Otro flujo (describir).
C. Other (please specify)

[Answer]:A

## Q2. [Product] Estados y mensajes de la vista

A. Los cinco estados (vacío, carga, éxito, error, parcial) con mensajes claros y reintento en error.
B. Solo éxito y error.
C. Other (please specify)

[Answer]:A

## Q3. [Product] Estado real y discrepancias

A. Mostrar el estado reconciliado (el evento de audit más reciente gana); si un intent no se puede leer, marcarlo sin romper la lista.
B. Mostrar el estado declarado sin reconciliar.
C. Other (please specify)

[Answer]:A

## Q4. [Product] Componentes frontend de la unidad

A. AppShell + ViewerDataService (ACL) + ViewerStateService (signals) + IntentListComponent + IntentDetailComponent, con props/estado y flujo unidireccional.
B. Otra composición (describir).
C. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
