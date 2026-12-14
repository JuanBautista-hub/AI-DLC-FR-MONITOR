# Infrastructure Specification — u1-workspace-skeleton

> Unit `u1-workspace-skeleton` (UI). Fuentes: `nfr-design/*`, `functional-spec.md`, `contract-summary.md`, `components.md`, `team.md ## Deployment`.

## Modelo de infraestructura

- **Sin infraestructura cloud**. La herramienta es local: `npm start` compila CSS (Tailwind), la app Angular (`ng build`) y el servidor (TS → CommonJS), y ejecuta `node dist/server.js` en `127.0.0.1:5600` (`PORT` configurable).
- **Sin contenedores** (Docker no instalado; el equipo no los introduce).
- **Sin entornos** staging/producción. Un único entorno de desarrollo local.
- **Servidor**: el Express existente sirve el build Angular bajo `/app/` y la API existente. U1 **no** añade rutas nuevas de servidor; solo consume `GET /api/file`, `/api/intent`, `GET /api/stage`, `GET /raw/<path>`, `GET /api/events`.

## Recursos

| Recurso | Tipo | Notas |
|---------|------|-------|
| Almacenamiento | Árbol de archivos `aidlc/` (fuente de verdad) | El servidor solo lee; U1 no escribe. |
| Artefacto de build | `dist/app/browser/` (Angular) + `dist/server.js` | Generado por `npm run build:app` / `build:server`. |
| Red | `127.0.0.1:5600` | Solo local; sin exposición externa. |
| Datos locales | `data/` (SQLite + respaldo JSON) del servidor | Existente; U1 no lo toca. |

## IAM / secretos

- No aplica (sin AWS/IAM). U1 no maneja credenciales ni el token de escritura.

## Coste

- Cero coste de nube; coste = máquina del desarrollador. No hay recursos facturables.

## Riesgos y supuestos

- El build Angular debe existir (`npm run build:app`) antes de servir; si falta, `/app/` responde `503` (comportamiento existente).
- Despliegue futuro (si se decide distribuir) se planificará aparte; fuera de alcance de U1.
