# Security Design — U2 (u2-pipeline-document)

Diseño de seguridad de pipeline y documento (NFR4.3, NFR4.4).

Fuentes: `security-requirements.md`, `functional-spec.md`, `contract-summary.md`.

## Controles

- **Sanitización/escape** del Markdown renderizado; HTML en sandbox (sin scripts).
- **CSP** servida por el backend; contenido crudo aislado.
- **Rutas confinadas** a la raíz AI-DLC (sin `..` ni segmentos ocultos).
- **Errores RFC 9457** sin detalles internos; documento no disponible → aviso.
- Solo lectura del workspace.

## Defensa en profundidad

| Capa | Control |
|---|---|
| Cliente | escape/sandbox del Markdown |
| Servidor | CSP, confinamiento de rutas |
| Datos | solo lectura |
