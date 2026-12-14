# Logical Components — u1-workspace-skeleton

> Fuentes: `functional-spec.md`, `components.md`, `nfr-requirements/*`. Vista de componentes lógicos y dominios de fallo para U1 (UI).

## Inventario

| Componente lógico | Tipo | Responsabilidad | Dominio de fallo |
|-------------------|------|-----------------|------------------|
| `WorkspaceViewComponent` | Componente UI | Orquesta carga y estados; recibe `path`. | Fallo de orquestación → estado `error` de la vista. |
| `WorkspaceToolbarComponent` | Componente UI | Buscar (existente) + toggles IA/Historial. | Fallo de toolbar no impide render. |
| `OutlinePanelComponent` | Componente UI | Índice H1–H6, salto. | Fallo de índice no impide Previa. |
| `ContentViewComponent` | Componente UI | Previa/Raw, formatos, zoom/fullscreen/bookmark. | Fallo de render se aísla aquí. |
| `MarkdownRenderService` | Servicio | AST + sanitización (cacheado). | Excepción capturada → `error`. |
| `ArtifactAnalyzerService` | Servicio | Encabezados (mínimo en U1). | Excepción capturada → índice vacío. |
| `ViewerDataService` (existente) | Servicio | `getDocument(path)` (ACL). | Error de red/400 → `error`. |
| `ViewerStateService` (existente) | Servicio | intent/etapa activos (signals). | — |

## Aislamiento y blast radius

- **Separación parseo/sanitización**: `MarkdownRenderService` separa (a) el parseo a árbol de tokens y (b) la sanitización del HTML. Un fallo de **parseo** degrada tanto la Previa como el índice (mismo árbol); un fallo de **sanitización** degrada solo la Previa.
- **Confinamiento del error**: `WorkspaceViewComponent` captura la excepción de render/parseo y muestra un banner `error` en la vista; `ContentViewComponent` queda vacío con aviso. El índice, si el parseo falló, muestra estado vacío con aviso, pero la toolbar y la navegación siguen operativas.
- **Sin estado global mutable**: contenido y árbol de tokens viven en el componente/servicio con caché por `path`+contenido; no hay singleton mutable compartido entre vistas.
- **Recursos compartidos**: `ViewerDataService` (HTTP) y `ViewerStateService` (signals) son existentes y compartidos; U1 no los muta fuera de la selección de artefacto.
- **Cancelación**: recargar el mismo `path` cancela la petición anterior (sin carreras entre respuestas).

## Fronteras hacia otras Units

- U7 consumirá la toolbar (toggles) para abrir el panel derecho; U1 expone los eventos de la toolbar.
- La migración de `DocumentViewer` (ADR-006) reutiliza `ContentViewComponent` en Pipeline/Aprobaciones.
