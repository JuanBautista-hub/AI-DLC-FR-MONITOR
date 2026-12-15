# Estructura de código

## Organización
- `src/app/`: frontend Angular standalone, separado por intents, pipeline, documento, workspace, aprobaciones, actividad y herramientas.
- `server/`: API Express, rutas, servicios, adaptadores y persistencia/configuración local.
- `features/`: escenarios Cucumber; `public/` y `web/`: recursos estáticos/CSS.

## Patrones
Rutas lazy-loaded, componentes de vista/contenedor y servicios Angular para datos; en workspace, modelos puros y servicios de análisis Markdown. El pipeline compone timeline, artefactos y lector genérico.

## Enrutamiento relevante
`src/app/app.routes.ts`: `/` → `/intents`; `/document` → `DocumentViewerComponent`; `/workspace` → `WorkspaceViewComponent`. `app-shell.component.ts` omite workspace de la navegación. `pipeline-view.component.ts` monta inline el documento con botón para volver.

## Clasificación
Vistas/componentes: `src/app/**/**/*.component.ts`; modelos: `models/`; servicios: `services/`; API: `server/routes/` y `server/services/`; pruebas adyacentes `*.spec.ts` y `server/tests/`.
