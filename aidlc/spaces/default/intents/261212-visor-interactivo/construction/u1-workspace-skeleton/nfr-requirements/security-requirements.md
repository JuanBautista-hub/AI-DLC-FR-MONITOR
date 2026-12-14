# Security Requirements — u1-workspace-skeleton

> Fuentes: `requirements.md` (NFR2, NFR3, NFR6), `functional-spec.md`, `contract-summary.md` (C1, C3), `components.md` (ADR-001/ADR-004). Unit de UI de solo lectura.

## Seguridad

| ID | NFR | Requisito | Control | Verificación |
|----|-----|-----------|---------|--------------|
| SR1 | NFR2.1 | El HTML del documento nunca se ejecuta | `MarkdownRenderService` sanitiza con `DOMPurify` el HTML de `marked`; **nunca** se usa `bypassSecurityTrustHtml` con contenido del documento | Prueba XSS (`<script>`, `onerror=`, `javascript:`) → ausente en la salida (AC5.2.1). |
| SR2 | NFR2.2 | HTML de `/raw` no ejecuta scripts | `/raw` responde con `CSP sandbox` sin `allow-scripts` (`server/services/files.ts`) | Inspección de cabeceras; iframe sandbox. |
| SR3 | NFR2.3 | Confinamiento de rutas | El servidor resuelve `path` con `resolveSafe` (raíz `aidlc/`, rechaza `..`, ocultos y symlinks) | Pruebas de servidor (`fs-utils`, `files-save`). |
| SR4 | NFR2.4 | Sin secretos en el cliente | El token `x-viewer-token` solo se usa en escritura (U3); U1 no escribe ni lo persiste | Revisión; sin `localStorage` de token en U1. |
| SR5 | NFR2.5 | Solo lectura | U1 no ofrece guardado ni edición | Revisión; sin `PUT` en U1. |
| SR6 | NFR2.6 | Errores sin fuga | Errores API en RFC 9457; UI muestra `title`/`detail` sin trazas | Prueba de mapeo de error a `error`/`partial`. |
| SR7 | NFR3.1 | Accesibilidad básica | Teclado, foco visible, contraste 4.5:1, landmarks | Checklist de accesibilidad de `refined-mockups`. |

## Observabilidad (NFR6)

| ID | NFR | Requisito | Control | Verificación |
|----|-----|-----------|---------|--------------|
| OB1 | NFR6.1 | Estados de UI visibles | La vista expone `empty`, `loading`, `preview`, `raw`, `partial`, `error` con mensajes claros (FR de UI) | Prueba de componente por estado. |
| OB2 | NFR6.2 | Errores registrados en cliente | Los fallos de carga/refresco se registran en consola con contexto (path, código) sin datos sensibles | Revisión + prueba que asegura el log en fallo. |
| OB3 | NFR6.3 | Degradación con aviso | Un fallo de refresco SSE pasa a `partial` sin romper la vista | Prueba de refresco fallido. |

## Amenazas consideradas

- **XSS por Markdown**: sanitización con DOMPurify (SR1).
- **Path traversal**: mitigado en servidor (SR3).
- **Fuga de token**: U1 no maneja escritura (SR4/SR5).

## Aceptado como riesgo

- Herramienta local (`127.0.0.1`); sin multiusuario ni exposición de red.
