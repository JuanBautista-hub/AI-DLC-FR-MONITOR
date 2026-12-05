# Risk & Sequencing Rationale — Observabilidad del visor

Por qué los Bolts van en este orden: **walking skeleton primero** + **WSJF equilibrado** (Q1 = A, Q2 = A), un Bolt por unidad (Q3 = A), en serie (Q4 = A).

## Heurística

- **Walking skeleton first** (Cockburn): el Bolt 1 es el slice mínimo de extremo a extremo (U1, Intents sobre la API real) que prueba que la arquitectura Angular + API/SSE funciona antes de añadir features.
- **WSJF** (Reinertsen/SAFe): puntuación = (valor de negocio + criticidad temporal + reducción de riesgo) ÷ tamaño. Con peso equilibrado, los Bolts de mayor valor/riesgo van primero.

## Puntuación relativa (WSJF)

| Bolt | Valor | Criticidad | Reducción de riesgo | Tamaño | Orden |
|---|---|---|---|---|---|
| B1 (U1) | Alto (Must) | Alta (base) | Alta (valida Angular + estado real) | L | 1 |
| B2 (U2) | Alto (Must) | Media | Alta (vista de documento) | M | 2 |
| B3 (U3) | Alto (Must) | Media | Media | M | 3 |
| B4 (U4) | Medio (Should/Could) | Baja | Baja | S | 4 |

## Cumplimiento del DAG

El orden respeta `u1 → u2 → u3` y `u1 → u4`. U4 (depende solo de U1) podría ir antes; se coloca al final porque B3 (Must) pesa más que B4 (Should/Could). No hay desviación del orden topológico que requiera justificación adicional.

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Fiabilidad del estado real (reconciliación estado/audit) | Media | Alto | Atacar en B1 (walking skeleton) con el contrato de reconciliación y pruebas BDD; verificar el cierre de etapa desde el audit |
| Introducción de Angular y su build | Media | Medio | B1 establece scaffold, build y entrega desde el backend; validar que compila y se sirve |
| Vista de documento / render Markdown | Media | Medio | B2 dedica una unidad a `DocumentViewerComponent` con sus cinco estados |
| Aprobaciones pendientes con documento | Baja | Medio | B3 reutiliza el documento de B2 |

## Mayor preocupación declarada

Q6 = B: la fiabilidad del estado real. Por eso el Bolt 1 (walking skeleton) la ataca primero, y el contrato C1 fija el estado reconciliado.
