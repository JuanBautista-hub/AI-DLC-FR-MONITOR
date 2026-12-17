# Unit of Work Story Map — Recordatorios opcionales de Pre-Construction

> Fuentes: `requirements.md` (FR1.1–FR4.5), `unit-of-work.md` y `units-generation-questions.md`.

## Mapa requisito → unidad

| ID | Unit ID | Directory |
|---|---|---|
| FR1.1 | U1 | u1-pre-construction-skeleton |
| FR1.2 | U1 | u1-pre-construction-skeleton |
| FR1.3 | U1 | u1-pre-construction-skeleton |
| FR1.4 | U1 | u1-pre-construction-skeleton |
| FR1.5 | U1 | u1-pre-construction-skeleton |
| FR2.1 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR2.2 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR2.3 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR2.4 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR2.5 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR3.1 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR3.2 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR3.3 | U1; U2 | u1-pre-construction-skeleton; u2-pre-construction-banner |
| FR3.4 | U1 | u1-pre-construction-skeleton |
| FR4.1 | U3 | u3-pre-construction-design-view |
| FR4.2 | U3 | u3-pre-construction-design-view |
| FR4.3 | U3 | u3-pre-construction-design-view |
| FR4.4 | U1; U2; U3 | u1-pre-construction-skeleton; u2-pre-construction-banner; u3-pre-construction-design-view |
| FR4.5 | U1; U2; U3 | u1-pre-construction-skeleton; u2-pre-construction-banner; u3-pre-construction-design-view |

## Preocupaciones transversales (NFR)

| ID | Unit ID | Directory |
|---|---|---|
| NFR1 | U2; U3 | u2-pre-construction-banner; u3-pre-construction-design-view |
| NFR2 | U2; U3 | u2-pre-construction-banner; u3-pre-construction-design-view |
| NFR3 | U1; U3 | u1-pre-construction-skeleton; u3-pre-construction-design-view |
| NFR4 | U1 | u1-pre-construction-skeleton |
| NFR5 | U1; U2; U3 | u1-pre-construction-skeleton; u2-pre-construction-banner; u3-pre-construction-design-view |
| NFR6 | U1; U2; U3 | u1-pre-construction-skeleton; u2-pre-construction-banner; u3-pre-construction-design-view |

## Orden de implementación dentro de cada unidad

- **U1 (`u1-pre-construction-skeleton`):** configuración con defaults y validación → persistencia local en disco → máquina de estados y aplicabilidad mínima por intent → ruta HTTP mínima y stream SSE nuevo básico → servicio Angular mínimo y banner mínimo que lo consume (slice demostrable de punta a punta).
- **U2 (`u2-pre-construction-banner`):** servicio ACL completo con consumo HTTP + SSE nuevo → prompts por herramienta y acciones completas → agrupación de ambos recordatorios y confirmaciones → registro en el shell y accesibilidad.
- **U3 (`u3-pre-construction-design-view`):** renderer Mermaid con zoom/pan y fallback → vista de Diseño con estados vacíos/«No aplica» y enlace externo → acción de aprobar → ruta perezosa `/design` y pestaña en el shell.

## Verificación de cobertura

- Los 19 IDs enumerados (FR1.1–FR4.5) están asignados a una o más unidades.
- Cada una de las 3 unidades (U1, U2, U3) tiene al menos una fila asignada.
