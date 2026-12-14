## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-12
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/infrastructure-design/cicd-pipeline.md > Pipeline objetivo y Brechas a cerrar; infrastructure-specification.md > Cambios de configuración | El diseño indica crear `karma.conf.js` "con `coverageReporter.check`" y apuntar `angular.json` a `karmaConfig`, pero un `karma.conf.js` personalizado reemplaza la configuración integrada de `@angular/build:karma` (verificado en `node_modules/@angular/build/src/builders/karma/application_builder.js`: con `karmaConfig` la base es `{}`, no el config interno). Si solo se define `coverageReporter.check` sin `frameworks: ['jasmine']` ni los plugins de Karma, el step `ng test` no arranca Jasmine y el gate de cobertura Angular nunca corre: la app solo se cubriría con la lista explícita/tests, no con el umbral 80 %. | Especificar que el `karma.conf.js` debe partir de la plantilla de Karma de Angular (incluir `frameworks: ['jasmine']`, `plugins`, `client`, `reporters`, `browsers` y el `coverageReporter.dir`) y añadir ahí `coverageReporter.check: { global: { lines: 80 } }`; o incluir el contenido completo del archivo en el diseño. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/infrastructure-design/cicd-pipeline.md > Pipeline objetivo (step `format:check`) e infrastructure-specification.md > Cambios de configuración | El step de CI ejecuta `npm run format:check`, pero el glob real es el script `format:check:all`; hoy `format:check` es una lista explícita de archivos. La frase "format:check usa glob (format:check:all)" deja ambiguo si hay que redefinir `format:check` o llamar a `format:check:all`; si se deja como está, el gate de formato no cubre un glob. | Indicar una sola opción: redefinir el script `format:check` para que use el glob, o cambiar el step del workflow a `npm run format:check:all`. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/infrastructure-design/traceability.json > upstream_ids / coverage | La trazabilidad usa el ID `NFR4.1`, que no existe en `requirements.md` (allí está `NFR4`, que remite a `FR6.1`); el `nfr-design/traceability.json` de la propia Unit usa `NFR4`. La referencia no resuelve a ningún requisito real. | Usar los IDs reales (`NFR4` y/o `FR6.1`) en `upstream_ids` y `coverage`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/infrastructure-design/infrastructure-specification.md > cabecera "Fuentes" | La lista de fuentes cita `performance-design.md`, `logical-components.md` y `functional-spec.md`, que no existen en el registro de esta Unit (no hay `functional-design/` ni `nfr-design/performance-design.md`; verificado). Son referencias rotas. | Ajustar las fuentes a los artefactos que realmente existen (`security-design.md`, `components.md`, `contract-summary.md`, `requirements.md`, `team.md`) o crear los artefactos citados. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/infrastructure-design/cicd-pipeline.md > Brechas a cerrar (bloque ESLint `src/**/*.ts`) e infrastructure-specification.md > Cambios de configuración | El bloque ESLint para `src/**/*.ts` no detalla reglas ni globals; si se sigue el patrón del bloque servidor actual (`no-undef: 'error'`), se marcarían falsos positivos con globals de navegador (p. ej. `document` en `src/app/app-shell/app-shell.component.ts`). | Especificar el conjunto de reglas/globals del bloque `src/**/*.ts` (añadir globals de navegador o desactivar `no-undef` para TS) para que el lint sobre `src/**` no falle con código limpio. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u8-ci-quality/infrastructure-design/cicd-pipeline.md > Pipeline objetivo (bloque `env`) | El pipeline objetivo omite el `env: CHROME_BIN: /usr/bin/google-chrome` que hoy usa `ci.yml` y del que depende el launcher de ChromeHeadless; el diseño no explica si se elimina a propósito. | Confirmar que Chrome se detecta en `ubuntu-latest` sin `CHROME_BIN`, o conservar el `env` en el workflow objetivo. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (ninguna declarada) | N/A | La definición de la etapa no declara herramientas de validación; la verificación se hizo manualmente contra el repo. |
| Inspección manual: `package.json` | PASS | `test:server:coverage` ya fija `--test-coverage-lines=80`; `format:check:all` usa glob; `format:check` es lista explícita (origen de la ambigüedad Minor). |
| Inspección manual: esquema `@angular/build:karma` | ATENCIÓN | `karmaConfig` existe, pero con config propia se reemplaza la integrada; sin `frameworks: ['jasmine']` el step `ng test` no arranca (confirma el Major). |
| Inspección manual: `@angular/build` application_builder.js | PASS | `karma-coverage` `check` fija `exitCode=1` al no alcanzar el umbral, así que el mecanismo de umbral es válido una vez que el `karma.conf.js` tenga su base completa. |
| Inspección manual: `.github/workflows/ci.yml` | PASS (brechas cubiertas) | Hoy faltan cobertura de servidor, lint, format y `permissions`; el diseño los añade y mantiene `npm ci`, BDD y build. |

### Summary

El diseño añade correctamente los gates pedidos (cobertura de servidor 80 % vía script existente, cobertura Angular 80 %, lint/formato, BDD, build, `permissions: contents: read`, sin despliegue), pero el `karma.conf.js` está subespecificado: con `karmaConfig` el builder reemplaza su config integrada y un archivo que solo tenga `coverageReporter.check` no arranca Jasmine. Con ese Major corregido y los ajustes Minor de trazabilidad/ambiguëdad de formato, quedaría implementable sin preguntas.
