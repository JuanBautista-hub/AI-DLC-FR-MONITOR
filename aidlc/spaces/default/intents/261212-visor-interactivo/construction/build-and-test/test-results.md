# Resultados de pruebas — visor interactivo Markdown

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npm run build:css` | Exit 0; Tailwind compiló correctamente. |
| `npm run build:app` | Exit 0; compilación Angular correcta. Avisos CommonJS existentes para Xterm. |
| `npm run build:server` | Exit 0. |
| `npm run test:server:coverage` | 89/89 correctas; 88,17 % de líneas, sobre el piso de 80 %. Incluye los casos `artifact-history` y `files-save`; el comando Node aislado de U4 fue impedido por el límite del lanzador antes de iniciar Node. |
| `npx ng test --watch=false --code-coverage` | 425/425 correctas en Chrome Headless; 90,05 % de líneas (2.038/2.263). Los avisos de sanitización y las respuestas 400/503 son de pruebas negativas; no hubo fallos. |
| `npm run verify:coverage` | Correcto; 90,06 % de líneas Angular y piso de 80 % superado. |
| `npm run test:bdd` | 117 escenarios y 1.593 pasos correctos. |
| `npm run lint` | Correcto. |
| `npm run format:check:all` | Correcto; todos los archivos incluidos cumplen Prettier. |
| `aidlc engine sensor-traceability --stage build-and-test` | `pass: true`; `uncovered: []`. U7 NFR1.3 continúa `N/A` porque no tiene umbral numérico aprobado. |
| `ng test --watch=false --include='src/app/workspace/**/*.spec.ts'` | 124/124 correctas. |
| `ng test --watch=false --include='src/app/document/models/document-view.models.spec.ts'` | 19/19 correctas. |
| U3: `npx ng test --watch=false --include='src/app/workspace/**/*.spec.ts' --include='src/app/document/**/*.spec.ts' --include='src/app/intents/services/viewer-data.service.spec.ts' --include='src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts'` | 190/190 correctas. |
| U4: `npx cucumber-js features/history-diff.feature` | 7 escenarios, 84 pasos correctos. |
| U4: `ng test --watch=false --include='src/app/workspace/services/version-history-client.service.spec.ts' --include='src/app/workspace/services/diff-engine.service.spec.ts' --include='src/app/workspace/content-view/content-view.component.spec.ts'` | 32/32 correctas. |
| U5: `npx cucumber-js features/workspace-block-actions.feature` | 10 escenarios, 120 pasos correctos. |
| U5: `npm run ng -- test --watch=false --include=src/app/workspace/block-actions/block-actions.component.spec.ts --include=src/app/workspace/content-view/content-view.component.spec.ts --include=src/app/workspace/editor-panel/editor-panel.component.spec.ts` | 43/43 correctas. |
| U6: `npx ng test --watch=false --include='src/app/ai/ai-actions.service.spec.ts'` | 8/8 correctas. |
| U6: `npx cucumber-js features/ai-actions.feature` | 5 escenarios, 63 pasos correctos. |
| U6: `npx ng test --watch=false --karma-config=scripts/karma.ai-actions.conf.cjs --browsers=ChromeHeadless1024 --include='src/app/ai/**/*.spec.ts' --include='src/app/app-shell/app-shell.component.spec.ts'` | 28/28 correctas; integración en Chrome Headless1024 con HTTP/SSE simulados. U6 midió el salto durante SSE en 697,4 ms; no es una prueba E2E contra proveedor real. |
| U7: `npx ng test --watch=false --include=src/app/workspace/tools-panel/**/*.spec.ts` | 12/12 correctas. |
| U7: `npx cucumber-js features/tools-panel.feature` | 7 escenarios, 84 pasos correctos. |
| U7: `npx ng test --watch=false --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts --karma-config=scripts/karma.ai-actions.conf.cjs` | 19/19 correctas; Chrome Headless1024, 500 líneas; el botón real «Saltar» midió 882,8 ms (<3 s). |

## Rendimiento y accesibilidad

- NFR1.1 (U7): el spec de integración usa el botón real «Saltar» en Chrome Headless 1024 px sobre 500 líneas; la corrida actual midió 882,8 ms (<3 s). La prueba integrada de U6 midió 697,4 ms con 50 fragmentos SSE durante 5 s.
- NFR1.2 y los límites de error/obsolescencia: suites Angular/BDD completas y filtros de unidades correctos.
- La prueba de SSE U1 conserva el documento y modo Raw tras fallo de refresco; NFR6.3 está cubierto. No se completó el recorrido manual de teclado/foco requerido por NFR3.1 ni la inspección con lector de pantalla/contraste ≥4.5:1 de NFR3.2; ambos permanecen `Unverified`.
- No se usó un proveedor IA real ni se ejecutó CI remoto.

## Fallos y salidas

- Suites ejecutadas: Angular 425/425, servidor 89/89, BDD 117/117; cero pruebas fallidas u omitidas. Los filtros de unidades listados también pasaron.
- Traza funcional/NFR: el analizador canónico pasó sin elementos descubiertos.
- Falla de calidad pendiente: NFR3.1 (recorrido manual de teclado/foco) y NFR3.2 (lector de pantalla y contraste ≥4.5:1 en los temas soportados) siguen `Unverified`; no hay comando de prueba fallido ni una corrección concreta de código identificada.
- NFR1.1 de U7 quedó medido en salida de test: 882,8 ms en esta corrida del botón real. NFR3.1 y NFR3.2 permanecen `Unverified` por falta del recorrido manual de teclado/foco y de inspección de lector de pantalla/contraste; no se declara la etapa exitosa mientras esos targets aplicables estén sin verificar.

## Loop-Back Log

### Loop-back 1 — 2026-12-14T21:36:00Z

- **Diagnóstico:** la verificación completa de Build and Test encuentra brechas de trazabilidad NFR en U1/U6/U7 y 128 archivos que no cumplen `format:check:all`; los comandos de compilación, las suites y los pisos de cobertura pasan. NFR3.1/NFR3.2 además requieren una revisión manual que no se realizó.
- **Root-cause stage:** code-generation (artefactos/inventarios de U1, U6 y U7) y build-and-test (formato global).
- **Planned fix:** actualizar la evidencia/manifiestos y pruebas de las Units afectadas para resolver los NFR reportados; aplicar Prettier al código producido antes de volver a ejecutar las comprobaciones. No cambiar contratos ni umbrales.
- **Estimated impact:** esfuerzo alto por múltiples Units y revalidación; costo financiero $0; riesgo medio de alterar formato en archivos de otras Units, por lo que los cambios deben limitarse a fuentes rastreadas y revisarse.

### Loop-back 2 — 2026-12-15T01:07:15Z

- **Diagnosis:** la matriz canónica sigue marcando NFR1, NFR2, NFR3 y NFR6 incompletos. U6 traza criterios NFR contra cadenas con descripciones en lugar de rutas de archivo; U7 deja NFR1.1 diferido y sin una prueba del salto desde el panel; U1 deja NFR6.3 diferido sin unidad implementadora, y no resuelve completamente el estado parcial ante fallos de refresco SSE. El formato global quedó corregido en Build and Test.
- **Root-cause stage:** code-generation (trazabilidad y evidencia de U1, U6 y U7).
- **Planned fix:** corregir los objetivos de trazabilidad de U6 a rutas existentes y completar las filas de NFR asignadas; en U7, probar el salto del panel en Chrome sobre un artefacto de ~500 líneas y enlazar la evidencia; en U1, implementar y probar el refresco SSE con estado `partial` y registrar la propiedad en la trazabilidad. Preservar los contratos y umbrales. La validación manual de lector de pantalla/contraste seguirá identificada como pendiente si no puede ejecutarse aquí.
- **Estimated impact:** esfuerzo alto por tres Units y revisión posterior; costo financiero $0; riesgo medio por cambios en el refresco compartido del workspace, mitigado con pruebas de regresión y manifiestos por Unit.

### Loop-back 3 — 2026-12-15T02:41:50Z

- **Diagnosis:** la medición integrada de U7 pasa bajo 3 segundos, pero el valor observado no aparece en la salida del comando y no puede reproducirse desde la evidencia de Build and Test.
- **Root-cause stage:** code-generation (el test de rendimiento de U7 no imprime su tiempo observado).
- **Planned fix:** imprimir el tiempo medido por la regresión de ChromeHeadless1024 y actualizar el resumen U7 desde esa salida; mantener la interacción real del botón y el umbral inferior a 3 segundos.
- **Estimated impact:** esfuerzo bajo; costo financiero $0; riesgo bajo, limitado a una línea informativa de test.
