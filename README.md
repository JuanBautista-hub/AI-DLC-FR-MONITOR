# AI-DLC-FR-MONITOR

Visor/monitor para la estructura **AI-DLC** (intents, fases, módulos, artefactos y auditoría), con edición opcional de `.md`. Interfaz web con **Tailwind** + **Font Awesome**, actualización por eventos (SSE) y panel de **aprobaciones** del motor.

## Requisitos

- Node.js >= 18

## Uso

```bash
npm install
npm start
# http://localhost:5600
```

- Abrir un proyecto concreto: `node server.js "C:\ruta\proyecto"` (la ruta debe contener `aidlc/`).
- También puedes elegir la carpeta desde la UI (se recuerda en `.viewer-state.json`).

## Funciones

- Pipeline (Inception / Construction / Operation) en timeline, con estado real desde el audit.
- Lista de intents con búsqueda; pestañas Módulos, Actividad, Arquitectura y Archivos.
- Tema claro/oscuro; iconos Font Awesome servidos localmente (sin CDN).
- Aprobaciones del motor AI-DLC (lectura) con detalle de artefactos y toasts de eventos.
- MCP en `/mcp` (Streamable HTTP) y puente de eventos para opencode.
- Sin polling: refresco por watcher de archivos + SSE.

## Estructura

- `server.js` → entrada; lógica en `server/` (config, aidlc, project, files, approvals, activity, watcher, routes, mcp, store).
- `public/` → UI (`index.html`, `viewer.html`, `tailwind.css` compilado) y vendor de Font Awesome.
- `web/tailwind.css` → fuente de estilos Tailwind.

## Build CSS

`npm start` compila Tailwind (prestart). Manual: `npm run build:css`.
