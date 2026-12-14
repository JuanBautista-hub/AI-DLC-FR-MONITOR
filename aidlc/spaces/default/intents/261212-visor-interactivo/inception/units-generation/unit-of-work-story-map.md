# Unit ↔ Story Map — Visor `.md` como espacio de trabajo AI-DLC

> Keyed por `USx.y`. Cada fila nombra el Unit `U{n}` y su directorio que implementa parte del ítem.

| Story | Units | Directorios | Reached through |
|-------|-------|-------------|-----------------|
| US1.1 | U1 | `u1-workspace-skeleton` | — |
| US1.2 | U2 | `u2-schema-filters` | — |
| US1.3 | U2 | `u2-schema-filters` | — |
| US2.1 | U1 | `u1-workspace-skeleton` | — |
| US2.2 | U4; U7 | `u4-history-diff`; `u7-tools-panel` | — |
| US2.3 | U3; U5 | `u3-edit-drafts`; `u5-block-actions` | — |
| US2.4 | U3 | `u3-edit-drafts` | — |
| US3.1 | U5 | `u5-block-actions` | — |
| US3.2 | U6 | `u6-ai-actions` | — |
| US3.3 | U5; U2 | `u5-block-actions`; `u2-schema-filters` | — |
| US3.4 | U5 | `u5-block-actions` | — |
| US4.1 | U7; U4 | `u7-tools-panel`; `u4-history-diff` | — |
| US4.2 | U7 | `u7-tools-panel` | — |
| US4.3 | U7; U6 | `u7-tools-panel`; `u6-ai-actions` | — |
| US4.4 | U7; U5 | `u7-tools-panel`; `u5-block-actions` | — |
| US5.1 | U4; U3 | `u4-history-diff`; `u3-edit-drafts` | — |
| US5.2 | U1 | `u1-workspace-skeleton` | — |
| US5.3 | U4 | `u4-history-diff` | — |
| US6.1 | U8 | `u8-ci-quality` | interface |

## Cobertura por Unit

| Unit | Historias |
|------|-----------|
| U1 | US1.1, US2.1, US5.2 |
| U2 | US1.2, US1.3, US3.3 |
| U3 | US2.3, US2.4, US5.1 |
| U4 | US2.2, US4.1, US5.1, US5.3 |
| U5 | US2.3, US3.1, US3.3, US3.4, US4.4 |
| U6 | US3.2, US4.3 |
| U7 | US2.2, US4.1, US4.2, US4.3, US4.4 |
| U8 | US6.1 |

## Verificación de cobertura

- Las 19 historias (US1.1–US6.1) están asignadas al menos a un Unit.
- Todos los Units (U1–U8) tienen al menos una fila.
- US6.1 (solo `packaging`) declara `Reached through: interface`.
