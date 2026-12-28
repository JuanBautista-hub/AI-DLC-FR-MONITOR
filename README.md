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
- **IA en vivo** (`/live`): monitor en tiempo real de los pasos de la IA, el archivo que está escribiendo (contenido o diff línea a línea), el texto del asistente y su plan. Es **genérico**: funciona con cualquier IA/CLI mediante hooks, protocolo HTTP o detección automática de cambios en disco.
- MCP en `/mcp` (Streamable HTTP) y puente de eventos para opencode.

## IA en vivo: integración genérica

- **Protocolo** (`POST /api/live/ingest`): acepta un evento o una lista JSON con `type`: `user`, `assistant`, `tool.before`, `tool.part`, `tool.after`, `todo`, `session`, `file.change` o `clear`. Campos comunes: `sessionId`, `agent`, `root` (raíz del proyecto del agente). La actividad se **aísla por proyecto** (`root`): la vista consulta `GET /api/live?project=<raíz>` y `GET /api/live/stream?project=<raíz>` (SSE) con el proyecto activo del visor y solo muestra eventos de ese proyecto; al cambiar de proyecto se reconecta. La demo usa rutas neutrales `demo/...`.
- **Hooks genéricos** (`node scripts/live-hook.mjs`): lee por stdin el JSON estándar de hooks (`hook_event_name`: `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`/`SessionEnd`, con `session_id`, `cwd`, `tool_name`, `tool_input`, `tool_response`, `transcript_path`) y lo traduce al protocolo. También acepta eventos normalizados por stdin o `--send-file <ruta>` / `--send '<json>'` (en PowerShell usa stdin o `--send-file`: el JSON con comillas se escapa mal como argumento nativo). `AIDLC_VIEWER_URL` cambia la URL del visor (por defecto `http://127.0.0.1:5600`). Ejemplo para Claude Code (`.claude/settings.json`):

```json
{
  "hooks": {
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node scripts/live-hook.mjs" }] }],
    "PreToolUse": [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node scripts/live-hook.mjs" }] }],
    "PostToolUse": [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node scripts/live-hook.mjs" }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node scripts/live-hook.mjs" }] }]
  }
}
```

  Cualquier otro CLI puede llamar al mismo script desde su configuración de hooks o enviar eventos JSON directamente.

- **Respaldo universal**: al abrir `/live`, el visor vigila el proyecto activo y publica cambios en disco (`file.change`) de cualquier IA, CLI o editor, con contenido o diff. `AIDLC_NO_WATCH=1` desactiva toda la vigilancia; `AIDLC_NO_LIVE_FS=1` solo la de disco.
- **opencode**: plugin `.opencode/plugin/ai-live-monitor.ts` (streaming parcial y texto enriquecido; requiere reiniciar opencode).
- **Verificación**: `npx tsx scripts/verify-live-bridge.mts` (plugin opencode) y `npx tsx scripts/verify-live-generic.mts` (hooks genéricos + disco).
- Sin polling: refresco por watcher de archivos + SSE.

## Estructura

- `server.js` → entrada; lógica en `server/` (config, aidlc, project, files, approvals, activity, watcher, routes, mcp, store).
- `public/` → UI (`index.html`, `viewer.html`, `tailwind.css` compilado) y vendor de Font Awesome.
- `web/tailwind.css` → fuente de estilos Tailwind.

## Build CSS

`npm start` compila Tailwind (prestart). Manual: `npm run build:css`.
