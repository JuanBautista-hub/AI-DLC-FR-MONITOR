# Dependencias

## Externas
Angular (`core`, `common`, `router`, CDK), RxJS y zone.js sustentan frontend; Express y node-pty el servidor/terminal; Tailwind el CSS; Mermaid, diff y MCP SDK aportan visualización/utilidades. Versiones declaradas en `package.json` y resumidas en `technology-stack.md`.

## Internas
`AppShellComponent` hospeda `RouterOutlet`; rutas cargan vistas. `IntentsViewComponent` compone lista y pipeline. `PipelineViewComponent` usa servicios de estado/datos, timeline, lista de artefactos y document viewer. `WorkspaceViewComponent` consume ViewerDataService y ArtifactAnalyzerService, y compone outline, contenido, editor y herramientas. El servidor agrupa rutas, servicios y adaptadores.

## Scripts
`npm start` compila CSS, Angular y servidor; build/test/lint/formato están declarados en `package.json`.
