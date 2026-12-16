# Tecnologías

Versiones declaradas en `package.json`, no versiones instaladas ni certificación de compatibilidad.

| Capa | Tecnología y versión |
|---|---|
| Ejecución | Node `>=18` declarado; CI Node 22. Proyecto npm privado `1.0.0`. |
| Servidor | Express `^5.3.0`, TypeScript `~5.9.3`, HTTP/Fetch/SSE nativos. `node:sqlite` si está disponible y JSON como alternativa. |
| SPA | Angular común/core/compiler/platform-browser/router `^20.3.0`, CDK `~20.2.0`; RxJS `^7.8.2`, Zone.js `~0.15.0`, tslib `^2.8.1`. |
| Presentación | Tailwind y CLI `^4.3.5`, Font Awesome `^7.3.1`, Mermaid `^12.4.1`, `diff` `^9.0.0`. |
| Terminal e integración | `@xterm/xterm` `^5.5.0`, `@xterm/addon-fit` `^0.10.0`, `node-pty` `^1.1.0`, MCP SDK `^1.32.2`. |
| Build y verificación | Angular CLI/build/compiler-cli `^20.3.0`, tsx `^4.23.15`; Cucumber `^13.3.0`, Karma `^6.4.0`, Jasmine `^5.12.0`, Node test runner. ESLint `^10.16.0`, typescript-eslint `^8.75.0`, Prettier `^3.10.2`. |

`npm start` compila Tailwind y Angular en `prestart`, luego compila el servidor y ejecuta su salida. Angular tiene presupuesto de bundle y `baseHref` `/app/` (`angular.json:16-53`). No hay despliegue automatizado en el workflow inspeccionado. La compatibilidad del mínimo Node anunciado con todas las herramientas no se verificó; el entorno declarado de CI es Node 22.
