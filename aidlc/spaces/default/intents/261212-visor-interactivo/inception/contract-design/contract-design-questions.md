# Contract Design — Preguntas

> Fronteras candidatas desde la DAG de Units: U2→U1, U3→U1, U4→U1, U5→U2/U3, U6→U5, U7→U4/U5/U6 (en proceso Angular) y el frontend↔backend Express (endpoints `/api/file`, `/api/intent`, `/api/stage`, `/api/events`, `/api/ai/analyze` existentes + endpoint nuevo de historial). Recomendaciones basadas en decisiones ya aprobadas.

## Q1. Mecanismo en las fronteras en proceso (Angular servicios/componentes)

- A. **Modelos TypeScript compartidos (shared-schema) (recomendado)**: interfaces/signals tipadas en `*.models.ts`; sin red entre Units del mismo cliente.
- B. Eventos async internos (subject/bus).
- C. Llamadas HTTP internas entre servicios Angular (no aplica).

[Answer]:A

## Q2. Forma del endpoint nuevo de historial/metadatos

- A. **REST síncrono `GET /api/artifact/history?path=…` que devuelve JSON `{ versions: [{revision, commit}], branch: string|null }`, errores RFC 9457 (recomendado)**.
- B. Eventos/streaming.
- C. Otro formato.

[Answer]:A

## Q3. Propiedad de cada contrato

- A. **La Unit proveedora posee el spec; la consumidora lo respeta (recomendado)**.
- B. La consumidora.
- C. Unidad neutral.

[Answer]:A

## Q4. Versionado y cambios incompatibles

- A. **Solo aditivo; los consumidores ignoran campos desconocidos; herramienta local sin versionado formal (recomendado)**.
- B. Versionado semántico de la API.
- C. Sin política.

[Answer]:A

## Consolidated Summary Confirmation

- **Fronteras en proceso (Angular)**: modelos TypeScript compartidos (`*.models.ts`), sin red entre Units del mismo cliente.
- **Endpoint de historial**: REST síncrono `GET /api/artifact/history?path=…` → JSON `{ versions: [{revision, commit}], branch: string|null }`, errores RFC 9457.
- **Propiedad**: la Unit proveedora posee el spec; la consumidora lo respeta.
- **Versionado**: solo aditivo; consumidores ignoran campos desconocidos; herramienta local sin versionado formal.
- **Frontera frontend↔backend**: endpoints existentes (`/api/file`, `/api/intent`, `/api/stage`, `/api/events`, `/api/ai/analyze`) reutilizados sin cambios.

[Answer]: Looks correct
