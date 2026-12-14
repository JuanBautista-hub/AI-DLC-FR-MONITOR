# Units Generation — Preguntas de descomposición

> Basadas en `components.md` (15 componentes), `decisions.md` (ADR-001..006), `requirements.md` (FR1–FR6) y `stories.md` (US1.1–US6.1). Walking skeleton = **on** (team.md). Las recomendaciones parten de las decisiones ya aprobadas; confirma o corrige.

## Q1. Estrategia de límites de unidad

- A. **Por capacidad/slice funcional (recomendado)**: cada Unit entrega una capacidad de usuario completa de punta a punta (UI + servicio + endpoint si hace falta), alineada con las fases PU1–PU7 y las features FR1–FR6.
- B. Por capa técnica (UI / servicios / servidor por separado).
- C. Por componente individual (1 Unit = 1 componente; ~15 Units).

[Answer]:A

## Q2. Granularidad

- A. **Gruesa (recomendado)**: 7–8 Units que agrupan componentes cohesionados.
- B. Media: ~10–12 Units.
- C. Fina: una Unit por componente.

[Answer]:A

## Q3. Modelo de despliegue de las Units

- A. **Monolítico, un solo artefacto (recomendado)**: todas las Units se entregan en el mismo `aidlc-viewer` (Angular + Express); el "Unit" es de trabajo, no de despliegue.
- B. Híbrido: separar el endpoint de historial como servicio aparte.
- C. Independiente por Unit (no aplica al modelo local actual).

[Answer]:A

## Q4. Orden de dependencias y paralelismo

- A. **Topológico estricto con paralelismo donde no haya arista (recomendado)**: la DAG describe solo dependencias reales; Delivery Planning elige el orden económico.
- B. Solo topológico, sin paralelismo.
- C. Fijar un orden de construcción ya aquí (no recomendado: 2.9 decide el orden).

[Answer]:A

## Q5. Walking skeleton / primera Unit

- A. **Sí (recomendado por team.md)**: la primera Unit es el slice mínimo de extremo a extremo — abrir un `.md` real, renderizarlo seguro (`MarkdownRenderService`), mostrar el índice H1–H6 (`ArtifactAnalyzer` mínimo) y alternar Previa/Raw — que corre de verdad antes de añadir el resto.
- B. No: empezar por la Unit de historial/diff.

[Answer]:A

## Q6. Unit de calidad en CI (US6.1)

- A. **Unit propia de packaging (recomendado)**: una Unit `packaging` que corrige `ci.yml` (cobertura server + lint/format), independiente del resto.
- B. Incluirla dentro de otra Unit.

[Answer]:A

## Consolidated Summary Confirmation

- **Límites**: por capacidad/slice funcional de punta a punta (PU1–PU7 / FR1–FR6).
- **Granularidad**: gruesa, 8 Units.
- **Despliegue**: monolítico, un único artefacto `aidlc-viewer`.
- **Dependencias**: DAG real con paralelismo donde no haya arista; el orden económico lo elige Delivery Planning.
- **Walking skeleton**: on; U1 = slice mínimo E2E (abrir `.md` → render seguro → índice H1–H6 → Previa/Raw).
- **CI**: Unit `packaging` propia para corregir `ci.yml` (US6.1).

[Answer]: Looks correct
