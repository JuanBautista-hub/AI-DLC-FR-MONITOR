# Phase Check — Ideation → Inception

> Verificación de frontera de fase. Fuentes: `intent-statement.md`, `scope-document.md`, `intent-backlog.md`, `feasibility-assessment.md`, `constraint-register.md`, `wireframes.md`.

## 1. Consistencia Intent → Scope → Intent Backlog

| Chequeo | Resultado |
|---------|-----------|
| El problema del intent se refleja en el alcance | OK — navegación/comprensión de artefactos largos → esquema/filtros como Must-have |
| El alcance respeta el límite de producto (Q8 intent) | OK — sin multiusuario/tiempo real ni persistencia en servidor |
| El intent backlog cubre los cuatro pilares | OK — PU1/PU2/PU3 (Fase 1), PU4/PU5 (Fase 2), PU6/PU7 (Fase 3) |
| Cada proto-Unit traza a una necesidad del intent | OK — esquema→problema central; Diff/acciones/panel→pilares 2–4 |

## 2. Respaldo de viabilidad por ítem de alcance

| Ítem de alcance | Respaldo de viabilidad |
|-----------------|------------------------|
| Esquema/índice + contador de invariantes + filtros (PU2) | Viable inmediato; habilitado por parser AST (PU1) |
| Vista Previa / Raw (PU3) | Viable inmediato (render existente) |
| Parser Markdown con AST (PU1) | Librería ligera permitida (Q3=A, Q4=B) |
| Diff contra versiones de git (PU4) | Endpoint nuevo en backend propio + librería diff; sin tocar el motor (Q1=B, Q2=A) |
| Acciones contextuales (PU5) | Reutiliza servicios IA existentes + guardado existente |
| Edición dual (PU6) | Composición de UI sobre edición/guardado existentes |
| Panel AI-DLC (PU7) | `/api/intent` + `/api/stage` + diff + servicios IA |

## 3. Advertencias

- El diff de artefactos muy largos requiere validación de rendimiento en la Fase 2 (riesgo R2).
- El historial de git por archivo debe confirmarse; si es incompleto, se degrada con aviso (riesgo R3).
- Adoptar la librería Markdown exige sanitización para no reintroducir ejecución de HTML (riesgo R1).

## 4. Aprobación humana

- [x] Revisión de consistencia y respaldo de viabilidad completada.
- [ ] Aprobación de la fase por la persona (se registra en el gate de Approval & Handoff).
