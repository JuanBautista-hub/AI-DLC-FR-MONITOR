# Implementación y pruebas — u4-history-diff

Contrato de pruebas: `sha256:0f3707b5bc4bde18fda5b4cf1a2dbe8e3fec4c4a4b01e1e5185a6a17c012ca2c`.

## Qué cambió

- C2/C2b mantienen el prefijo público `aidlc/` y lo resuelven contra la raíz AI-DLC configurada. El Markdown debe existir y quedar canónicamente dentro de esa raíz y del proyecto. Git trabaja con la ruta literal relativa al repositorio, sin seguir renombres. C2 enumera solo revisiones alcanzables desde HEAD que dejan un archivo regular en la ruta exacta; C2b exige pertenencia a ese mismo historial, comprueba el tamaño y no entrega lecturas incompletas. Git se ejecuta sin shell, con tiempo y flujos acotados; los errores HTTP usan RFC 9457 y no incluyen stderr ni rutas internas.
- `ContentViewComponent` conserva Previa/Raw y abre Diff bajo demanda. C2 se reutiliza en esa sesión por ruta y consulta el objetivo explícito incluso sin revisión seleccionada, para anunciar su ausencia. C2b solo se solicita con selecciones válidas. Las cuatro entradas de base/objetivo son el punto de integración de U7. El visor no adivina rutas ni sustituye una revisión por el documento actual. El diff se calcula completo, cuenta las líneas lógicas y renderiza como texto hasta 1.000, con etiquetas y avisos accesibles.
- C1 y el motor AI-DLC se conservan; no se implementó el selector U7. La regresión C1 comprueba 403 y bytes intactos para `memory.md`, `aidlc-state.md` y `audit/`. El manifiesto enumera fuentes, pruebas y dependencias, no salidas de compilación o cobertura.

## Secuencia Red / Green / Refactor

- Baseline anterior a las modificaciones: `files-save.test.js` 3/3 y `content-view.component.spec.ts` 6/6.
- **BDD Red**, antes de implementar: `npx cucumber-js features/history-diff.feature` → `7 scenarios (7 failed)`, `84 steps (74 passed, 3 skipped, 7 failed)`. Se observaron `404 !== 200` y `404 !== 400` para las rutas aún no montadas, y `Cannot find module '../../src/app/workspace/models/artifact-history.models'` para los cálculos puros.
- **Angular Red**, con las pruebas ya escritas y antes de implementar: el comando acotado de Jasmine/Karma falló con `TS2307` para modelos, cliente y motor Diff aún no creados. No llegó a ejecutar las aserciones de la UI en esa corrida.
- **Node Red acotado no observado**: el lanzador bloqueó el comando exacto que nombra `artifact-history.test.js`, tanto antes de implementar como al repetirlo después. La primera suite completa de Node llegó a 84/85: el caso de `.git` corrupto recibió 200 al descubrir el repositorio padre; se confinó el descubrimiento de Git al workspace. Luego se corrigieron la salida de `git log` al habilitar el historial de merges y la interpretación de colores hexadecimales abreviados en la prueba de contraste. Se verificó nuevamente en verde.

## Verificación de la implementación inicial

| Comando | Resultado |
| --- | --- |
| `node --require tsx/cjs --test server/tests/files-save.test.js` | 4/4; incluye la regresión C1. |
| `node --require tsx/cjs --test server/tests/artifact-history.test.js server/tests/files-save.test.js` | Bloqueado por el lanzador; ambas suites sí se ejecutaron con cobertura global. |
| `npm run test:server:coverage` | 86/86; 87,93 % de líneas globales. Incluye los ocho casos U4 de validación, tamaño, streams e integración HTTP. |
| `ng test --watch=false --include='src/app/workspace/services/version-history-client.service.spec.ts' --include='src/app/workspace/services/diff-engine.service.spec.ts' --include='src/app/workspace/content-view/content-view.component.spec.ts'` | 23/23. |
| `ng test --watch=false --code-coverage --reporters=dots` | 362/362; 89,23 % de líneas globales. |
| `npx cucumber-js features/history-diff.feature` | 7/7 escenarios y 84/84 pasos. |
| `npm run test:bdd` | 95/95 escenarios y 1.326/1.326 pasos. |
| `npm run build:server`; `npm run build:app` | Ambos correctos. Angular advierte sobre CommonJS en las dependencias existentes de xterm. |
| `npm run lint`; `npx prettier --check` sobre los fuentes JS/TS y JSON del manifiesto | Correctos. ESLint no tiene configuración aplicable para `features/steps/history-diff.steps.ts`; el step sí pasó Cucumber y Prettier. |

## Reparación R-01 a R-03

| Hallazgo | Regresión escrita primero | Evidencia antes de reparar |
| --- | --- | --- |
| R-01 · AC2.2.2 / BR4.5 | `content-view.component.spec.ts`: objetivo ausente sin revisión, sin peticiones C2b y con Previa/Raw disponibles. | Angular U4: 23/24. Faltaba la petición C2 para la ruta del objetivo. |
| R-02 · AC2.2.1 / BR4.3 | `artifact-history.test.js`: un cambio histórico a referencia de submódulo queda fuera; la vuelta a Markdown regular aparece y se puede leer. | Node global: C2 ofrecía cuatro revisiones en lugar de tres. |
| R-03 · AC2.2.1 / BR4.1 | `artifact-history.test.js`: integración de C2/C2b con raíz `documentacion/`, manteniendo `aidlc/` en la API, incluso cuando existe otro árbol `aidlc/` en el repositorio. | Node global: C2 respondía 400 en lugar de 200. |

Los dos fallos Node se observaron con `npm run test:server:coverage` (86/88) antes de cambiar la implementación. Esto no reemplaza ni recupera la corrida Red inicial de Node que no se pudo ejecutar.

| Verificación después de reparar | Resultado |
| --- | --- |
| Node, suite de CI con cobertura | 88/88, incluida la regresión C1; último pase: 87,75 % de líneas globales. |
| Angular, filtro exacto U4 y suite global sin cobertura | 24/24 y 363/363, respectivamente. No se repitió la medición de cobertura Angular para no sobrescribir el informe preexistente. |
| Cucumber U4 y suite global | 7/7 escenarios (84/84 pasos) y 95/95 (1.326/1.326 pasos), respectivamente. |
| `npm run build:server -- --outDir .angular/u4-review-server`; `npm run build:app -- --output-path .angular/u4-review-app` | Correctos. Se usaron salidas separadas para no sobrescribir `dist/`. Angular mantuvo los avisos CommonJS de xterm. |
| `npm run lint`; Prettier sobre las seis fuentes modificadas en la reparación | Correctos. |
| Comando exacto Node de U4 | El lanzador lo bloqueó otra vez antes de iniciar Node. Las dos suites se verificaron sobre fuentes mediante el script de CI. |

## Licencia y alcance

- `diff@9.0.0` declara `BSD-3-Clause`, no MIT. Es permisiva y cumple FR5.3. El plan aprobado no se modificó: la referencia a MIT no describe la versión instalada. Se confirmó que el build Angular de esta reparación conserva el aviso y el texto de licencia en `3rdpartylicenses.txt`, que debe acompañar la distribución. No se cambiaron las dependencias; la instalación inicial informó 19 avisos de auditoría (18 moderados y 1 alto), sin atribución a `diff`.
- Verificado el `source-manifest.json`: los seis archivos de código modificados en la reparación ya estaban registrados. No se añadió código fuente nuevo, no se cambiaron C1, U7, CI ni los umbrales, y no se modificó el registro de revisión ni se avanzó el flujo de trabajo.
