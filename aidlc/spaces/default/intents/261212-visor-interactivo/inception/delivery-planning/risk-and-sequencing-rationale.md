# Risk & Sequencing Rationale — Visor `.md` como espacio de trabajo AI-DLC

> Un **Bolt** es una pasada de construcción sobre una o más Units of Work, que termina en algo que corre.
> Heurística: **WSJF-ligero** (Weighted Shortest Job First de Reinertsen/SAFe, simplificado) = (valor + urgencia + reducción de riesgo) ÷ tamaño, con dos overrides explícitos: *walking-skeleton-first* y *risk-first*.
> Tamaño: S=1, M=2, L=3, XL=4.

## Puntuación WSJF-ligera

| Bolt | Valor | Urgencia | Reducción de riesgo | Tamaño | WSJF | Nota |
|------|:-----:|:--------:|:-------------------:|:------:|:----:|------|
| B1 U1 (skeleton) | 5 | 5 | 5 | M(2) | 7.5 | Fuerza el orden (skeleton-first) |
| B2 U8 (CI) | 3 | 4 | 4 | S(1) | **11.0** | Mayor WSJF; calidad temprana |
| B3 U4 (historial/diff) | 4 | 4 | 5 | L(3) | 4.33 | Mayor riesgo; override risk-first |
| B4 U2+U3 | 5 | 4 | 3 | M+S(2.5) | 4.8 | Valor de usuario |
| B5 U5 | 4 | 3 | 3 | M(2) | 5.0 | Depende de U2/U3 |
| B6 U6 | 3 | 2 | 2 | S(1) | 7.0 | Depende de U5 |
| B7 U7 | 4 | 3 | 2 | M(2) | 4.5 | Converge U3/U4/U5/U6 |

## Orden elegido y por qué

1. **B1 (U1) — walking-skeleton-first.** `team.md` afirma construir primero un slice mínimo de extremo a extremo; se resuelve antes que cualquier otro Unit. Prueba que la tubería de render funciona junta.
2. **B2 (U8) — mayor WSJF.** Es la puntuación más alta y no tiene dependencias; adelanta los gates de cobertura/lint a los Bolts siguientes (calidad temprana, riesgo reducido después).
3. **B3 (U4) — risk-first.** Aunque su WSJF es menor, es el mayor riesgo técnico (endpoint nuevo de servidor, lectura git, diff, contratos C2/C2b) y la mayor preocupación declarada (S6=A). Se ataca antes de acumular valor encima.
4. **B4 (U2+U3) → B5 (U5) → B6 (U6).** Orden dictado por la DAG (U5 depende de U2/U3; U6 de U5) y por valor de usuario: esquema/filtros y edición primero, luego acciones, luego IA.
5. **B7 (U7).** Converge U4, U5 y U6; se hace al final para integrar todo el panel.

## Desviaciones del orden topológico

- B2 (U8) es independiente (sin aristas): colocarlo segundo no viola la DAG.
- B3 (U4) y B4 (U2/U3) son hermanos (ambos dependen solo de U1): el orden entre ellos es económico (risk-first sobre B3), no topológico.

## Riesgos y mitigación

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Historial git incompleto o diff incorrecto (C2/C2b) | Alto (bloquea `Comparar Cambios`) | B3 temprano; estados de degradación ("sin versión previa", truncado, ausente) y pruebas contra el repo real. |
| `ng test`/BDD dependen de Chrome/Browser local | Medio (checkpoint) | El comando de verificación corre servidor + Angular + BDD; si un nivel no corre en la máquina, se declara en la aprobación del comando. |
| Sanitización del render (XSS) | Alto (seguridad) | U1 usa `MarkdownRenderService` con sanitización; NFR2 y US5.2 lo cubren con prueba. |
| Cobertura/lint no aplicados | Medio | B2 corrige `ci.yml` antes de acumular código. |
| Migración de `DocumentViewer` (ADR-006) | Medio | U1 conserva paridad y migra Pipeline/Aprobaciones antes de borrar el legacy. |
