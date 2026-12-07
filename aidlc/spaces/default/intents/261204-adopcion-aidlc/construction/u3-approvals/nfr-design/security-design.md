# Security Design — U3 (u3-approvals)

Diseño de seguridad de la vista de aprobaciones (NFR4.3, NFR4.4).

Fuentes: `security-requirements.md`, `performance-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

## Defensa en profundidad (Q3 = A)

| Capa | Control |
|---|---|
| Cliente | El visor de U2 sanea la salida Markdown/HTML y mantiene Mermaid en `securityLevel: strict`. U3 no renderiza contenido por su cuenta: solo entrega la ruta. |
| Servidor | Los endpoints que consume la vista conservan la comprobación de origen (`sameOrigin`) y el confinamiento de rutas con el mecanismo ya existente en el repositorio (`resolveSafe`: sin rutas absolutas, sin `..`, sin segmentos ocultos). |
| Datos | Solo lectura: U3 no resuelve aprobaciones ni escribe en el workspace; sin autenticación para esta vista; sin usar ni persistir el token de escritura que entrega `GET /api/overview`; sin requisitos de cumplimiento (herramienta local). |
| Alcance | Las listas cubren la raíz AI-DLC activa; al cambiar de raíz (`POST /api/root`, `AIDLC_ROOT`), el panel se recarga y no mezcla decisiones de otro workspace. |

## Controles

- **Render saneado**: la única superficie que renderiza contenido del workspace es `DocumentViewerComponent` (U2, contrato C4); hereda su saneado de Markdown/HTML y su `securityLevel: strict` de Mermaid. U3 no duplica ni evita ese control.
- **Rutas confinadas**: U3 entrega `documentPath` tal cual; quien lo resuelve es el backend con `resolveSafe`. La garantía debe quedar **declarada en el contrato C1** al construirse el endpoint, no darse por hecha.
- **Frontera de origen**: los endpoints que consume la vista conservan la comprobación `sameOrigin` del backend, y C1 debe recogerla.
- **Errores**: RFC 9457 (`application/problem+json`), sin detalles internos en la UI; el aviso de documento no disponible no expone la ruta ni el error del backend.
- **Sin escrituras**: la vista no invoca `POST /api/approvals/:id`; la resolución de aprobaciones ocurre en el harness o por el endpoint MCP.

## Dependencias de contrato

- **C1 (backend)**: debe declarar el confinamiento de rutas (`resolveSafe`) y la comprobación de origen en los endpoints que consume U3.
- **C4 (U2)**: la garantía de render saneado debe quedar explícita en el contrato del visor, porque U3 la da por supuesta al abrir el documento de una aprobación.

## Amenazas consideradas

| Amenaza | Mitigación | Capa |
|---|---|---|
| Inyección de scripts por el contenido del documento | Saneado en el visor de U2 (Markdown/HTML escapados, Mermaid en `securityLevel: strict`); U3 no renderiza contenido propio | Cliente |
| Path traversal fuera de la raíz AI-DLC | `resolveSafe` en el backend, declarado en C1 | Servidor |
| Acceso desde otro origen | `sameOrigin` en el backend, recogido en C1 | Servidor |
| Fuga del token de escritura al bundle | La vista no lo usa ni lo persiste | Datos |
| Mezcla de decisiones entre workspaces | Las listas cubren la raíz activa y se recargan al cambiarla | Alcance |
| Fuga de detalle interno en errores | RFC 9457 sin internals; el aviso de documento no disponible no expone la ruta | Datos |
| Escritura accidental desde la vista | La vista es de solo lectura; no invoca el endpoint de resolución | Datos |
