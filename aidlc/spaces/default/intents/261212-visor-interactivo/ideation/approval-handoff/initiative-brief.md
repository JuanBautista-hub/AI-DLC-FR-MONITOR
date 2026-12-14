# Initiative Brief — Visor `.md` como espacio de trabajo AI-DLC

> Compila los artefactos de Ideation: `intent-statement.md`, `stakeholder-map.md`, `scope-document.md`, `intent-backlog.md`, `feasibility-assessment.md`, `constraint-register.md`, `wireframes.md`. Preguntas de aprobación en `approval-handoff-questions.md`.

## 1. Intent y problema

Convertir el visor de solo lectura de `.md` en un espacio de trabajo interactivo con cuatro pilares: esquema/filtros, modos de vista y edición, acciones contextuales y panel lateral AI-DLC. El problema central es la navegación/comprensión lenta de artefactos largos (`memory.md`) sin índice, contadores ni filtros (fuente: `intent-statement.md`).

## 2. Validación de mercado

No aplica: iniciativa de herramienta interna para un solo desarrollador. Market Research se omitió a propósito (`scope-document.md`, `approval-handoff-questions.md` Q5).

## 3. Viabilidad y riesgos (resumen)

- **Viabilidad:** viable, riesgo medio-bajo. Sin dependencias: esquema/índice, invariantes, filtros, Previa/Raw, acciones sobre texto, edición existente. Librerías nuevas: parser Markdown (AST) y motor de diff. Endpoints nuevos: historial de versiones por git (sin tocar el motor `aidlc`) (fuente: `feasibility-assessment.md`, `constraint-register.md`).
- **Riesgos y mitigaciones:** XSS al adoptar librería Markdown (sanitizar), diff de artefactos largos (limitar/virtualizar), historial git incompleto (degradar con aviso), superficie de lectura de endpoints nuevos (confinar a `aidlc/`, token/sameOrigin), concurrencia de edición (mtime + token/409) — RAID log.

## 4. Límite de alcance

- **Dentro:** cuatro pilares, entregados en 3 fases (lectura/esquema → acciones y Diff → IA y edición dual + panel AI-DLC) (fuente: `scope-document.md`, `intent-backlog.md` PU1–PU7).
- **Fuera:** multiusuario/tiempo real, persistencia en servidor más allá de escribir el archivo, cambios al motor `aidlc`, exportación/compartición/anotaciones.

## 5. Concepto visual

Wireframes y flujo aprobados: layout de tres columnas + toolbar, con marcas `[F2]`/`[F3]`/`[Existente]`; cinco estados; accesibilidad básica (fuente: `wireframes.md`, `user-flow.md`).

## 6. Plan de equipo

Un solo desarrollador local; sin mob ni equipo adicional (fuente: `stakeholder-map.md`, `approval-handoff-questions.md` Q3/Q6).

## 7. Recomendación go/no-go

**GO** — avanzar a Inception (Requisitos). Los riesgos están identificados con mitigación y el alcance está acotado a fases.

## Referencias

`intent-statement.md`, `stakeholder-map.md`, `scope-document.md`, `intent-backlog.md`, `feasibility-assessment.md`, `constraint-register.md`, `wireframes.md`, `user-flow.md`.
