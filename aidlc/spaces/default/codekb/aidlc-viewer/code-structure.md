# Estructura del código

Un paquete npm privado. Clasificación por responsabilidad; la cobertura exacta de archivos está en [registro](reverse-engineering-timestamp.md).

| Ruta | Clasificación y organización |
|---|---|
| `server.ts`, `server/app.ts`, `server/routes/` | Entrada y controladores HTTP; enrutador central, composición y handlers por dominio. |
| `server/services/` | Casos de uso y parsers: proyecciones AI-DLC, contexto/transporte IA, configuración de proyecto, edición, historial, avisos y terminal. |
| `server/adapters/`, `server/lib/`, `server/infra/` | Puertos y adaptadores MCP/PTY, utilidades HTTP y de disco, configuración y repositorio de ajustes. Los `.d.ts` del servidor declaran contratos. |
| `src/main.ts`, `src/app/app.routes.ts`, `src/app/app-shell/` | Bootstrap, rutas con carga diferida, navegación y ciclo del panel IA. |
| `src/app/<área>/` | Componentes standalone por capacidad, servicios Angular para datos/estado y modelos para adaptar DTOs, resolver rutas o derivar vistas. |
| `public/index.html`, `public/viewer.html`, `web/tailwind.css`, `src/styles.css` | Estáticos y estilos; `public/tailwind.css` se genera en el build CSS. |
| `server/tests/`, `src/app/**/*.spec.ts`, `features/` | Pruebas, fixtures y escenarios Gherkin con steps TypeScript; selección revisada y resto por inventario. |
| `scripts/`, configuración raíz y `.github/workflows/` | Verificación LCOV, integración terminal y configuración de compilación/calidad. |

El servidor mezcla `import`/`export` y CommonJS (`require`/`module.exports`), emitido a `dist` con objetivo ES2022 y `strict: false` (`tsconfig.server.json`). La SPA consume HTTP/SSE a través de servicios y expone estado reactivo mediante signals; `ViewerDataService` transforma DTOs y problemas RFC 9457 mientras el asistente procesa directamente su stream de `fetch`.
