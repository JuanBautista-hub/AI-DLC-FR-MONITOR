# Decision Log — Ideation

Registro de las decisiones tomadas durante Ideation, con su origen. Fuentes: artefactos de `intent-capture`, `feasibility`, `scope-definition`, `rough-mockups`; validado en `approval-handoff-questions.md`.

| # | Decisión | Origen | Fecha |
|---|----------|--------|-------|
| D1 | El problema central es la navegación/comprensión de artefactos largos (no utilidades avanzadas en sí) | `intent-statement.md`, Q1 | 2026-12-12 |
| D2 | Usuario principal: un desarrollador individual local; cliente final fuera de la primera versión | `intent-statement.md`, Q2/Q12 | 2026-12-12 |
| D3 | El alcance del workflow es `feature`; primera versión persigue las cuatro piezas | `intent-statement.md`, Q9 | 2026-12-12 |
| D4 | Se permiten endpoints de backend nuevos; no se modifica el motor `aidlc` | `feasibility-questions.md` Q1=B | 2026-12-12 |
| D5 | Versionado para "Comparar Cambios" desde el git del proyecto | `feasibility-questions.md` Q2=A | 2026-12-12 |
| D6 | Se permiten librerías ligeras; adoptar una librería Markdown estándar (con AST) y una de diff | `feasibility-questions.md` Q3=A, Q4=B | 2026-12-12 |
| D7 | Herramienta local; sin requisitos regulatorios ni cloud/AWS | `feasibility-questions.md` Q5=A, Q8=A | 2026-12-12 |
| D8 | Must-have = esquema/filtros; Diff y acciones son Should; panel y edición dual Could | `scope-document.md`, Q2 | 2026-12-12 |
| D9 | Secuencia valor primero dentro de dependencias: parser AST primero, luego esquema y acciones por sección | `scope-definition-questions.md` Q3=B, Q4=A | 2026-12-12 |
| D10 | Entregas en 3 fases: lectura/esquema → acciones y Diff → IA y edición dual + panel | `scope-document.md`, `intent-backlog.md` | 2026-12-12 |
| D11 | Fuera de alcance: multiusuario/tiempo real, persistencia en servidor, cambios al motor, exportación/compartición/anotaciones | `scope-document.md`, Q6=A | 2026-12-12 |
| D12 | UI de tres columnas + toolbar; reutilizar estilo existente; desktop-first; accesibilidad básica; reutilizar el asistente IA flotante | `rough-mockups-questions.md` Q1–Q6 | 2026-12-12 |

## Supuestos aceptados

- La línea base de métricas de velocidad se validará contra el flujo actual tras la Fase 1 (supuesto aceptado en `intent-capture`).
- Los servicios de IA existentes bastan para las acciones contextuales (`feasibility-assessment.md`).

## Riesgos abiertos (RAID)

R1 XSS al adoptar librería Markdown; R2 diff de artefactos largos; R3 historial git incompleto; R4 superficie de endpoints nuevos; R5 concurrencia de edición. Mitigaciones en `raid-log.md`.
