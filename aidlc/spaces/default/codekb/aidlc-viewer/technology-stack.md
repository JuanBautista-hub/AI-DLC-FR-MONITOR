# Pila tecnológica

Versiones de dependencias según `package.json` (rangos declarados, no versiones instaladas exactas).

| Tecnología | Versión declarada | Uso |
|---|---|---|
| Node.js | `>=18` | Backend local; ejecución probada/configuración CI usa Node 22 |
| JavaScript CommonJS | nativo | Backend `server/`, arranque `node server.js` |
| Angular | `^20.3.0` | SPA del visor |
| TypeScript | `~5.9.3` | Frontend y steps BDD; backend destino aún no TS |
| `@angular/build` / CLI | `^20.3.0` | Build y pruebas Angular |
| RxJS | `^7.8.2` | Flujos frontend |
| `@modelcontextprotocol/sdk` | `^1.32.2` | MCP Streamable HTTP |
| `node-pty` | `^1.1.0` | Terminal PTY opcional |
| Tailwind CSS CLI | `^4.3.5` | CSS generado desde `web/tailwind.css` |
| Mermaid | `^12.4.1` | Diagrama cliente servido desde vendor route |
| xterm / addon-fit | `^5.5.0` / `^0.10.0` | Terminal navegador |
| Font Awesome | `^7.3.1` | Iconografía |
| Cucumber | `^13.3.0` | BDD TypeScript |
| Jasmine/Karma | `^5.12.0` / `^6.4.0` | Unit tests Angular |
| ESLint / Prettier | `^10.16.0` / `^3.10.2` | Lint y formato |
| tsx | `^4.23.15` | Ejecución TS de herramientas/pruebas |

## Build y ejecución

npm es el package manager, con `package-lock.json`. `npm start` activa `prestart` que compila CSS y Angular; `start` ejecuta `node server.js`. Scripts independientes `build:css`, `build:app`, `build`, tests Angular, BDD, lint y formato. `angular.json`, `tsconfig.json`, `tsconfig.app.json` y `tsconfig.spec.json` configuran compilación/pruebas TS del cliente.

La compilación TS del cliente usa resolución `bundler` y bibliotecas DOM; las pruebas BDD cargan los steps con `tsx/cjs`. La configuración ESLint actual solo apunta a archivos JS del servidor y del runner.

## Persistencia e infraestructura

Sin framework HTTP ni framework de persistencia backend. APIs nativas `node:http`, `fs`, `fetch`; `node:sqlite` es opcional en runtime y fallback JSON. Solo instalación local; no Docker/CI deploy según prácticas del equipo. CI GitHub Actions realiza tests/build y CSS.
