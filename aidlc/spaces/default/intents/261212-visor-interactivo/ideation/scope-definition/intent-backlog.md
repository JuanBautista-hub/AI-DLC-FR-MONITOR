# Intent Backlog (proto-Units) — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `intent-statement.md`, `feasibility-assessment.md`, `constraint-register.md`, y las respuestas de `scope-definition-questions.md`.

## Criterios de priorización

- **MoSCoW** para la prioridad y **dependencia técnica** para el orden: el parser Markdown con AST es habilitador previo [Q3=B] [Q2=A].
- **Secuencia:** valor primero dentro de las dependencias [Q4=A].

## Proto-Units

| ID | Capacidad | Prioridad | Fase | Depende de | Valor | Notas |
|----|-----------|-----------|------|------------|-------|-------|
| PU1 | Adoptar librería Markdown con AST | Must (enabler) | 1 | — | Habilita esquema/índice y acciones por sección | `marked`/`markdown-it`; sanitizar HTML [viabilidad Q4=B, Q3=A] |
| PU2 | Panel de esquema: índice por encabezados + contador de invariantes + filtros rápidos | Must | 1 | PU1 | Navegación y comprensión de artefactos largos | Usa el AST/encabezados; invariantes por regex `<!-- INVARIANT -->` |
| PU3 | Modos de vista Previa y Raw | Must (base) | 1 | PU1 | Alternar lectura fiel y fuente | Reutiliza `renderMarkdown` reemplazado por la librería |
| PU4 | Diff contra versiones previas | Should | 2 | Endpoint historial git + librería diff | Ver qué cambió entre versiones de la misma etapa | Endpoint nuevo en backend propio; no toca el motor [viabilidad Q2=A, Q1=B] |
| PU5 | Acciones contextuales por bloque/sección: Editar, Preguntar IA, Resumir, Verificar Invariantes | Should | 2–3 | PU1 (anclas) + servicios IA | Actuar sobre el contenido sin salir del visor | Las cuatro acciones entran juntas cuando llega la fase [Q7=A] |
| PU6 | Modo de edición dual (editar + previsualizar) | Could | 3 | PU3 | Edición segura con vista previa | Reutiliza borrador + guardado `mtime`/token [constraint-register TC8] |
| PU7 | Panel lateral AI-DLC: historial/diff entre etapas, vinculación al intent, acciones IA | Could | 3 | PU4 + `/api/intent` + servicios IA | Contexto AI-DLC y salto rápido al Asistente IA | Diff entre etapas distintas (Construcción vs Operación) leyendo sus archivos [feasibility-assessment] |

## Prioridad MoSCoW (resumen)

- **Must-have:** PU1, PU2, PU3.
- **Should-have:** PU4, PU5.
- **Could-have:** PU6, PU7.
- **Won't-have (esta iniciativa):** multiusuario/tiempo real, persistencia en servidor, cambios al motor `aidlc` [Q6=A].

## Secuencia de entrega (3 fases)

1. **Fase 1 — MVP de lectura/esquema:** PU1 → PU2 → PU3.
2. **Fase 2 — Acciones y Diff:** PU4, PU5.
3. **Fase 3 — Integración con IA y edición:** PU6, PU7.

## Notas y supuestos

- Cada proto-Unit se refinará a unidades de trabajo implementables en Units Generation, con su DAG de dependencias.
- Se asume que los servicios IA existentes bastan para PU5/PU7 [feasibility-assessment] [assumption].
- El detalle de archivos a crear/modificar por fase se concretará en Diseño y Code Generation, no en este backlog.
