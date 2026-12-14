# Technology Stack — aidlc-viewer

Versiones tomadas de `package.json` (v1.0.0, `private: true`). Runtime declarado: Node `>=18` (`engines`); el CI usa Node 22.

## Lenguajes y compiladores

| Tecnología | Versión | Uso |
|---|---|---|
| TypeScript | `~5.9.3` | servidor y frontend |
| JavaScript (CommonJS/ESM) | — | `cucumber.js`, `server/tests/*.test.js`, JS inline de `public/` |
| HTML/CSS | — | `src/index.html`, `public/*.html`, `src/styles.css`, `web/tailwind.css` |

## Backend

| Paquete | Versión | Uso |
|---|---|---|
| `express` | `^5.3.0` | servidor HTTP y middleware |
| `@types/express` (dev) | `^5.0.6` | tipos de Express |
| `@modelcontextprotocol/sdk` | `^1.32.2` | servidor MCP Streamable HTTP (`/mcp`) |
| `node-pty` | `^1.1.0` | terminal PTY del agente |
| `node:sqlite` | módulo nativo de Node | almacén de configuración (con respaldo JSON) |
| `tsx` (dev) | `^4.23.15` | ejecutar TS en tests y cobertura |

Notas: `db.ts` intenta `require('node:sqlite')`; si falla, usa un almacén JSON en `data/viewer.json`.

## Frontend

| Paquete | Versión | Uso |
|---|---|---|
| `@angular/core`, `common`, `compiler`, `platform-browser`, `router` | `^20.3.0` | framework Angular 20 (standalone, signals, lazy routes) |
| `@angular/cdk` | `~20.2.0` | overlay de toasts |
| `@angular/build` (dev) | `^20.3.0` | builder de aplicación y dev-server |
| `@angular/cli` (dev) | `^20.3.0` | CLI `ng` |
| `@angular/compiler-cli` (dev) | `^20.3.0` | compilación AOT |
| `rxjs` | `^7.8.2` | observables HTTP/SSE |
| `tslib` | `^2.8.1` | helpers de compilación |
| `zone.js` | `~0.15.0` | change detection por zonas |
| `@fortawesome/fontawesome-free` | `^7.3.1` | iconografía (servida localmente) |
| `@xterm/xterm` | `^5.5.0` | terminal en el navegador |
| `@xterm/addon-fit` | `^0.10.0` | ajuste de tamaño de xterm |
| `mermaid` | `^12.4.1` | diagramas en la UI legada (`/vendor/mermaid.js`); **no** usado por el render Angular |

## Estilos

| Paquete | Versión | Uso |
|---|---|---|
| `tailwindcss` | `^4.3.5` | Tailwind CSS 4 |
| `@tailwindcss/cli` (dev) | `^4.3.5` | compilar `web/tailwind.css` → `public/tailwind.css` |

`web/tailwind.css` define tokens de color (`@theme`), tema oscuro (`.dark`) y una capa `@layer components` con clases reutilizadas por plantillas y por la UI legada.

## Pruebas

| Paquete | Versión | Uso |
|---|---|---|
| `@cucumber/cucumber` (dev) | `^13.3.0` | BDD Gherkin en español |
| `jasmine-core` (dev) | `^5.12.0` | aserciones de pruebas Angular |
| `karma` (dev) | `^6.4.0` | runner de pruebas Angular |
| `karma-chrome-launcher` (dev) | `^3.2.0` | ChromeHeadless |
| `karma-coverage` (dev) | `^2.2.1` | cobertura de Angular |
| `karma-jasmine` (dev) | `^5.1.0` | integración Karma+Jasmine |
| `karma-jasmine-html-reporter` (dev) | `^2.1.0` | reporter HTML |
| `@types/jasmine` (dev) | `^5.1.0` | tipos de Jasmine |
| `node:test` | nativo de Node | unitarias de servidor |

## Calidad de código

| Paquete | Versión | Uso |
|---|---|---|
| `eslint` (dev) | `^10.16.0` | lint (flat config `eslint.config.js`) |
| `typescript-eslint` (dev) | `^8.75.0` | parser/reglas de TS |
| `prettier` (dev) | `^3.10.2` | formato (`.prettierrc.json`) |

## Plataforma y ejecución

- **Sistema operativo**: desarrollo en Windows (rutas, `cmd.exe`, `taskkill`); `pty-adapter` y `project.ts` prevén también Unix.
- **Host/puerto**: `127.0.0.1:5600` (`PORT` configurable).
- **Despliegue**: local, sin contenedores ni entornos remotos (`npm start`).
- **CI**: GitHub Actions (`.github/workflows/ci.yml`) con Node 22 y `CHROME_BIN` para Karma; ejecuta BDD, unitarias, cobertura, build Angular y build CSS. No despliega.

## Estructura de configuración

- `angular.json` — proyecto `aidlc-viewer-app`, `sourceRoot: src`, salida `dist/app`, `baseHref: /app/`, presupuestos de producción (1 MB/2 MB inicial; 4 KB/8 KB por estilo de componente), pruebas Karma con `ChromeHeadless` y `codeCoverage: false` por defecto.
- `tsconfig.json` — `strict: true`, `module: preserve`, `moduleResolution: bundler`, target ES2022; `strictTemplates`.
- `tsconfig.server.json` — target ES2022, `module: CommonJS`, `strict: false`, salida `dist`, incluye `server.ts` y `server/**/*.ts`.
- `tsconfig.spec.json` — incluye `src/**/*.spec.ts` con tipos Jasmine.
- `eslint.config.js` — flat config para `server/**/*.js`, `cucumber.js`, `server/**/*.ts` y `server.ts`.
- `.prettierrc.json` — comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF.
