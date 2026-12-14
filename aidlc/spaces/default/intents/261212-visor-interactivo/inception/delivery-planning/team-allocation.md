# Team Allocation — Visor `.md` como espacio de trabajo AI-DLC

> Un **Bolt** es una pasada de construcción sobre una o más Units of Work, que termina en algo que corre.
> Un **mob** es el grupo que construye un Bolt. Esta etapa asigna Bolts a mobs; no decide quién implementa qué Unit.
> La etapa Team Formation no se ejecutó (un solo desarrollador), así que cada Bolt lo construye el agente de desarrollo (IA).

## Asignación

| Bolt | Mob | Notas |
|------|-----|-------|
| B1 `u1-workspace-skeleton` | `aidlc-developer-agent` (IA) | Walking skeleton; una sola persona revisa y aprueba. |
| B2 `u8-ci-quality` | `aidlc-developer-agent` (IA) | Pipeline de calidad. |
| B3 `u4-history-diff` | `aidlc-developer-agent` (IA) | Servidor + cliente; mayor riesgo. |
| B4 `u2-schema-filters` + `u3-edit-drafts` | `aidlc-developer-agent` (IA) | Dos Units relacionadas en un Bolt. |
| B5 `u5-block-actions` | `aidlc-developer-agent` (IA) | Acciones por bloque. |
| B6 `u6-ai-actions` | `aidlc-developer-agent` (IA) | IA con streaming. |
| B7 `u7-tools-panel` | `aidlc-developer-agent` (IA) | Integración final. |

## Notas de ejecución

- Un único artefacto `aidlc-viewer`; sin paralelismo real de personas. La ejecución es **serial**.
- Iteración de Construction: **unit-major serial** (valor por defecto). Cada Bolt pasa por sus etapas de diseño y Code Generation, y luego por su checkpoint verificado.
- Como `## Walking Skeleton` de `team.md` dice "sí", el primer Unit integrado (U1) se completa de extremo a extremo antes que los siguientes.
