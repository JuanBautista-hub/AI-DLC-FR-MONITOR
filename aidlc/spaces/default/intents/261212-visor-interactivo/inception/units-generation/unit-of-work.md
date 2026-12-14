# Units of Work — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `components.md`, `decisions.md`, `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`.
> Estrategia (Q1=A): límites por capacidad/slice funcional de punta a punta. Granularidad (Q2=A): gruesa, 8 Units.
> Despliegue (Q3=A): monolítico, un único artefacto `aidlc-viewer` (Angular + Express); el Unit es de trabajo, no de despliegue.
> Walking skeleton (Q5=A): **on**; `u1-workspace-skeleton` es el slice mínimo de extremo a extremo.

| Unit ID | Directory | Kind | Complexity | Walking-skeleton |
|---------|-----------|------|-----------|------------------|
| U1 | `u1-workspace-skeleton` | ui | M | Sí (primero) |
| U2 | `u2-schema-filters` | ui | S | — |
| U3 | `u3-edit-drafts` | ui | M | — |
| U4 | `u4-history-diff` | — (sin etiqueta: servidor + UI) | L | — |
| U5 | `u5-block-actions` | ui | M | — |
| U6 | `u6-ai-actions` | ui | S | — |
| U7 | `u7-tools-panel` | ui | M | — |
| U8 | `u8-ci-quality` | packaging | S | — |

## U1 — `u1-workspace-skeleton` (ui)

- **Responsabilidades**: cargar un `.md` real vía `ViewerDataService`/`ViewerStateService`, renderizarlo de forma segura con `MarkdownRenderService` (sanitización XSS, sin ejecutar HTML del documento), mostrar el índice H1–H6 con salto a sección (`OutlinePanelComponent` + `ArtifactAnalyzerService` en su forma mínima: **solo parseo de encabezados y salto**; la validación de invariantes, tareas y filtros llega en U2) y alternar Vista Previa/Raw (`ContentViewComponent`). Es el walking skeleton: UI → rutas HTTP existentes → módulo de render → disco.
- **Paridad y migración (ADR-006)**: `ContentViewComponent` conserva la paridad funcional de `DocumentViewerComponent` usada por Pipeline y Aprobaciones — render de JSON, tablas TSV/CSV, imágenes, HTML en iframe sandbox, zoom 70–200 %, pantalla completa y marcador (`localStorage`) —; tras migrar esos usos a `ContentViewComponent` se elimina `DocumentViewerComponent` (un único dueño del render). Criterio de aceptación: los usos de Pipeline y Aprobaciones siguen funcionando con `ContentViewComponent` antes de borrar el componente legacy.
- **Entrega**: US1.1, US2.1, US5.2. Corre de verdad antes de añadir el resto.
- **Toolbar**: U1 posee la barra superior del workspace: `Buscar` [Exist] se conserva; los toggles `Herramientas IA` [F3] e `Historial` [F3] abren el panel derecho (cuyo contenido y cableado de selector/acciones es U7).
- **Límites**: solo lectura; no edición, ni historial/diff, ni acciones por bloque.
- **Complejidad**: M. **Despliegue**: embebida en `aidlc-viewer`.

## U2 — `u2-schema-filters` (ui)

- **Responsabilidades**: contador de invariantes (US1.2), filtros de tareas pendientes e invariantes (US1.3) y la validación local de invariantes del `ArtifactAnalyzerService` (regla única de una sola línea `<!-- INVARIANT: <texto no vacío> -->`, con línea y motivo) que consume la acción "Verificar Invariantes" (US3.3).
- **Depende de**: U1 (índice y AST).
- **Complejidad**: S. **Despliegue**: embebida.

## U3 — `u3-edit-drafts` (ui)

- **Responsabilidades**: edición dual (`EditorPanelComponent`) y borrador en sesión (`ArtifactDraftService`, dueño exclusivo); conjunto editable (excluye `memory.md`, `aidlc-state.md`, `audit/`) con `Editar (Modo dual)` oculto/deshabilitado en no editables y acciones de consulta activas (US2.3); guardado con `mtime`/token, 409 conserva borrador (US2.4). **Consume la protección 403 existente de `PUT /api/file`** para el conjunto no editable (US5.1 AC5.1.2) sin alterar la protección del backend. La ocultación/deshabilitación del `Editar` **por bloque/sección** según `editable` pertenece a U5 (`BlockActionsComponent`).
- **Depende de**: U1.
- **Complejidad**: M. **Despliegue**: embebida.

## U4 — `u4-history-diff` (service)

