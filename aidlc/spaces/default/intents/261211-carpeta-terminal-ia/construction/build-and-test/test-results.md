# Resultados de Build and Test

## Build

**PASS** — `npm run build` completó CSS Tailwind y Angular. Advertencia de compilación: `@xterm/xterm` y `@xterm/addon-fit` son CommonJS; el build no falla.

## Suites

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/project/project-picker/project-picker.component.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts --include=src/app/ai/ai-view/ai-view.component.spec.ts` | PASS — 10 pruebas |
| `npx ng test --watch=false --code-coverage` | PASS — 273 pruebas; Angular 88.41 % de líneas (1145/1295) |
| `node --test server/project.test.js server/ai.test.js server/routes-intents.test.js` | PASS — 8 pruebas |
| `node --experimental-test-coverage --test server/aidlc.test.js server/files-save.test.js server/routes-intents.test.js server/store-sync.test.js server/ai.test.js server/project.test.js` | PASS — 14 pruebas; Node 46.51 % de líneas en 22 archivos (16 módulos de servidor y 6 pruebas) |
| `npm run test:bdd -- features/workspace-tools.feature` | PASS — 6 escenarios, 48 pasos |
| `npm run test:bdd` | PASS — 70 escenarios, 742 pasos |
| `npm run lint` | PASS |
| `npx prettier --check ...` (archivos tocados; comando completo en build-instructions.md) | PASS |

## Target Verification Matrix

| Target ID | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|
| NFR1-key-protection | `publicConfig` devuelve `hasKey` y no incluye `apiKey` ni `keys`; la prueba usa una clave simulada | `server/ai.test.js`; `server/ai.js` | code-generation | Met |
| NFR2-angular-coverage | 88.41 % (1145/1295 líneas) | salida de `npx ng test --watch=false --code-coverage` | build-and-test | Met |
| NFR2-node-coverage | 46.51 % en los 22 archivos medidos; debajo del piso de 80 % | Reporte de `node --experimental-test-coverage --test ...` | build-and-test | Not Met |
| NFR2-full-suite-floor | No se obtuvo una medición combinada; la medición Node es inferior al piso | reportes por runner | build-and-test | Not Met |
| NFR2-regression-suite | 273 Angular, 14 Node y 70 escenarios BDD; sin fallos | comandos de suites arriba | build-and-test | Met |
| CI-test-execution | El plan no ejecuta CI Pipeline | `aidlc-state.md` | build-and-test | N/A — el plan no ejecuta CI Pipeline |
| UI-responsive-layout | Sin inspección visual interactiva de escritorio/móvil; Chrome Headless ejecutó solo pruebas automatizadas | `code-summary.md`; salida Karma | build-and-test | Unverified |

## Limitaciones

El piso de cobertura NFR2 no está satisfecho: Angular supera el 80 %, pero Node está en 46.51 % y no existe una medición combinada de los dos runners. No se midió visualmente la geometría en móvil/escritorio ni se abrió una sesión PTY real; esta limitación se presentó en la aprobación de Code Generation. Las advertencias de CommonJS de xterm no impidieron el build.

## Escalación de fallo

- **Targets no satisfechos:** cobertura de líneas Node de NFR2 (46.51 % frente a 80 %) y verificación visual responsive (sin inspección visual interactiva en escritorio/móvil).
- **Causa probable:** las pruebas Node actuales cubren solo parcialmente los módulos de servidor existentes; no hay un agregador de cobertura entre Jasmine y Node. La suite de navegador solo ejecutó pruebas automatizadas en Chrome Headless y no midió geometría de la UI.
- **Corrección candidata:** ampliar pruebas unitarias de Node para los módulos insuficientemente cubiertos y añadir/verificar una comprobación de vista responsive que ejecute la aplicación en un navegador real con viewports de escritorio y móvil.
- **Impacto estimado:** esfuerzo alto para elevar cobertura en varios módulos del servidor y preparar una verificación visual reproducible; coste financiero adicional nulo usando herramientas locales; riesgo medio de incorporar fixtures y comprobaciones visuales frágiles.
- **Loop-backs usados:** 0/3.

## Loop-Back Log

### Loop-back 1 — 2026-12-11T22:08:04Z

- **Diagnóstico**: la cobertura de líneas medida en Node queda en 46.51 %, por debajo del 80 % de NFR2; la suite automatizada también carece de una comprobación visual responsive en viewport móvil/escritorio.
- **Etapa de causa raíz**: Code Generation (ampliar regresiones para módulos de servidor con cobertura baja y añadir comprobación responsive usando el navegador disponible, sin rebajar umbrales).
- **Arreglo planeado**: aumentar las pruebas Node focalizadas de los módulos poco cubiertos para alcanzar la meta, y añadir una prueba de viewport para navegación, vistas y ajuste xterm; volver a ejecutar coberturas y suites completas.
- **Impacto estimado**: esfuerzo alto, varios días; coste financiero externo nulo; riesgo medio por el alcance de los fixtures y el mantenimiento de la prueba de viewport.
