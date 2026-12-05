# Security Design — U4 (u4-activity-toasts)

Diseño de seguridad de actividad y toasts (NFR4.3, NFR4.4).

Fuentes: `security-requirements.md`, `functional-spec.md`, `contract-summary.md`.

- Escapado del texto de eventos y toasts al renderizar.
- Sin datos personales en toasts ni logs.
- Solo lectura del workspace.
- Errores RFC 9457 sin detalles internos.
- Toasts con `role`/`aria-live` (status/alert) e icono + texto.
