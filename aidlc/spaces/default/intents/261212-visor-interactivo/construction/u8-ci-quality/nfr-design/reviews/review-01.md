## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-12
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/nfr-design/security-design.md > Gates de calidad > Cobertura Angular (y traceability.json) | El diseño declara el gate de 80 % de Angular como `ng test --code-coverage` «con umbral 80 %», pero ese comando no aplica ningún umbral: el builder `@angular/build:karma` no expone opción de umbral (su `schema.json` solo tiene `codeCoverage`/`codeCoverageExclude`), `angular.json` fija `codeCoverage: false` y no declara `karmaConfig`, y no existe ningún `karma.conf.js`. Tal como está, `ng test --code-coverage` genera un informe pero nunca falla por debajo de 80 %, así que la mitad Angular de NFR4 —y el `NFR4 = OK` de `traceability.json`— es decorativa. `tech-stack-decisions.md` apunta a «la configuración de Karma/angular.json», pero solo el `karmaConfig`/karma config puede fijar el umbral, no `angular.json` por sí solo. | Concretar el mecanismo: indicar que debe crearse un `karma.conf.js` con `coverageReporter.check.global` (p. ej. `lines ≥ 80`) y enlazarlo en `angular.json` vía `karmaConfig` (o equivalent); sin eso el gate Angular no es real. Reflejarlo también para que `traceability.json` marque NFR4 como cubierto solo entonces. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/nfr-design/security-design.md > Gates de calidad > Formato | El diseño nombra `npm run format:check` «con glob», pero ese script es una lista explícita de archivos congelada (deja fuera, por ejemplo, `src/app/app.config.ts`, `src/app/app.routes.ts`, `src/app/app.ts` y cualquier archivo que añada este intent) y hoy falla con 25 archivos sin formatear. El script glob real es `format:check:all` (`src/app/**/*.ts`, `server/**/*.{js,ts}`, `features/steps/**/*.ts`). Cablear `npm run format:check` dejaría el gate incompleto. | Usar `format:check:all` (o reescribir `format:check` al glob) en el diseño y en CI, e incluir el formateo del árbol existente antes de activar el gate. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/nfr-design/security-design.md > Gates de calidad > Lint | El diseño dice «`npm run lint` extendido a `src/**`», pero `eslint.config.js` solo declara globs de `server/**` (sin bloque `src/**` ni parser TS para el Angular). Extender solo el script `lint` lintaría el código Angular sin reglas o fallaría al parsear TypeScript. | Indicar que `eslint.config.js` debe añadir un bloque `src/**/*.ts` con el parser/reglas de `typescript-eslint`, y confirmar que el árbol Angular pasa antes de activar el gate. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/nfr-design/security-design.md > encabezado (Fuentes) | La línea de fuentes cita `performance-requirements.md` y `functional-spec.md`, que no existen bajo `construction/u8-ci-quality/` (solo existen en `u1-workspace-skeleton`). Un diseño de u8 no debe citar artefactos de una Unit hermano; la referencia no resuelve dentro de la Unit y cruza la frontera entre unidades. | Sustituir por las fuentes propias de u8 (`security-requirements.md`, `tech-stack-decisions.md`) y las de inception compartida (`contract-summary.md`, `requirements-analysis/requirements.md`); retirar los archivos que solo existen en u1. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm run lint` | PASS (código 0) | El script existe y pasa, pero solo cubre `server`, `cucumber.js` y `server.ts`; confirma que el lint aún no cubre `src/**` (soporta el hallazgo Minor de lint). |
| `npm run format:check` | FAIL (código 1; 25 archivos sin formatear) | El comando que nombra el diseño falla hoy y usa una lista congelada; el glob real es `format:check:all` (soporta el hallazgo Minor de formato). |
| `npm run test:server:coverage` | PASS (código 0; 87,35 % de líneas) | La cobertura del servidor aplica de verdad el piso de 80 % (`--test-coverage-lines=80`) y pasa; el gate del servidor es real. |
| Inspección de `angular.json` + `schema.json` de `@angular/build:karma` | Sin umbral de cobertura (`codeCoverage: false`; el schema solo tiene `codeCoverage`/`codeCoverageExclude`; no hay `karma.conf.js` ni `karmaConfig`) | Confirma el hallazgo Major: `ng test --code-coverage` no hace fallar por debajo de 80 % sin una karma config con `coverageReporter.check`. |
| Inspección de `eslint.config.js` | Solo globs `server/**` (sin `src/**`) | Confirma el hallazgo Minor de alcance del lint. |

### Summary

El diseño identifica correctamente los gates que debe cubrir U8 y los asigna a comandos reales: la cobertura del servidor sí aplica el piso de 80 % (87,35 % hoy), y `permissions: contents: read`, `npm ci` con lockfile y «sin secretos» son correctos. El hueco principal es el gate de 80 % de Angular, que hoy es declarativo: el builder de Karma no tiene opción de umbral, `angular.json` trae `codeCoverage: false` y no existe `karma.conf.js`, por lo que el `NFR4 = OK` de la trazabilidad aún no es real para Angular; el resto son precisiones (nombre del comando de formato, configuración de ESLint para `src/**` y citas de fuentes que apuntan a una Unit hermano). Con ese ajuste queda implementable.
