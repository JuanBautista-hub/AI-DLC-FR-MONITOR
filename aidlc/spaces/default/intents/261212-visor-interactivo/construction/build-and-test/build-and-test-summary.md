# Resumen de compilación y pruebas — visor interactivo Markdown

## Estado general

Las compilaciones, suites unitarias/servidor/BDD, formato global y trazabilidad pasan. La cobertura de líneas supera el piso de 80 % en Angular y servidor. La revisión manual completa de accesibilidad no se realizó: NFR3.1 y NFR3.2 quedan `Unverified`, por lo que Build and Test no puede cerrar como exitoso.

## Inventario de comprobaciones

| Tipo | Resultado |
|---|---|
| Unitarias Angular | 425/425 correctas; filtros por unidad también pasaron (U1 124, U3 190, U4 32, U5 43, U7 12, U7 integración 19, U6 8, U6 integración 28, U1 modelos 19). |
| Unitarias de servidor | 89/89 correctas. |
| BDD | 117/117 escenarios y 1.593/1.593 pasos correctos. |
| Cobertura Angular | 90,05 % de líneas (2.038/2.263); verificación `verify:coverage` 90,06 %; supera el 80 %. |
| Cobertura servidor | 88,17 % de líneas; supera el 80 %. |
| Lint | `npm run lint` correcto. |
| Formato | `npm run format:check:all` correcto. |
| Compilación CSS, Angular y servidor | Correcta. Angular conserva avisos CommonJS existentes de Xterm. |
| Accesibilidad manual | Pendiente: recorrido completo de teclado/foco y revisión con lector de pantalla/contraste ≥4.5:1. |

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| Q-ANGULAR-COVERAGE | `team.md`, Testing Posture | ≥80 % de líneas Angular | 90,05 % (2.038/2.263) | `npx ng test --watch=false --code-coverage`; `npm run verify:coverage` | build-and-test | Met |
| Q-SERVER-COVERAGE | `team.md`, Testing Posture | ≥80 % de líneas servidor | 88,11 % | `npm run test:server:coverage` | build-and-test | Met |
| Q-ANGULAR-TESTS | `npm run test` | Suite Angular completa verde | 425/425 | `npm test` | build-and-test | Met |
| Q-BDD | `npm run test:bdd` | Suite BDD completa verde | 117 escenarios; 1.593 pasos | `npm run test:bdd` | build-and-test | Met |
| Q-LINT | `team.md`, Code Style | ESLint sin errores | Correcto | `npm run lint` | build-and-test | Met |
| Q-FORMAT | `team.md`, Code Style | Prettier sin diferencias | Sin diferencias | `npm run format:check:all` | build-and-test | Met |
| Q-BUILDS | `build-instructions.md` | CSS, Angular y servidor compilan | Correctos | `npm run build:css`, `npm run build:app`, `npm run build:server` | build-and-test | Met |
| NFR1.1-U7 | `u7-tools-panel/nfr-requirements/performance-requirements.md` | Encabezado localizado y visible en <3 s sobre referencia ~500 líneas | 882,8 ms en la corrida actual | Chrome Headless 1024 px; `npx ng test --watch=false --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts --karma-config=scripts/karma.ai-actions.conf.cjs`; clic en botón real del panel | build-and-test | Met |
| NFR1.2-U7 | `u7-tools-panel/nfr-requirements/performance-requirements.md` | Vista principal operable mientras C2/C3 carga o falla | Los tests integrados de estado y regresión pasan; contenido conserva su vista ante fallo | Suites Angular y BDD completas | build-and-test | Met |
| NFR1.3-U7 | `u7-tools-panel/nfr-requirements/performance-requirements.md` | Sin umbral numérico nuevo de historial/diff | No se impone umbral; objetivo no aplicable como pass/fail | Decisión NFR1/Q4=B y alcance de U4 | build-and-test | N/A — no existe objetivo numérico aprobado |
| NFR2.1-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Metadatos se presentan como texto inerte | Suites cubren contenido seguro/sanitización y pasan | `npm test`; `npm run test:bdd` | build-and-test | Met |
| NFR2.2-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Solo rutas/revisiones válidas de servicios existentes | Pruebas de cliente/servidor y suites completas pasan; no se añadió contrato U7 | Cobertura servidor y Angular | build-and-test | Met |
| NFR2.3-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Token no se expone en UI/logs | Regresiones de privacidad y suites completas pasan | `npm run test:server:coverage`; `npm test` | build-and-test | Met |
| NFR2.4-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Errores conservan contenido y borradores | Casos de error/obsolescencia pasan en Angular/BDD | `npm test`; `npm run test:bdd` | build-and-test | Met |
| NFR3.1-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Teclado, foco visible y retorno de foco | No se ejecutó el recorrido manual completo | Falta inspección manual | build-and-test | Unverified |
| NFR3.2-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Nombres/estados accesibles y contraste ≥4.5:1 | No se ejecutó la inspección con lector de pantalla ni la verificación de contraste en temas soportados | Falta inspección manual | build-and-test | Unverified |
| NFR6.1-U7 | `u7-tools-panel/nfr-requirements/security-requirements.md` | Carga, vacío, null, parcial, error y asistente ocupado diferenciados | Pruebas de estados y suites completas pasan | `npm test`; `npm run test:bdd` | build-and-test | Met |

## Preparación y límites

- Se generaron instrucciones de compilación e integración desde los runners ya instalados; no se añadieron dependencias.
- La compilación Angular emitió avisos CommonJS de `@xterm/addon-fit` y `@xterm/xterm`; terminó correctamente.
- Las pruebas de IA emplean proveedores simulados. No se ejecutó CI remoto.
- La ejecución server coverage incluyó las suites de historial y guardado de archivos; el comando aislado Node de U4 fue bloqueado por el lanzador antes de iniciar y no se contabiliza como corrida independiente.
- Los targets `NFR3.1-U7` y `NFR3.2-U7` permanecen `Unverified`; las pruebas automatizadas no sustituyen los recorridos manuales requeridos.
