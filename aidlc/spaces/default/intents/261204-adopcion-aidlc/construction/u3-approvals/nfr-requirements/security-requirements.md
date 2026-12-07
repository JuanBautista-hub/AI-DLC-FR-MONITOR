# Security Requirements — U3 (u3-approvals)

Seguridad de la vista de aprobaciones. Deriva de NFR4 (local-first) de `requirements.md`.

Fuentes: `functional-spec.md`, `frontend-components.md`, `requirements.md`, `contract-summary.md` (C1/C2/C3/C4) y `technology-stack.md`.

## NFR4.3 — Exposición de datos y superficies

- La vista es de **solo lectura**: U3 no resuelve aprobaciones (la resolución ocurre en el harness o por el endpoint MCP) ni escribe en el workspace AI-DLC.
- **Sin secretos** en el frontend ni en el bundle.
- **Rutas de documento**: U3 entrega a `DocumentViewerComponent` (U2) el `documentPath` que llega del backend, sin resolverlo ni componer rutas. El confinamiento a la raíz AI-DLC (sin `..` ni segmentos ocultos) es responsabilidad del backend en `GET /api/document` (C1), igual que en U2.
- **Alcance de los datos** (Q1 = A): pendientes e historial abarcan todo el espacio de trabajo y `ApprovalView` no lleva identificador de intent, así que no se puede filtrar por intent. Es aceptable porque el visor es local y opera sobre un único workspace; el modelo compartido C3 no cambia.
- **Aviso de documento ausente** (Q3 = A): una aprobación sin documento (`documentPath` vacío) se marca como «no disponible» sin pedir nada y sin bloquear el resto de la lista (AC3.1.4). Si la ruta existe pero el documento no se puede leer, el aviso lo produce `DocumentViewerComponent` (U2) en su propio estado de error. Ninguna de las dos situaciones exige cambio de contrato: ni C1, ni C3, ni C4 cambian.

## NFR4.4 — Errores

- Las respuestas de error de la API usan **RFC 9457** (`application/problem+json`); la UI no muestra detalles internos (rutas absolutas, stack traces).
- Los errores se presentan con mensajes claros en español. La lista de pendientes ofrece reintento; el historial, no.
- El fallo de una lista no se propaga a la otra: cada lista tiene su propio ciclo de carga y error.

## Amenazas consideradas

| Amenaza | Mitigación |
|---|---|
| Fuga de datos locales | Solo lectura; sin secretos en la UI |
| Documento fuera de la raíz AI-DLC | Confinamiento en el backend (C1); U3 no resuelve ni compone rutas |
| Fuga de detalle interno en errores | RFC 9457 sin internals |
| Exposición de decisiones entre flows | Listas de workspace en un visor local de un único workspace; sin datos personales más allá de títulos y decisiones del propio flujo |
