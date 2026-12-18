# Mapa de unidades — Recordatorios opcionales de Pre-Construction

> Fuentes: `requirements.md`, `unit-of-work.md` y `units-generation-questions.md`. No se produjo `stories.md`; el mapa usa los requisitos funcionales y no funcionales.

## Mapa requisito → unidad

| ID | Unit ID | Directory |
|---|---|---|
| FR1.1 | U1 | u1-pre-construction-backend |
| FR1.2 | U1 | u1-pre-construction-backend |
| FR1.3 | U1 | u1-pre-construction-backend |
| FR1.4 | U1 | u1-pre-construction-backend |
| FR1.5 | U1 | u1-pre-construction-backend |
| FR2.1 | U2 | u2-pre-construction-banner |
| FR2.2 | U2 | u2-pre-construction-banner |
| FR2.3 | U2 | u2-pre-construction-banner |
| FR2.4 | U2 | u2-pre-construction-banner |
| FR2.5 | U2 | u2-pre-construction-banner |
| FR3.1 | U2 | u2-pre-construction-banner |
| FR3.2 | U2 | u2-pre-construction-banner |
| FR3.3 | U2 | u2-pre-construction-banner |
| FR3.4 | U2 | u2-pre-construction-banner |
| FR4.1 | U3 | u3-pre-construction-design-view |
| FR4.2 | U3 | u3-pre-construction-design-view |
| FR4.3 | U3 | u3-pre-construction-design-view |
| FR4.4 | U1; U2; U3 | u1-pre-construction-backend; u2-pre-construction-banner; u3-pre-construction-design-view |
| FR4.5 | U3 | u3-pre-construction-design-view |

## Preocupaciones transversales (NFR)

| ID | Unit ID | Directory |
|---|---|---|
| NFR1 | U2; U3 | u2-pre-construction-banner; u3-pre-construction-design-view |
| NFR2 | U2; U3 | u2-pre-construction-banner; u3-pre-construction-design-view |
| NFR3 | U1; U3 | u1-pre-construction-backend; u3-pre-construction-design-view |
| NFR4 | U1 | u1-pre-construction-backend |
| NFR5 | U1; U2; U3 | u1-pre-construction-backend; u2-pre-construction-banner; u3-pre-construction-design-view |
| NFR6 | U1; U2; U3 | u1-pre-construction-backend; u2-pre-construction-banner; u3-pre-construction-design-view |

## Implementación dentro de cada unidad

- **U1 (`u1-pre-construction-backend`):** defaults y validación → persistencia local → máquina de estados/aplicabilidad → lectura segura de artefactos → API HTTP y SSE dedicado.
- **U2 (`u2-pre-construction-banner`):** servicio ACL con HTTP/SSE → prompts y acciones → banner agrupado → integración en el shell y accesibilidad.
- **U3 (`u3-pre-construction-design-view`):** renderer Mermaid y fallback → vista de Diseño con estados vacíos/errores/«No aplica» → enlace externo seguro y acción de aprobar → ruta perezosa y pestaña.

## Verificación de cobertura

- Los 19 identificadores funcionales FR1.1–FR4.5 están asignados a una o más unidades.
- Las seis preocupaciones NFR están asignadas.
- Cada unidad tiene al menos una fila asignada; FR4.4 atraviesa estado del dominio, presentación y aplicación por intent.
