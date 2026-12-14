# Unit Dependency DAG — Visor `.md` como espacio de trabajo AI-DLC

> Topología únicamente (esta etapa NO elige el orden de construcción ni la ruta crítica; eso es Delivery Planning, 2.9).
> En el diagrama, `A --> B` significa que **B depende de A** (A precede a B).

## DAG

```mermaid
graph LR
  U1[u1-workspace-skeleton] --> U2[u2-schema-filters]
  U1 --> U3[u3-edit-drafts]
  U1 --> U4[u4-history-diff]
  U1 --> U5[u5-block-actions]
  U2 --> U5
  U3 --> U5
  U1 --> U6[u6-ai-actions]
  U5 --> U6
  U1 --> U7[u7-tools-panel]
  U4 --> U7
  U5 --> U7
  U6 --> U7
```

Bloque de aristas (espejo legible del DAG completo):

```yaml
units:
  - name: u1-workspace-skeleton
    kind: ui
    depends_on: []
  - name: u2-schema-filters
    kind: ui
    depends_on: [u1-workspace-skeleton]
  - name: u3-edit-drafts
    kind: ui
    depends_on: [u1-workspace-skeleton]
  - name: u4-history-diff
    depends_on: [u1-workspace-skeleton]
  - name: u5-block-actions
    kind: ui
    depends_on: [u1-workspace-skeleton, u2-schema-filters, u3-edit-drafts]
  - name: u6-ai-actions
    kind: ui
    depends_on: [u1-workspace-skeleton, u5-block-actions]
  - name: u7-tools-panel
    kind: ui
    depends_on: [u1-workspace-skeleton, u4-history-diff, u5-block-actions, u6-ai-actions]
  - name: u8-ci-quality
    kind: packaging
    depends_on: []
```

## Integraciones entre Units

| Desde | Hacia | Punto de integración |
|-------|-------|----------------------|
| U2 | U1 | Índice y AST compartidos (`ArtifactAnalyzerService` sobre `MarkdownRenderService`) |
| U3 | U1 | `ContentView`/`ViewerDataService` para lectura y guardado |
| U5 | U2, U3 | Validación de invariantes (U2) y apertura del editor (U3) |
| U6 | U5 | Texto del bloque como contexto de IA |
| U7 | U4, U5, U6 | `VersionHistoryClient`/`DiffEngine` (U4), acciones de bloque (U5), `AiActionsService` (U6) |
| U3, U4 | Backend `aidlc-viewer` | Escritura con 403 (U3) y endpoint de historial RFC 9457 (U4) |

## Paralelismo

- Sin arista entre U2, U3, U4 y U8: pueden construirse en paralelo una vez existe U1.
- U8 (`packaging`) es independiente de todas: puede hacerse en cualquier momento.
- U5 requiere U2 y U3; U6 requiere U5; U7 converge U4, U5 y U6.

## Walking skeleton

`u1-workspace-skeleton` es el primer Unit resuelto del DAG y el slice integrado mínimo: abrir un `.md` real, renderizarlo de forma segura, mostrar el índice H1–H6 y alternar Previa/Raw. Corre de extremo a extremo con el proyecto tal como está, sin depender de ninguna otra Unit.
