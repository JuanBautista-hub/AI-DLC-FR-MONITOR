# Build Instructions — recordatorios-pre-construction

> Fuentes: `aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u1-pre-construction-backend/code-generation/code-summary.md`, `.../u1-pre-construction-skeleton/code-generation/code-summary.md`, `.../u2-pre-construction-banner/code-generation/code-summary.md`, `.../u3-pre-construction-design-view/code-generation/code-summary.md` y `aidlc-state.md`.
> Proyecto: AI-DLC Viewer (Node 22 + Express en TypeScript CommonJS y SPA Angular 20 con componentes standalone y signals). Ejecución local en `127.0.0.1:5600`.

## Requisitos previos

- Node.js 22 (el workflow de CI del proyecto usa Node 22; `package.json` declara `node >=18`).
- npm. Dependencias ya instaladas en el entorno de desarrollo; para una instalación limpia:

```bash
npm ci
```

- No se requieren variables de entorno obligatorias para compilar. `PORT` es configurable (por defecto `5600`); las pruebas de servidor usan `AIDLC_ROOT` / `AIDLC_DATA_DIR` con directorios temporales dentro del proyecto cuando lo necesitan.
- El servidor sirve el asset vendor de Mermaid desde `node_modules/mermaid/dist/mermaid.min.js` en `/vendor/mermaid.js` (`server/routes/routes.ts`), por lo que `npm ci` (o `npm install`) debe haberse ejecutado antes de probar la vista de Diseño.

## Configuración del entorno

- La SPA Angular se compila en `dist/app` y se sirve bajo `/app/` (`baseHref: "/app/"`).
- El servidor TypeScript se compila a `dist/server.js` con `tsconfig.server.json` (`module: CommonJS`).
- Datos locales del visor: `data/viewer.db` (SQLite `node:sqlite`) con respaldo JSON en `data/viewer.json`; la configuración de recordatorios se persiste bajo la clave `preconstruction.reminders` sin tocar `memory.md`, `aidlc-state.md` ni `audit/`.
- CSS: Tailwind se compila con `npm run build:css` a `public/tailwind.css`.
- No se añadieron dependencias, configuraciones de runner ni artefactos de despliegue nuevos en esta iteración.

## Comandos de build

| Paso | Comando | Resultado esperado |
|---|---|---|
| CSS (Tailwind) | `npm run build:css` | Exit 0; actualiza `public/tailwind.css` |
| App Angular | `npm run build:app` | Exit 0; salida en `dist/app/browser` |
| Servidor TypeScript | `npm run build:server` | Exit 0; salida en `dist/` (`dist/server.js`) |
| Arranque local completo | `npm start` | Ejecuta `prestart` (`build:css` + `build:app`), `build:server` y `node dist/server.js` en `127.0.0.1:5600` |

> En Windows PowerShell 5.1 el operador `&&` no es válido: ejecutar cada comando por separado. La verificación automática del intent ejecuta el comando encadenado con `&&` desde un shell que lo admite.

## Verificación del build

1. `npm run build:app` termina con exit 0 y genera `dist/app/browser/index.html` y los chunks de la SPA (la vista de Diseño aparece como chunk perezoso `design-view-component`).
2. `npm run build:server` termina con exit 0 sin errores de tipos del servidor (`tsconfig.server.json`).
3. `npm run build:css` termina con exit 0.
4. Calidad estática: `npm run lint` termina con exit 0 sin salida (ESLint sobre `server`, `src`, `cucumber.js` y `server.ts`).

## Resolución de problemas comunes

- **Advertencia `NG8102` en `src/app/document/document-content/document-content.component.ts:48`**: advertencia preexistente del compilador Angular ajena a este trabajo; no impide el build (exit 0).
- **`&&` en PowerShell 5.1**: ejecutar los comandos por separado (`npm run build:app`; luego `npm run build:server`; etc.).
- **Formato Prettier**: `npm run format:check` y `npx prettier --check` sobre los archivos del trabajo pasan (exit 0). En la re-ejecución de Build and Test se formatearon 4 archivos de Pre-Construction (`server/infra/config.ts` y 3 tests de servidor) con Prettier, sin cambio lógico, y se re-ejecutaron lint, build de servidor y cobertura de servidor (ver `test-results.md`).
- **`/vendor/mermaid.js` devuelve 404**: comprobar que `node_modules/mermaid/dist/mermaid.min.js` existe (`npm ci`); el asset se sirve desde `node_modules`.
- **Karma no arranca ChromeHeadless**: usar el Chrome instalado en el entorno; `karma.conf.cjs` ya configura `ChromeHeadless`.
- **Puerto 5600 ocupado**: definir `PORT` en el entorno antes de `node dist/server.js`.
