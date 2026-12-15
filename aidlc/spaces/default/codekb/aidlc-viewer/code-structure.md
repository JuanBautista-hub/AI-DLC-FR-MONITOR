# Estructura del código

- `src/app/`: componentes Angular, servicios, modelos y pruebas cercanas; áreas de intents, pipeline, documento, workspace, actividad, aprobaciones, proyecto, IA y terminal.
- `server/routes/`: adaptadores HTTP; `server/services/`: lógica de aplicación; `server/infra/`: configuración y almacenamiento; `server/adapters/`: MCP, puertos y PTY; `server/lib/`: utilidades.
- `server/tests/`: pruebas Node; `features/` y `features/steps/`: escenarios Cucumber y sus pasos.
- `public/`: interfaz anterior; `web/`: fuente CSS; `scripts/`: controles auxiliares.
- `server.ts` inicia `server/app.ts`; este usa `routes.ts` y arranca el watcher.

La clasificación es por directorio; no se ha verificado profundamente cada archivo. Alcance detallado en `reverse-engineering-timestamp.md`.
