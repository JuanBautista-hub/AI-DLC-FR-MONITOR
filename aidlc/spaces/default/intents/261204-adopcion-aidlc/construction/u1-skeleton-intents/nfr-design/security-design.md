# Security Design — U1 (u1-skeleton-intents)

Diseño de seguridad para la vista de Intents, derivado de `security-requirements.md` (NFR4.3, NFR4.4).

## Controles

- **Validación de entrada**: id de intent y término de búsqueda validados/recortados antes de usarlos.
- **Escape de contenido**: el Markdown/HTML de documentos se escapa/sandboxea al renderizar (visor), evitando XSS.
- **CSP local**: el servidor sirve con CSP; HTML crudo en sandbox (postura existente del visor).
- **Errores RFC 9457**: `application/problem+json`; la UI muestra mensajes claros sin rutas ni stacks internos.
- **Rutas confinadas**: las rutas de documento se resuelven dentro de la raíz AI-DLC (sin `..` ni segmentos ocultos).
- **Sin secretos** en el frontend/bundle; solo lectura del workspace.

## Defensa en profundidad

| Capa | Control |
|---|---|
| Cliente | validación y escape |
| Transporte local | `Host`/`Origin`/token (backend) |
| Servidor | confinamiento de rutas, CSP |
| Datos | solo lectura |
