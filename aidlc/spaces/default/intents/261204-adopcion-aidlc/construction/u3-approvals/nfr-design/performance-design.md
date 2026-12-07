# Performance Design — U3 (u3-approvals)

Diseño de rendimiento de la vista de aprobaciones (NFR4.2).

Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

## Estrategias

- **Carga por lista**: pendientes e historial se piden por separado y resuelven su propio ciclo de carga y error; una lista no bloquea a la otra ni al shell de navegación.
- **Refresco por SSE**: un evento de C2 (`sync` o `approval`) invalida solo la lista que le corresponde y se refleja sin recargar la página.
- **Historial paginado** (Q1 = A): la vista pide las 100 decisiones más recientes con `limit`/`offset` sobre `GET /api/approvals/history` y ofrece un control «ver más» que pide la siguiente página. El estado **parcial** del historial distingue «tramo cargado» de «total pendiente».
- **Sin caché persistente**: el estado vive en las señales de `ViewerStateService` (U1); no hay caché en disco ni en el navegador. El historial ya cargado se conserva en memoria mientras se pide la siguiente página.
- **Render localizado**: la llegada de un evento que afecta a una sola fila no vuelve a renderizar la lista entera.

## Dependencias de contrato

- **C1 (backend, `GET /api/approvals/history`)**: debe admitir `limit`/`offset` para que el control «ver más» tenga de dónde pedir. Hoy C1 no lo declara y **ninguna de las cuatro unidades del plan es dueña del backend** (todas son de tipo `ui`), así que la ampliación queda registrada como dependencia del backend, con dueño por asignar.
- **Diseño funcional de U3**: el estado parcial del historial y el control «ver más» no están en `functional-spec.md` ni en `frontend-components.md`, que hoy solo contemplan vacío, carga, éxito y error. Esa revisión del diseño funcional de U3 queda pendiente de resolverse en la puerta de aprobación de Functional Design.
- **Mockups**: `mockups.md` e `interaction-spec.md` ya prevén el «historial parcial»; el diseño de U3 pasa a coincidir con ellos.

## Presupuestos

- API < 200 ms (también cada página del historial).
- Render inicial de pendientes e historial < 1 s.
- Reflejo de un evento SSE < 1 s.
