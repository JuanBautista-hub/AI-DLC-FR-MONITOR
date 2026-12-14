# Code Summary — u8-ci-quality

## Cambios

- `eslint.config.js`: extiende ESLint a `src/**/*.ts` con parser TypeScript, globals de navegador, reglas de variables no usadas y `eqeqeq`; `no-undef` queda desactivada solo en TypeScript, cuyos identificadores valida el compilador.
- `package.json`: `lint` cubre `server`, `src`, Cucumber y `server.ts`; agrega `verify:coverage` y amplía los comandos Prettier para verificar el código y los archivos de configuración.
- `karma.conf.cjs` + `angular.json`: configuración Karma explícita para Jasmine/ChromeHeadless, reportes HTML/text-summary/LCOV y umbral global de 80 % en líneas. Los plugins internos de `@angular/build:karma` agregan middleware de assets y polyfills.
- `scripts/check-coverage.mjs`: valida que exista un LCOV con líneas y que la cobertura Angular sea al menos 80 %.
- `.github/workflows/ci.yml`: permisos mínimos `contents: read`; lint, formato, BDD, unitarias Angular, cobertura Angular y servidor, y builds Angular/CSS. Conserva `CHROME_BIN`.
- Prettier aplicado a los árboles existentes cubiertos por `format:check:all`.

## Verificación ejecutada

- `npm run lint` — PASS.
- `npm run format:check:all` — PASS (repetido tras la última edición).
- `npx ng test --watch=false --code-coverage` — 301/301 PASS, 87.46 % líneas (1249/1428).
- `npm run verify:coverage` — PASS después de habilitar LCOV: 87.46 % líneas.
- `npm run test:server:coverage` — 77/77 PASS, 87.35 % líneas (umbral 80 %).
- `npm run test:bdd` — 76 escenarios / 939 pasos PASS.
- `npm run build:app` — PASS.
- `npm run build:css` — PASS.
- `npm run build:server` — PASS.
## Trazabilidad

- `FR6.1` / `AC6.1.1` — CI verifica cobertura mínima de 80 % en Angular y servidor, además de lint/formato antes de integrar; los archivos de configuración y el código formateado quedan registrados en `source-manifest.json`.
