# Resumen de compilación y pruebas

Las compilaciones, lint, formato, todas las suites y la verificación de trazabilidad pasan. FR9 se verifica con el criterio absoluto sustituto aprobado explícitamente por la persona el 17 de diciembre de 2026, en lugar de una comparación histórica inexistente. Ver `test-results.md` y `code-generation/referencia-visual.md`.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| FR1 | requirements.md | Actividad histórica desplegable y minimizable | Resumen histórico y detalle con scroll; Playwright y aceptación | `acceptance/activity-history.spec.ts`, `referencia-visual.md` | build-and-test | Met |
| FR2 | requirements.md | Agentes y subagentes identificables sin ambigüedad de ejecución | «N con actividad histórica» y aviso en detalle | `terminal-agents.component.spec.ts` | build-and-test | Met |
| FR3 | requirements.md | Franja compacta, copiar ruta completa y modos de terminal | Comprobado en Chromium | `acceptance/path-terminal-controls.spec.ts`, `referencia-visual.md` | build-and-test | Met |
| FR4 | requirements.md | Pestañas únicas con cierre individual | Cubierto | `terminal-view.component.spec.ts` | build-and-test | Met |
| FR5 | requirements.md | Markdown en lectura, fuente y edición | Cubierto | `acceptance/markdown-layout.spec.ts` | build-and-test | Met |
| FR6 | requirements.md | Protección de cambios sin guardar | Borrador durable local, guard de navegación, carreras y errores cubiertos | `acceptance/draft-reload-project-change.spec.ts` | build-and-test | Met |
| FR7 | requirements.md | Referencias, zoom, pantalla completa y acciones seguras | Cubierto | `viewer-actions-formats.spec.ts` | build-and-test | Met |
| FR8 | requirements.md | Conservar acciones y formatos existentes | Cubierto | specs de terminal, Pipeline y suites completas | build-and-test | Met |
| FR9 | requirements.md | Criterio absoluto sustituto aprobado: panel y≤133 px, franja ≤40 px, área visible ≥480 px, página y documento desplazables hasta el final, teclado/foco | Geometría y=133, franja 38 px, área visible 486 px, scroll hasta el último bloque y teclado/foco verificados en Chromium real | `code-generation/referencia-visual.md` | build-and-test | Met |
| NFR1 | requirements.md | Accesibilidad por teclado y foco | Controles y modal verificados en Chromium real; no auditoría WCAG integral | `referencia-visual.md` | build-and-test | Met |
| NFR2 | requirements.md | Seguridad y formatos existentes | Cubierto por pruebas y suites completas | `test-results.md` | build-and-test | Met |
| COV-APP | project.md, Testing Posture | Líneas ≥ 80 % | 89,83 % (2661/2962) | Angular ChromeHeadless completo | build-and-test | Met |
| COV-SERVER | project.md, Testing Posture | Líneas ≥ 80 % | 89,70 % | `npm run test:server:coverage` | build-and-test | Met |
| BDD | code-generation-plan.md | Escenarios y pasos pasan | 168 escenarios / 2446 pasos | `npx cucumber-js` | build-and-test | Met |
| LINT | project.md, Code Style | ESLint pasa | Pasa | `npm run lint` | build-and-test | Met |
| FORMAT | project.md, Code Style | Prettier pasa | Pasa | `npm run format:check` | build-and-test | Met |
| BUILD | plan | CSS, Angular y servidor compilan | Salida 0; aviso NG8102 existente | `npm run build:css`, `build:app`, `build:server` | build-and-test | Met |

La ejecución CI no se ha comprobado en el proyecto remoto; el plan no incluye CI Pipeline. La verificación local está completa; el aviso NG8102 preexistente no bloquea la compilación. Queda pendiente que la persona apruebe la etapa.
