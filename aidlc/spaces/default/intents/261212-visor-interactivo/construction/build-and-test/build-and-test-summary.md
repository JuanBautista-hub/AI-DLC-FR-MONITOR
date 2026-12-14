# Resumen de compilación y pruebas — visor interactivo Markdown

## Estado general

Las compilaciones, suites unitarias/servidor/BDD y los pisos de cobertura pasan. El gate global de Prettier falla en 128 archivos y queda pendiente la revisión manual de teclado/contraste. No se declara el cambio listo para integrar.

## Inventario de comprobaciones

| Tipo | Resultado |
|---|---|
| Unitarias Angular | 420/420 correctas. |
| Unitarias de servidor | 89/89 correctas. |
| BDD | 117/117 escenarios y 1.593/1.593 pasos correctos. |
| Cobertura Angular | 89,95 % de líneas (2.023/2.249); supera el 80 %. |
| Cobertura servidor | 88,69 % de líneas; supera el 80 %. |
| Lint | `npm run lint` correcto. |
| Formato | `npm run format:check:all` falla: Prettier señala 128 archivos. |
| Compilación CSS, Angular y servidor | Correcta. Angular conserva avisos CommonJS existentes de Xterm. |
| Accesibilidad manual | Pendiente: recorrido completo de teclado y contraste ≥4.5:1/lector de pantalla. |

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| Q-ANGULAR-COVERAGE | `team.md`, Testing Posture | ≥80 % de líneas Angular | 89,95 % (2.023/2.249) | `npx ng test --watch=false --code-coverage`; `npm run verify:coverage` | build-and-test | Met |
| Q-SERVER-COVERAGE | `team.md`, Testing Posture | ≥80 % de líneas servidor | 88,69 % | `npm run test:server:coverage` | build-and-test | Met |
| Q-ANGULAR-TESTS | `npm run test` | Suite Angular completa verde | 420/420 | `npm test` | build-and-test | Met |
| Q-BDD | `npm run test:bdd` | Suite BDD completa verde | 117 escenarios; 1.593 pasos | `npm run test:bdd` | build-and-test | Met |
| Q-LINT | `team.md`, Code Style | ESLint sin errores | Correcto | `npm run lint` | build-and-test | Met |
| Q-FORMAT | `team.md`, Code Style | Prettier sin diferencias | 128 archivos reportados | `npm run format:check:all` | build-and-test | Not Met |
| Q-BUILDS | `build-instructions.md` | CSS, Angular y servidor compilan | Correctos | `npm run build:css`, `npm run build:app`, `npm run build:server` | build-and-test | Met |
| NFR1.1-U7 | `u7-tools-panel/nfr-requirements/performance-requirements.md` | Encabezado localizado y visible en <3 s sobre referencia ~500 líneas | 466,2 ms en Chrome Headless con índice cargado, registrado por U5 para el índice integrado compartido | `u5-block-actions/code-generation/code-summary.md` | build-and-test | Met |
| NFR1.2-U7 | `u7-tools-panel/nfr-requirements/performance-requirements.md` | Vista principal operable mientras C2/C3 carga o falla | Los tests integrados de estado y regresión pasan; contenido conserva su vista ante fallo | Suites Angular y BDD completas | build-and-test | Met |
| NFR1.3-U7 | `u7-tools-panel/nfr-requirements/performance-requirements.md` | Sin umbral numérico nuevo de historial/diff | No se impone umbral; objetivo no aplicable como pass/fail | Decisión NFR1/Q4=B y alcance de U4 | build-and-test | N/A — no existe objetivo numérico aprobado |
| NFR2.1-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Metadatos se presentan como texto inerte | Suites cubren contenido seguro/sanitización y pasan | `npm test`; `npm run test:bdd` | build-and-test | Met |
| NFR2.2-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Solo rutas/revisiones válidas de servicios existentes | Pruebas de cliente/servidor y suites completas pasan; no se añadió contrato U7 | Cobertura servidor y Angular | build-and-test | Met |
| NFR2.3-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Token no se expone en UI/logs | Regresiones de privacidad y suites completas pasan | `npm run test:server:coverage`; `npm test` | build-and-test | Met |
| NFR2.4-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Errores conservan contenido y borradores | Casos de error/obsolescencia pasan en Angular/BDD | `npm test`; `npm run test:bdd` | build-and-test | Met |
| NFR3.1-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Teclado, foco visible y retorno de foco | Pruebas automatizadas integradas pasan; recorrido manual de U7 no ejecutado | Suite Angular completa; falta inspección manual | build-and-test | Unverified |
| NFR3.2-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Nombres/estados accesibles y contraste ≥4.5:1 | Pruebas automatizadas pasan; contraste/lector de pantalla manual pendiente | Suite Angular completa; falta inspección manual | build-and-test | Unverified |
| NFR6.1-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Carga, vacío, null, parcial, error y asistente ocupado diferenciados | Pruebas de estados y suites completas pasan | `npm test`; `npm run test:bdd` | build-and-test | Met |

## Preparación y límites

- Se generaron instrucciones de compilación e integración desde los runners ya instalados; no se añadieron dependencias.
- La compilación Angular emitió avisos CommonJS de `@xterm/addon-fit` y `@xterm/xterm`; terminó correctamente.
- Las pruebas de IA emplean proveedores simulados. No se ejecutó CI remoto.
- Los destinos de accesibilidad manual permanecen `Unverified`; no se convierten en aprobados por las pruebas automatizadas.