- **Responsabilidades**: endpoint de servidor de historial/metadatos (`ArtifactHistoryHandler`: versiones + `branch` o `null`, confinamiento de rutas a `aidlc/`, RFC 9457), su cliente Angular (`VersionHistoryClient`), el motor de diff (`DiffEngine`, librería de diff, estados "sin versión previa", "sin diferencias", "diff truncado", "artefacto ausente") y la pestaña central `Comparar Cambios (Diff)` de `ContentViewComponent` (US2.2, US5.1 AC5.1.1, US5.3).
- **Depende de**: U1. El cableado del selector base/etapa vive en U7.
- **Nota de etiqueta**: sin `kind` porque agrupa una pieza de servidor (endpoint de historial, RFC 9457) y una superficie de UI (pestaña central Diff) en el mismo artefacto monolítico; recibe la matriz completa de artefactos de diseño.
- **Complejidad**: L. **Despliegue**: endpoint en el mismo servidor Express + cliente y pestaña Diff en la app (un único artefacto).

## U5 — `u5-block-actions` (ui)

- **Responsabilidades**: superficie de acciones por bloque/sección (`BlockActionsComponent`): `Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes` (US3.1) e inserción de las plantillas `Interpretations`, `Deviations`, `Tradeoffs`, `Open questions` solo dentro de `Editar` (US3.4). Delega la validación de invariantes en U2 y la edición en U3.
- **Depende de**: U1, U2, U3.
- **Complejidad**: M. **Despliegue**: embebida.

## U6 — `u6-ai-actions` (ui)

- **Responsabilidades**: `AiActionsService` (Preguntar IA / Resumir con el texto del bloque, streaming, error y "IA no configurada") integrado con el `AiAssistantComponent` interno existente (US3.2).
- **Depende de**: U1, U5 (contexto del bloque).
- **Complejidad**: S. **Despliegue**: embebida.

## U7 — `u7-tools-panel` (ui)

- **Responsabilidades**: panel derecho completo (`ToolsPanelComponent`): tarjeta de vinculación intent/rama/etapa/unidad (US4.2), selector histórico/etapa que envía base/etapa al `DiffEngine` (US4.1), acciones de sección —saltar al encabezado, aplicar filtros, abrir una de las 4 acciones— (US4.4) y acciones rápidas al Asistente IA (US4.3).
- **Depende de**: U1, U4 (historial/diff), U5 (acciones de bloque), U6 (acciones de IA).
- **Complejidad**: M. **Despliegue**: embebida.

## U8 — `u8-ci-quality` (packaging)

- **Responsabilidades**: corregir `.github/workflows/ci.yml` para verificar 80 % de cobertura de líneas en Angular **y** en el servidor (`test:server:coverage`), fijar el umbral de cobertura de la app Angular y ejecutar ESLint + Prettier (`npm run lint`, `format:check`) como pasos obligatorios (US6.1).
- **Depende de**: — (independiente).
- **Complejidad**: S. **Despliegue**: pipeline de CI (sin despliegue).

## Propiedad de componentes (15)

> Cada componente tiene una **Unit propietaria única**. "Extiende" lista las Units que añaden capacidad sin ser dueñas del componente. Los componentes existentes reutilizados no se reescriben.

| Component | Unit propietaria | Extiende | Notas |
|-----------|------------------|----------|-------|
| OutlinePanelComponent | U1 | U2 | U1: índice H1–H6 y salto. U2: contador de invariantes y filtros. |
| ArtifactAnalyzerService | U1 | U2 | U1: parseo de encabezados (mínimo). U2: invariantes, tareas y validación. |
| MarkdownRenderService | U1 | — | Render seguro/AST (dueño único). |
| ContentViewComponent | U1 | U4, U5 | U1: formatos + Previa/Raw + controles. U4: pestaña Diff. U5: acciones por bloque. |
| BlockActionsComponent | U5 | — | 4 acciones + plantillas + acciones de sección. |
| DiffEngine | U4 | — | Cálculo de diff. |
| VersionHistoryClient | U4 | — | Cliente del endpoint de historial. |
| ArtifactHistoryHandler | U4 | — | Endpoint de servidor (historial, rama, RFC 9457). |
| EditorPanelComponent | U3 | — | Edición dual y guardado. |
| ArtifactDraftService | U3 | — | Dueño exclusivo del borrador de sesión. |
| ToolsPanelComponent | U7 | — | Vinculación, selector, acciones de sección y acciones rápidas de IA. |
| AiActionsService | U6 | — | Preguntar IA / Resumir. |
| AiAssistantComponent | — (existente, reutilizado) | U6 | Ya existe en `aidlc-viewer`; U6 lo consume. |
| ViewerDataService | — (existente, reutilizado) | U1, U3 | ACL de IO existente; no se reescribe. |
| ViewerStateService | — (existente, reutilizado) | U1, U7 | Estado de vista existente; no se reescribe. |

## Notas de implementación

- Un único repo `aidlc-viewer`; todas las Units salvo U8 tocan `src/app/` y/o `server/` del mismo proyecto.
- U1 debe pasar sus pruebas con el proyecto tal como está (sin código de Units posteriores).
- El endpoint de U4 no modifica el motor `aidlc` (ADR-003).
- Sin multiusuario/tiempo real; sin persistencia en servidor más allá de escribir el archivo.
