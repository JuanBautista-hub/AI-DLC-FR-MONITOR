# Design System Mapping — Angular + Tailwind

## Decisión de stack (Q1 = C, Q7 = 3)

El frontend del visor pasa a **Angular con componentes standalone**, lo que introduce un build de frontend (Angular CLI). Esto **supersede** la restricción "sin bundler" y la exclusión "migración a otro stack" de `requirements.md`, y la práctica de UI "JavaScript clásico sin framework ni bundler" de `team-practices.md`. El backend (Node.js/CommonJS, HTTP nativo) no cambia. La actualización de requisitos y de la práctica del equipo se registra en el paso de aprendizajes de esta etapa.

## Mapeo a tecnologías

| Necesidad de diseño | Angular / librería | Notas |
|---|---|---|
| Shell y enrutado | Angular Router + `AppShellComponent` | Pestañas = rutas (`/intents`, `/pipeline`, `/approvals`, `/activity`) |
| Componentes base | Angular standalone components | Un componente por vista (ver `interaction-spec.md`) |
| Estado y datos | Servicios Angular + `HttpClient` + SSE | SSE vía `EventSource` en un servicio |
| Listas, badges, tabs | Angular CDK (a11y, overlay, virtual scroll) | Se evita Angular Material para no duplicar temas |
| Toasts | Angular CDK Overlay | `ToastComponent` |
| Estilos | Tailwind CSS | Se conservan tokens existentes de `web/tailwind.css` |
| Iconografía | Font Awesome (ya usada) | Se mantiene |

## Tokens de diseño

Se conservan los tokens Tailwind existentes (tema claro/oscuro vía `@theme` y `.dark`). Componentes nuevos (Q4 = B):

| Token / clase | Uso |
|---|---|
| `bg-surface`, `text-primary` | Fondos y texto base |
| `border`, `ring` | Bordes y foco (foco visible ≥3:1) |
| `status-active`, `status-done`, `status-skip`, `status-unknown` | Estados de etapa |
| `toast-info|success|warning|error` | Niveles de toast (icono + texto, no solo color) |
| `skeleton` | Placeholder de carga |

## Componentes nuevos (introducidos)

| Componente | Origen | Reutiliza |
|---|---|---|
| `AppShellComponent` | nuevo | tokens de layout |
| `IntentListComponent` | nuevo (reemplaza render de intents vanilla) | tokens de lista |
| `IntentDetailComponent` | nuevo | tokens de timeline |
| `PipelineTimelineComponent` | nuevo | tokens de timeline |
| `StageArtifactsComponent` | nuevo | tokens de lista |
| `ApprovalsPanelComponent` | nuevo | tokens de tarjeta |
| `ApprovalHistoryComponent` | nuevo | tokens de lista |
| `ActivityFeedComponent` | nuevo | tokens de feed |
| `ToastComponent` | nuevo (CDK Overlay) | tokens de toast |

## Formato y convenciones

- Componentes en `kebab-case` de archivo y `PascalCase` de clase.
- Un componente = una responsabilidad; servicios para datos y SSE.
- Los componentes nuevos usan Tailwind; no se introduce un segundo sistema de temas.
- Desktop-first: layout de dos columnas desde `lg` (1024px); se apila por debajo.
