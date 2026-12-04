# Technology Stack — aidlc-viewer

## Lenguajes y runtime

| Elemento | Versión / detalle | Evidencia |
|---|---|---|
| Node.js | `>=18` (usa `fetch` global, `crypto.randomUUID`, `AbortController`) | `package.json` `engines` |
| JavaScript | CommonJS (`'use strict'`, `require`, `module.exports`) | todos los `server/*.js` |
| HTML5 | UI sin framework | `public/index.html`, `public/viewer.html` |
| CSS | Tailwind CSS 4 + variables CSS | `web/tailwind.css` |
| Markdown | Parseado por renderizador propio (no dependencia) | `public/index.html` `md()`; `public/viewer.html` |

No hay TypeScript, JSX, Python, Go ni otro runtime.

## Dependencias de ejecución

| Paquete | Versión resuelta | Uso | Criticidad |
|---|---|---|---|
| `@fortawesome/fontawesome-free` | 7.3.1 | Iconos servidos localmente (sin CDN) | Media |
| `@modelcontextprotocol/sdk` | 1.32.2 | Servidor MCP Streamable HTTP | Alta para MCP; carga diferida |
| `@xterm/addon-fit` | 0.10.0 | Ajuste del terminal al contenedor | Media |
| `@xterm/xterm` | 5.5.0 | Terminal web | Media |
| `mermaid` | 12.4.1 | Diagramas en Markdown | Media; carga diferida |
| `node-pty` | 1.1.0 | PTY nativo para el terminal de agente | Opcional; degrada si falta |

## Dependencias de desarrollo

| Paquete | Versión resuelta | Uso |
|---|---|---|
| `@tailwindcss/cli` | 4.3.5 | Compilar `web/tailwind.css` → `public/tailwind.css` |
| `tailwindcss` | 4.3.5 | Motor de estilos y tokens |

## APIs de plataforma utilizadas

| API | Uso |
|---|---|
| `node:http` | Servidor HTTP nativo (`server/app.js`). |
| `node:fs` / `fs.watch` | Lectura, escritura atómica, backups y vigilancia de cambios. |
| `node:path` / `node:os` | Resolución de rutas y `homedir`. |
| `node:crypto` | Token de proceso, UUID de aprobaciones, hash SHA-256 de audit. |
| `node:child_process` | `execFile('taskkill')` para matar el árbol PTY en Windows. |
| `node:sqlite` (`DatabaseSync`) | Backend de persistencia experimental (opcional). |
| `fetch` global | Llamadas a proveedores de IA y listado de modelos. |
| `AbortController` / `AbortSignal` | Cancelación de análisis y esperas con timeout. |
| `TextDecoder` | Decodificación de streams SSE. |
| `process.emitWarning` | Supresión puntual del warning de SQLite. |

## Bibliotecas del cliente (navegador)

| Biblioteca | Carga | Uso |
|---|---|---|
| `EventSource` | Nativa | Conexión SSE a `/api/events`. |
| `fetch` | Nativa | API JSON y streaming de IA. |
| `xterm.js` + `FitAddon` | `/vendor/xterm/*` | Terminal interactivo. |
| `mermaid` | `/vendor/mermaid.js` (dinámica) | Render de diagramas con `securityLevel: strict`. |
| Font Awesome | `/vendor/fontawesome/*` | Iconografía. |
| Tailwind CSS compilado | `/tailwind.css` | Estilos. |

## Build y ejecución

| Script | Comando | Efecto |
|---|---|---|
| `build:css` | `tailwindcss -i ./web/tailwind.css -o ./public/tailwind.css --minify` | Compila y minifica CSS. |
| `build` | `npm run build:css` | Alias de build. |
| `prestart` | `npm run build:css` | Compila CSS antes de arrancar. |
| `start` | `node server.js` | Arranca el servidor en `http://localhost:5600`. |

## Almacenamiento y datos

- **Configuración global**: `data/viewer.db` (SQLite) o `data/viewer.json` (respaldo). Claves: `project.state`, `ai.config`.
- **Estado del visor**: legado `.viewer-state.json` (se importa una vez y se renombra a `.imported`).
- **Estado AI legado**: `.viewer-ai.json` (se importa una vez y se renombra a `.imported`).
- **Backups de edición**: `backups/<timestamp>__<ruta-relativa>`.
- No hay base de datos de negocio ni migraciones.

## Variables de entorno relevantes

| Variable | Efecto |
|---|---|
| `PORT` | Puerto (por defecto 5600). |
| `AIDLC_ROOT` / `PROJECT_ROOT` | Forzar raíz AI-DLC / proyecto. |
| `AIDLC_DATA_DIR` | Directorio alternativo del store persistente. |
| `AIDLC_MCP_TOKEN` | Exigir token en `/mcp`. |
| `AIDLC_MCP_DEBUG` | Logs de depuración MCP. |
| `AIDLC_NO_WATCH` | `1` desactiva el watcher. |
| `AIDLC_WATCH_DEBOUNCE_MS` | Debounce del watcher (por defecto 600). |

## Observaciones de versión

- El `package-lock.json` fija el árbol completo; las versiones de la tabla son las resueltas de primer nivel.
- `node:sqlite` requiere una versión de Node que lo incluya y está marcado como experimental; el código tolera su ausencia.
- `node-pty` es una dependencia nativa: puede fallar la instalación/compilación y el terminal queda no disponible sin impedir el arranque.
- No hay política de actualización ni auditoría de vulnerabilidades en el repositorio.
