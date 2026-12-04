# Code Quality Assessment — aidlc-viewer

## Resumen ejecutivo

Proyecto pequeño, legible y con una separación de módulos razonable para su tamaño. La calidad **estructural** es buena (utilidades tolerantes, rutas seguras, degradación grácil, seguridad local explícita), pero la calidad **verificable** es baja: no hay pruebas, lint, tipado ni CI. La deuda principal es la ausencia de red de seguridad automatizada y la concentración de lógica en dos archivos grandes (`server/ai.js`, `public/index.html`).

## Pruebas

| Aspecto | Estado |
|---|---|
| Directorios de test | Ninguno |
| Frameworks | Ninguno (`jest`, `vitest`, `node:test`, Playwright, etc. no aparecen) |
| Configuración de cobertura | Ausente |
| Cobertura estimada | 0 % verificable |
| Estrategia | No definida |

**Riesgo**: cualquier cambio en parsers de AI-DLC, seguridad de rutas, SSE o la pasarela de IA se valida solo manualmente.

## Linting y formato

- Sin `.eslintrc*`, `eslint.config.*`, `.prettierrc*` ni `.editorconfig`.
- Sin script `lint` en `package.json`.
- Estilo consistente de facto: `'use strict'`, comillas simples, punto y coma, 2 espacios, comentarios en español.

## CI/CD

- No existe `.github/` ni otro pipeline.
- No hay despliegue automatizado; el proyecto se ejecuta localmente con `npm start`.
- El build es solo la compilación de Tailwind (`prestart`).

## Documentación

| Artefacto | Calidad |
|---|---|
| `README.md` | Breve pero útil: requisitos, uso, funciones, estructura y build CSS. |
| Comentarios en código | Buenos a nivel de módulo y decisiones no obvias; sin JSDoc ni tipos. |
| Documentación de API | Ausente (sin OpenAPI/AsyncAPI). |
| Diagramas | No hay diagramas de arquitectura versionados. |
| Mensajes de UI/errores | En español, claros y orientados al usuario. |

## Métricas de tamaño (líneas)

| Archivo | Líneas |
|---|---:|
| `public/index.html` | 1595 |
| `web/tailwind.css` | 634 |
| `server/ai.js` | 467 |
| `server/agent.js` | 278 |
| `server/aidlc.js` | 277 |
| `server/approvals.js` | 259 |
| `server/routes.js` | 247 |
| `server/mcp.js` | 238 |
| `server/activity.js` | 89 |
| `server/config.js` | 84 |
| `server/db.js` | 93 |
| `server/project.js` | 113 |
| `server/watcher.js` | 119 |
| `server/store.js` | 134 |
| `server/app.js` | 31 |
| `server/files.js` | 53 |
| `server/lib/fs-utils.js` | 54 |
| `server/lib/http.js` | 41 |
| `public/viewer.html` | 189 |

Total aproximado del backend: ~2.900 líneas; UI en línea: ~1.500 líneas.

## Indicadores de deuda técnica

| Señal | Ubicación | Impacto |
|---|---|---|
| Ausencia de pruebas | todo el repo | Alto |
| `catch { /* ignore */ }` extendido | `server/*.js`, UI | Medio-alto: errores invisibles |
| Archivo gigante con múltiples responsabilidades | `public/index.html` (UI + lógica + render) | Medio |
| Pasarela IA monolítica | `server/ai.js` | Medio |
| Renderizador Markdown duplicado | `public/index.html` y `public/viewer.html` | Medio |
| Estado global mutable | `server/config.js`, singletons de `store`/`agent`/`watcher` | Medio |
| Catálogo de proveedores hardcodeado | `server/ai.js` | Bajo-medio |
| Números mágicos dispersos | límites de cuerpo, búfer, reintentos, timeouts | Bajo |
| Dependencia de Windows en `killTree` | `server/agent.js:246-252` | Bajo (hay fallback) |
| Supresión manual de warning | `server/db.js:15-24` | Bajo |
| Sin validación por esquema | `server/routes.js` y MCP | Medio |
| Sin tipado | todo el JavaScript | Medio |

## Fortalezas

- **Seguridad local deliberada**: comprobación de `Host`/`Origin`, token de proceso, `resolveSafe`, CSP `sandbox` para HTML crudo, claves de IA separadas por proveedor y nunca devueltas.
- **Degradación grácil**: SQLite→JSON, `node-pty` opcional, vendor con 404 informativo.
- **Utilidades tolerantes**: la lectura de disco no derriba la app ante archivos ausentes.
- **Actualización sin polling**: SSE + watcher con debounce y heartbeat.
- **Separación por responsabilidad** clara para el tamaño del proyecto.
- **Manejo de errores de proveedor IA** con mensajes accionables y reintentos con `Retry-After`.

## Recomendaciones priorizadas

1. **Añadir pruebas** unitarias de `aidlc`, `fs-utils`, `files`, `store` y `ai` (con `node:test` o Vitest) y un smoke test de rutas.
2. **Lint + formato** (ESLint + Prettier) y un script `lint` en CI.
3. **Extraer la UI** de `index.html` a módulos y unificar el renderizador Markdown.
4. **Sustituir `catch` silenciosos** por logging estructurado con contexto.
5. **Inyectar `config`** y aislar singletons para permitir pruebas y concurrencia de proyectos.
6. **Documentar la API** con OpenAPI y validar entradas por esquema.
7. **Registrar el formato del workspace AI-DLC** que consumen los parsers, con pruebas de contrato.
