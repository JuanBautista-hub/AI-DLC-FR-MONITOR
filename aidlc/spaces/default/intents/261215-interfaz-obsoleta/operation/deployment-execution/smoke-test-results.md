# Resultados de smoke test — acceso al workspace interactivo

Ejecutado el 2026-12-15 contra el servidor local en marcha (`127.0.0.1:5600`), solo con peticiones GET de lectura.

| Comprobación | Petición | Resultado |
|---|---|---|
| Ruta del workspace | `GET /app/workspace` | 200 `text/html` |
| Ruta de Intents | `GET /app/intents` | 200 `text/html` |
| CSS servido = build nuevo | `GET /app/styles-OAY7KR22.css` comparado con `dist/app/browser/styles-OAY7KR22.css` | Idéntico (208 104 bytes) |
| Utilidades de la migración presentes | Búsqueda en el CSS servido de `group-focus-within` y `max-[56rem]` | Presentes |
| API de aprobaciones | `GET /api/approvals` | 200 `application/json` |
| API de actividad | `GET /api/activity` | 200 `application/json` |
| API de IA (configuración) | `GET /api/ai/config` | 200 `application/json` |

**Resultado:** correcto. El servidor sirve el build generado en Build and Test.

**Límite:** estas comprobaciones no evalúan el aspecto visual; la revisión visual con recarga sin caché queda en manos de la persona.
